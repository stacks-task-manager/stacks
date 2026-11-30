// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { beforeEach, expect, it, vi } from "vitest";
import { Errors } from "../../errors";
const mocks = vi.hoisted(() => ({
    findOne: vi.fn(),
    createOne: vi.fn(),
    projectsGetOne: vi.fn(),
    stacksGetOne: vi.fn(),
    stacksAddTaskOrder: vi.fn(),
    permissionsCreate: vi.fn(),
    notificationsAdd: vi.fn(),
    automationsTrigger: vi.fn(),
}));
vi.mock("@stacks/db", () => ({
    TaskEntity: { hasOne: vi.fn(), hasMany: vi.fn(), belongsTo: vi.fn() },
    PermissionEntity: { belongsTo: vi.fn() },
    AttachmentEntity: {},
    DocumentEntity: {},
    sequelize: { fn: vi.fn(), col: vi.fn() },
}));
vi.mock("../context", () => ({ getCurrentUser: () => ({ id: "owner", tenant: "tenant" }) }));
vi.mock("../timelogs", () => ({ TimelogsLoader: {} }));
vi.mock("../stacks", () => ({
    StacksLoader: { getOne: mocks.stacksGetOne, addTaskOrder: mocks.stacksAddTaskOrder, removeTaskOrder: vi.fn() },
}));
vi.mock("../projects", () => ({ ProjectsLoader: { getOne: mocks.projectsGetOne, getAll: vi.fn() } }));
vi.mock("../permissions", () => ({ PermissionsLoader: { create: mocks.permissionsCreate } }));
vi.mock("../notifications", () => ({ NotificationsLoader: { add: mocks.notificationsAdd } }));
vi.mock("../../services/automations", () => ({ AutomationsService: { triggerAutomation: mocks.automationsTrigger } }));
vi.mock("../../events", () => ({ sendRealtimeUpdate: vi.fn() }));
vi.mock("../../utils/cache", () => ({ invalidateApiCacheForCurrentRequest: vi.fn() }));
vi.mock("../utils", () => ({
    findAll: vi.fn(),
    findOne: mocks.findOne,
    createOne: mocks.createOne,
    deleteAll: vi.fn(),
    afterTransactionCommit: vi.fn(),
    withTransaction: async (transaction: unknown, action: Function) => action(transaction),
    sanitizeWherePermissions: (filter: unknown) => filter,
}));
import { TasksLoader } from "../tasks";
const sourceTask = {
    id: "task-1",
    title: "Recurring task",
    done: false,
    progress: 0,
    stack: "stack-1",
    project: "project-1",
    cover: true,
    assignees: [],
    permissions: { view: true },
    attachments: 0,
    subtasksOrder: ["sub-1"],
    projectInfo: { id: "project-1" },
    created: new Date("2026-01-01T00:00:00.000Z"),
    updated: new Date("2026-01-02T00:00:00.000Z"),
    createdBy: "user-1",
    updatedBy: "user-1",
    tenant: "tenant",
    deleted: null,
    deletedBy: null,
};

const setUp = () => {
    mocks.findOne.mockResolvedValue({ ...sourceTask });
    mocks.projectsGetOne.mockResolvedValue({ id: "project-1" });
    mocks.stacksGetOne.mockResolvedValue({ id: "stack-1", project: "project-1" });
    mocks.stacksAddTaskOrder.mockResolvedValue(undefined);
    mocks.permissionsCreate.mockResolvedValue({ id: "perm-1" });
    mocks.automationsTrigger.mockResolvedValue(undefined);
    mocks.createOne.mockImplementation(async ({ data }: any) => ({ ...data, id: "new-task-id" }));
};

beforeEach(() => {
    vi.clearAllMocks();
    setUp();
});

it("creates a new task from the source task and returns the new id", async () => {
    const result = await TasksLoader.duplicate("task-1", { projectId: "project-1", top: true });
    expect(result).toBe("new-task-id");
    const created = mocks.createOne.mock.calls[0][0].data;
    expect(created).toEqual(
        expect.objectContaining({
            title: "Recurring task",
            done: false,
            progress: 0,
            stack: "stack-1",
            project: "project-1",
            cover: true,
            subtasksOrder: [],
        })
    );
    expect(created).not.toHaveProperty("id");
    expect(created).not.toHaveProperty("created");
    expect(created).not.toHaveProperty("updated");
    expect(created).not.toHaveProperty("createdBy");
    expect(created).not.toHaveProperty("updatedBy");
    expect(created).not.toHaveProperty("tenant");
    expect(created).not.toHaveProperty("permissions");
    expect(created).not.toHaveProperty("attachments");
    expect(created).not.toHaveProperty("projectInfo");
    expect(created.subtasksOrder).toEqual([]);
    expect(mocks.stacksAddTaskOrder).toHaveBeenCalledWith("stack-1", "new-task-id", "top", undefined);
});

it("falls back to the source task's own stack when no stackId is given", async () => {
    await TasksLoader.duplicate("task-1", { projectId: "project-1", stackId: "" });
    const created = mocks.createOne.mock.calls[0][0].data;
    expect(created.stack).toBe("stack-1");
});

it("uses the provided target stack and verifies it belongs to the project", async () => {
    mocks.stacksGetOne.mockResolvedValue({ id: "stack-2", project: "project-2" });
    mocks.projectsGetOne.mockResolvedValue({ id: "project-2" });
    await TasksLoader.duplicate("task-1", { projectId: "project-2", stackId: "stack-2" });
    const created = mocks.createOne.mock.calls[0][0].data;
    expect(created.stack).toBe("stack-2");
    expect(created.project).toBe("project-2");
});

it("rejects with notFound when the provided stack belongs to a different project", async () => {
    mocks.stacksGetOne.mockResolvedValue({ id: "stack-2", project: "other-project" });
    await expect(
        TasksLoader.duplicate("task-1", { projectId: "project-1", stackId: "stack-2" })
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.createOne).not.toHaveBeenCalled();
});

it("rejects with notFound when the source task is not visible", async () => {
    mocks.findOne.mockResolvedValue(null);
    await expect(
        TasksLoader.duplicate("task-1", { projectId: "project-1" })
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.createOne).not.toHaveBeenCalled();
});

it("rejects when the target project cannot be verified", async () => {
    mocks.projectsGetOne.mockImplementation(async (id: string) => {
        if (id === "project-2") throw Errors.notFound("Task not found");
        return { id: "project-1" };
    });
    await expect(
        TasksLoader.duplicate("task-1", { projectId: "project-2" })
    ).rejects.toMatchObject({ statusCode: 404 });
    expect(mocks.createOne).not.toHaveBeenCalled();
});

it("merges partialData without overriding stack or project", async () => {
    await TasksLoader.duplicate("task-1", {
        projectId: "project-1",
        partialData: { done: false, progress: 0, stack: "wrong-stack", project: "wrong-project" },
    });
    const created = mocks.createOne.mock.calls[0][0].data;
    expect(created.stack).toBe("stack-1");
    expect(created.project).toBe("project-1");
    expect(created.done).toBe(false);
});
