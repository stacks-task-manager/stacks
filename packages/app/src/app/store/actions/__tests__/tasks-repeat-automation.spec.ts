// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { produce } from "immer";
import { TasksAPI } from "app/api";
import { TasksActions } from "app/store/actions/tasks";
import { TasksStore } from "app/store/tasks";
import { StacksStore } from "app/store/stacks";
import { REPEATTYPE, type IStack, type ITask } from "@stacks/types";

jest.mock("app/api", () => ({
    __esModule: true,
    default: jest.fn(),
    TasksAPI: { load: jest.fn(), duplicate: jest.fn(), update: jest.fn() },
    ActivitiesAPI: { add: jest.fn().mockResolvedValue({}) },
}));

const mockedLoad = jest.mocked(TasksAPI.load);
const mockedDuplicate = jest.mocked(TasksAPI.duplicate);
const mockedUpdate = jest.mocked(TasksAPI.update);

const stackFixture = (): IStack =>
    ({
        id: "stack-1",
        title: "Stack",
        project: "project-1",
        backgroundColor: "#fff",
        color: "blue",
        relatedTasks: ["task-1"],
        stackPositions: [],
        tasksOrder: ["task-1"],
        order: "manual",
    }) as unknown as IStack;

const doneTask = (): ITask =>
    ({
        id: "task-1",
        title: "Recurring task",
        description: "",
        project: "project-1",
        projectInfo: null,
        stack: "stack-1",
        tags: [],
        status: null,
        startdate: new Date("2026-01-01T00:00:00.000Z"),
        duedate: new Date("2026-01-02T00:00:00.000Z"),
        dodate: null,
        cover: null,
        done: true,
        estimate: 0,
        progress: 100,
        assignees: [],
        priority: null,
        parent: null,
        subtasksOrder: [],
        tint: null,
        dependencies: [],
        hourlyRate: 0,
        repeats: { type: REPEATTYPE.DAILY, value: "1", reopen: false },
        locations: [],
        links: [],
        fields: {},
        timeSpent: 0,
        comments: 0,
        attachments: 0,
        reminders: [],
        completed: new Date("2026-01-02T00:00:00.000Z"),
        archived: null,
    }) as unknown as ITask;

const freshTask = (): ITask =>
    ({
        ...doneTask(),
        id: "new-task-id",
        done: false,
        progress: 0,
        completed: null,
        duedate: new Date("2026-01-03T00:00:00.000Z"),
    }) as unknown as ITask;

beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    (window as any).toaster = { show: jest.fn() };
    StacksStore.set({
        isLoading: false,
        stacks: [stackFixture()],
        stacksById: new Map([["stack-1", stackFixture()]]),
        tasksOrderByStack: new Map(),
    } as any);
    TasksStore.set({
        isLoading: false,
        loadingChunk: [],
        tasks: [doneTask()],
        tasksById: new Map([["task-1", doneTask()]]),
        taskIdsByProject: new Map([["project-1", ["task-1"]]]),
        taskIdsByStack: new Map([["stack-1", ["task-1"]]]),
        subtaskIdsByParent: new Map(),
        loadedProjects: [],
        isLoadingArchived: false,
    } as any);
    mockedDuplicate.mockResolvedValue("new-task-id");
    mockedLoad.mockResolvedValue([freshTask()]);
    mockedUpdate.mockResolvedValue(freshTask());
});

afterEach(() => {
    jest.useRealTimers();
});

it("recreates the recurring task from its own stack and inserts it at the top of the stack", async () => {
    const automationPromise = TasksActions.runRepeatAutomation(doneTask());
    await jest.advanceTimersByTimeAsync(1000);
    await automationPromise;

    expect(mockedDuplicate).toHaveBeenCalledWith(
        "task-1",
        expect.objectContaining({
            stackId: "stack-1",
            projectId: "project-1",
            cover: false,
            attachments: false,
            timelogs: false,
            subtasks: false,
        })
    );
    // built from the task's own stack, not from StacksStore
    expect(mockedDuplicate.mock.calls[0][1].partialData).toEqual(
        expect.objectContaining({ done: false, progress: 0, completed: undefined })
    );

    const stack = StacksStore.get().stacks.find(s => s.id === "stack-1");
    expect(stack?.tasksOrder).toEqual(["new-task-id", "task-1"]);

    const taskIds = TasksStore.get().tasks.map(t => t.id);
    expect(taskIds).toContain("new-task-id");

    expect(window.toaster.show).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Recurring task was recreated with the new dates" })
    );
});

it("surfaces a failure instead of silently dropping the automation", async () => {
    mockedDuplicate.mockRejectedValue(new Error("conflict"));

    const automationPromise = TasksActions.runRepeatAutomation(doneTask());
    await jest.advanceTimersByTimeAsync(1000);
    await automationPromise;

    expect(window.toaster.show).toHaveBeenCalledWith(
        expect.objectContaining({ message: "Could not recreate the recurring task" })
    );
    // The stack order is left untouched — the duplicate never happened.
    const stack = StacksStore.get().stacks.find(s => s.id === "stack-1");
    expect(stack?.tasksOrder).toEqual(["task-1"]);
});
