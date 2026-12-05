// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Home dashboard todos — server-persisted via /api/home.
 *
 * Every mutation updates the store synchronously, then persists the whole
 * payload through a 500 ms debounced PUT. A burst of notes keystrokes collapses
 * into a single request. A failed save rolls the store back to the pre-edit
 * snapshot and surfaces one rescue toast; a save that was in flight when new
 * changes landed reschedules a fresh save so the latest state is never dropped.
 */
import { produce } from "immer";

import { HomeAPI } from "app/api";
import Toast from "app/utils/toast";
import sound from "app/utils/sound";
import { HomeStore, IHomeStore, IHomeTodoItem } from "../home";

const DEBOUNCE_MS = 500;

let loadFailed = false;
let loadFailedToastShown = false;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let saveInFlight = false;
let savePromise: Promise<boolean> | null = null;
let pendingRetry = false;
let pendingSnapshot: IHomeStore | null = null;

const serializeTodo = (todo: IHomeTodoItem) => ({
    id: todo.id,
    title: todo.title,
    ...(todo.date != null ? { date: todo.date.toISOString() } : {}),
    completed: todo.completed,
});

const serializePayload = () => {
    const state = HomeStore.get();
    return {
        todos: state.todos.map(serializeTodo),
        todoSorting: state.todoSorting,
        notes: state.notes,
        ...(state.updated != null ? { baseUpdated: state.updated.toISOString() } : {}),
    };
};

const schedulePersist = () => {
    if (loadFailed) {
        // Surface the blocked save once per failed load instead of letting edits
        // evaporate silently. The server still holds the pre-load row.
        if (!loadFailedToastShown) {
            loadFailedToastShown = true;
            Toast.warn("Could not load your home page — edits are not being saved");
        }
        return;
    }
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        saveTimer = null;
        savePromise = runSave();
    }, DEBOUNCE_MS);
};

const applyMutation = (mutator: (state: IHomeStore) => void) => {
    if (pendingSnapshot == null) pendingSnapshot = HomeStore.get();
    HomeStore.set(produce(mutator));
    schedulePersist();
};

const restoreSnapshot = (snapshot: IHomeStore) => {
    HomeStore.set(
        produce((state: IHomeStore) => {
            state.todos = snapshot.todos;
            state.todoSorting = snapshot.todoSorting;
            state.notes = snapshot.notes;
            state.updated = snapshot.updated;
        })
    );
};

const runSave = async (): Promise<boolean> => {
    if (loadFailed) return false;
    if (saveInFlight) {
        pendingRetry = true;
        return false;
    }
    saveInFlight = true;
    const snapshot = pendingSnapshot;
    const payload = serializePayload();
    pendingSnapshot = null;
    try {
        const saved = await HomeAPI.save(payload);
        const savedUpdated = saved.updated;
        if (savedUpdated != null) {
            HomeStore.set(
                produce((state: IHomeStore) => {
                    state.updated = new Date(savedUpdated);
                })
            );
        }
        pendingRetry = false;
        return true;
    } catch {
        if (snapshot != null) restoreSnapshot(snapshot);
        // Drop the stale `updated` token so the next save resends without a base
        // (the server may hold a newer revision from another tab).
        HomeStore.set(
            produce((state: IHomeStore) => {
                state.updated = undefined;
            })
        );
        Toast.error("Could not save your home page — the last saved copy is shown instead");
        // Do not resend: the server still holds the pre-edit row, and the store was just rolled back.
        pendingRetry = false;
        return false;
    } finally {
        saveInFlight = false;
        savePromise = null;
        if (pendingRetry) {
            pendingRetry = false;
            schedulePersist();
        }
    }
};

const updateTodo = async (todo: IHomeTodoItem) => {
    applyMutation(state => {
        state.todos = state.todos.map(t => (t.id === todo.id ? todo : t));
    });
};

const addTodo = async (title: string, date: Date | null) => {
    if (title.trim().length === 0) return;

    const todo: IHomeTodoItem = {
        id: crypto.randomUUID(),
        title,
        completed: false,
        ...(date ? { date } : {}),
    };

    applyMutation(state => {
        state.todos = [...state.todos, todo];
    });
};

const setTodoDate = async (index: number, date: Date | null) => {
    const todo = HomeStore.get().todos.at(index);
    if (!todo || !date) return;

    await updateTodo({ ...todo, date });
};

const toggleTodo = async (index: number) => {
    const todo = HomeStore.get().todos.at(index);
    if (!todo) return;

    await updateTodo({ ...todo, completed: !todo.completed });

    // If the todo was incomplete and we changed it to completed, make the sound
    if (!todo.completed) {
        sound.play("complete");
    }
};

const removeTodo = async (index: number) => {
    const todo = HomeStore.get().todos.at(index);
    if (!todo) return;

    applyMutation(state => {
        state.todos = state.todos.filter((_, i) => i !== index);
    });
};

const setTodoSorting = async (sorting: string) => {
    applyMutation(state => {
        state.todoSorting = sorting;
        if (sorting === "date-asc" || sorting === "date-desc") {
            state.todos = [...state.todos].sort((a, b) => {
                const dateA = a.date;
                const dateB = b.date;
                if (!dateA || !dateB) return 0;
                return sorting === "date-asc"
                    ? dateA.getTime() - dateB.getTime()
                    : dateB.getTime() - dateA.getTime();
            });
        }
    });
};

const setManuallySortedTodos = async (todos: IHomeTodoItem[]) => {
    applyMutation(state => {
        state.todoSorting = "manual";
        state.todos = todos;
    });
};

const clearCompletedTodos = async () => {
    applyMutation(state => {
        state.todos = state.todos.filter(todo => !todo.completed);
    });
};

const setNotes = async (notes: string) => {
    applyMutation(state => {
        state.notes = notes;
    });
};

const flushPendingSave = async (): Promise<void> => {
    // Drain a pending debounced save and any in-flight save before the GET
    // hydrates the store. The GET reflects committed server state, so pending
    // edits must be persisted first — otherwise the freshly-written `updated`
    // token from a just-completed save could be paired with pre-save content.
    if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
    }
    if (saveInFlight && savePromise) {
        const ok = await savePromise;
        // The in-flight save's finally may have re-scheduled a fresh save; drop it —
        // this load hydrates from the server, and pending edits are flushed below.
        if (saveTimer) {
            clearTimeout(saveTimer);
            saveTimer = null;
        }
        pendingRetry = false;
        if (!ok) {
            // The save failed and the store was rolled back to the pre-edit snapshot;
            // do not resend.
            pendingSnapshot = null;
            return;
        }
    }
    if (pendingSnapshot != null) {
        savePromise = runSave();
        await savePromise;
    }
};

const load = async () => {
    HomeStore.set(
        produce((state: IHomeStore) => {
            state.isLoading = true;
        })
    );

    // A fresh load drains any pending/in-flight save first, so the GET
    // hydrates the store with committed server state.
    await flushPendingSave();

    try {
        const dashboard = await HomeAPI.load();
        HomeStore.set(
            produce((current: IHomeStore) => {
                current.todos = (dashboard.todos ?? []).map(todo => ({
                    id: todo.id,
                    title: todo.title,
                    ...(todo.date != null ? { date: new Date(todo.date) } : {}),
                    completed: todo.completed,
                }));
                current.todoSorting = dashboard.todoSorting ?? "manual";
                current.notes = dashboard.notes ?? "";
                current.updated = dashboard.updated != null ? new Date(dashboard.updated) : undefined;
                current.isLoading = false;
            })
        );
        loadFailed = false;
        loadFailedToastShown = false;
    } catch {
        // Keep the store empty but hydrated; do not overwrite a saved row with a failed load.
        HomeStore.set(
            produce((state: IHomeStore) => {
                state.isLoading = false;
            })
        );
        loadFailed = true;
        loadFailedToastShown = false;
        Toast.error("Could not load your home page");
    }
};

export const HomeActions = {
    load,
    addTodo,
    toggleTodo,
    setTodoDate,
    setTodoSorting,
    setManuallySortedTodos,
    clearCompletedTodos,
    removeTodo,
    setNotes,
};
