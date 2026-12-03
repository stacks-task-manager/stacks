// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { HomeAPI } from "app/api";
import Toast from "app/utils/toast";
import { produce } from "immer";
import { HomeStore } from "../../home";
import { HomeActions } from "../home";

jest.mock("app/api", () => ({
    default: jest.fn(),
    HomeAPI: { load: jest.fn(), save: jest.fn() },
}));
jest.mock("app/utils/sound", () => ({ __esModule: true, default: { play: jest.fn() } }));
jest.mock("app/utils/toast", () => ({
    __esModule: true,
    default: {
        show: jest.fn(),
        error: jest.fn(),
        info: jest.fn(),
        warn: jest.fn(),
        success: jest.fn(),
        clear: jest.fn(),
        dismiss: jest.fn(),
    },
}));

const mockedLoad = jest.mocked(HomeAPI.load);
const mockedSave = jest.mocked(HomeAPI.save);
const mockedError = jest.mocked(Toast.error);
const mockedWarn = jest.mocked(Toast.warn);

const savedDashboard = (overrides: Record<string, any> = {}) => ({
    todos: [] as any[],
    todoSorting: "manual",
    notes: "",
    updated: undefined as string | undefined,
    ...overrides,
});

beforeEach(async () => {
    jest.useFakeTimers();
    if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
        Object.defineProperty(globalThis, "crypto", {
            value: { randomUUID: () => "test-uuid" },
            configurable: true,
        });
    }
    mockedLoad.mockReset();
    mockedSave.mockReset();
    mockedLoad.mockResolvedValue(savedDashboard());
    mockedSave.mockResolvedValue(
        savedDashboard({ updated: new Date("2026-01-03T00:00:00.000Z").toISOString() })
    );
    mockedError.mockClear();
    mockedWarn.mockClear();
    await HomeActions.load();
    mockedSave.mockClear();
});

afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
});

describe("HomeActions.load", () => {
    it("hydrates the store from the server response, not localStorage", async () => {
        const date = "2026-01-01T10:00:00.000Z";
        mockedLoad.mockResolvedValueOnce(
            savedDashboard({
                todos: [{ id: "t-1", title: "From server", date: date, completed: false }],
                todoSorting: "date-asc",
                notes: "Server notes",
                updated: "2026-01-02T00:00:00.000Z",
            })
        );

        await HomeActions.load();

        const state = HomeStore.get();
        expect(state.todos).toEqual([
            { id: "t-1", title: "From server", date: new Date(date), completed: false },
        ]);
        expect(state.todoSorting).toBe("date-asc");
        expect(state.notes).toBe("Server notes");
        expect(state.isLoading).toBe(false);
        expect(state.updated).toEqual(new Date("2026-01-02T00:00:00.000Z"));
    });
});

describe("HomeActions mutations", () => {
    it("persists a mutation via PUT after the debounce", async () => {
        await HomeActions.addTodo("Buy milk", null);
        expect(HomeStore.get().todos).toHaveLength(1);

        await jest.advanceTimersByTimeAsync(500);

        expect(mockedSave).toHaveBeenCalledTimes(1);
        const payload = mockedSave.mock.calls[0][0];
        expect(payload.todos).toEqual([expect.objectContaining({ title: "Buy milk", completed: false })]);
        expect(payload.notes).toBe("");
        expect(payload.todoSorting).toBe("manual");
        expect(payload.baseUpdated).toBeUndefined();
    });

    it("coalesces rapid notes edits into one request with the latest value", async () => {
        await HomeActions.setNotes("draft one");
        await HomeActions.setNotes("draft two");
        await HomeActions.setNotes("draft three");

        await jest.advanceTimersByTimeAsync(500);

        expect(mockedSave).toHaveBeenCalledTimes(1);
        expect(mockedSave.mock.calls[0][0].notes).toBe("draft three");
    });

    it("sends baseUpdated from the last successful save", async () => {
        mockedSave.mockResolvedValue(savedDashboard({ updated: "2026-01-04T00:00:00.000Z" }));

        await HomeActions.setNotes("first edit");
        await jest.advanceTimersByTimeAsync(500);
        expect(mockedSave).toHaveBeenCalledTimes(1);
        expect(mockedSave.mock.calls[0][0].baseUpdated).toBeUndefined();

        await HomeActions.setNotes("second edit");
        await jest.advanceTimersByTimeAsync(500);

        expect(mockedSave).toHaveBeenCalledTimes(2);
        expect(mockedSave.mock.calls[1][0].baseUpdated).toBe("2026-01-04T00:00:00.000Z");
        expect(HomeStore.get().updated).toEqual(new Date("2026-01-04T00:00:00.000Z"));
    });

    it("rolls back the store and shows one rescue toast when the save fails", async () => {
        // Hydrate with a saved `updated` token before the pending save is created.
        HomeStore.set(
            produce((state: any) => {
                state.updated = new Date("2026-01-06T00:00:00.000Z");
            })
        );
        await HomeActions.addTodo("Remember to save", null);
        expect(HomeStore.get().todos).toHaveLength(1);

        // The pending save fails: the store must revert to the pre-edit snapshot.
        mockedSave.mockRejectedValueOnce(new Error("conflict"));
        await jest.advanceTimersByTimeAsync(500);

        expect(mockedError).toHaveBeenCalledTimes(1);
        expect(HomeStore.get().todos).toHaveLength(0);
        // The stale `updated` token must be dropped so the next save resends without a base.
        expect(HomeStore.get().updated).toBeUndefined();
    });

    it("flushes debounce-pending edits before hydrating on remount", async () => {
        // Remount within the 500 ms debounce window: the pending edit must be
        // saved before the GET hydrates the store.
        mockedLoad.mockResolvedValueOnce(savedDashboard({ notes: "draft" }));
        await HomeActions.setNotes("draft");
        expect(mockedSave).not.toHaveBeenCalled();

        await HomeActions.load();

        expect(mockedSave).toHaveBeenCalledTimes(1);
        expect(mockedSave.mock.calls[0][0].notes).toBe("draft");
        expect(HomeStore.get().notes).toBe("draft");
    });

    it("drains an in-flight save before the GET fires on remount", async () => {
        // Hold the save in flight so a second load() can race it.
        let resolveSave!: (value: any) => void;
        mockedSave.mockImplementation(
            () =>
                new Promise(resolve => {
                    resolveSave = resolve;
                })
        );
        await HomeActions.setNotes("pending");
        await jest.advanceTimersByTimeAsync(500);
        expect(mockedSave).toHaveBeenCalledTimes(1);

        // The second load must not issue the GET until the save settles.
        const loadPromise = HomeActions.load();
        expect(mockedLoad).toHaveBeenCalledTimes(1); // beforeEach hydration only

        mockedLoad.mockResolvedValueOnce(
            savedDashboard({ notes: "pending", updated: "2026-01-05T00:00:00.000Z" })
        );
        resolveSave(savedDashboard({ notes: "pending", updated: "2026-01-05T00:00:00.000Z" }));
        await loadPromise;

        expect(mockedLoad).toHaveBeenCalledTimes(2);
        expect(mockedSave).toHaveBeenCalledTimes(1); // no second PUT for the same edit
        const state = HomeStore.get();
        expect(state.notes).toBe("pending");
        expect(state.updated).toEqual(new Date("2026-01-05T00:00:00.000Z"));
        expect(state.isLoading).toBe(false);
    });

    it("does not save and warns once when the initial load failed", async () => {
        mockedLoad.mockRejectedValueOnce(new Error("offline"));
        await HomeActions.load();

        await HomeActions.addTodo("Should never save", null);
        await jest.advanceTimersByTimeAsync(1000);
        await HomeActions.setNotes("also not saved");
        await jest.advanceTimersByTimeAsync(1000);

        expect(mockedSave).not.toHaveBeenCalled();
        // The in-store change is still visible — only the network save is gated.
        expect(HomeStore.get().todos).toHaveLength(1);
        // The failure surfaces as a one-shot warning, not per-edit spam.
        expect(mockedWarn).toHaveBeenCalledTimes(1);
    });
});
