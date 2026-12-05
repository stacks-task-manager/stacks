// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { beforeEach, expect, it, vi } from "vitest";
import { Errors } from "../../errors";
const mocks = vi.hoisted(() => ({
    findOne: vi.fn(),
    findAll: vi.fn(),
    createOne: vi.fn(),
    updateOne: vi.fn(),
    projectsGetOne: vi.fn(),
    projectsGetAll: vi.fn(),
    stacksGetOne: vi.fn(),
    stacksAddTaskOrder: vi.fn(),
    permissionsCreate: vi.fn(),
    notificationsAdd: vi.fn(),
    automationsTrigger: vi.fn(),
    attachmentFindAll: vi.fn(),
    timelogFindAll: vi.fn(),
    taskFindAll: vi.fn(),
}));
vi.mock("@stacks/db", () => ({
    TaskEntity: { hasOne: vi.fn(), hasMany: vi.fn(), belongsTo: vi.fn(), findAll: mocks.taskFindAll },
    PermissionEntity: { belongsTo: vi.fn() },
    AttachmentEntity: { findAll: mocks.attachmentFindAll },
    TimelogEntity: { findAll: mocks.timelogFindAll },
    DocumentEntity: {},
    sequelize: { fn: vi.fn(), col: vi.fn() },
}));
vi.mock("../context", () => ({ getCurrentUser: () => ({ id: "owner", tenant: "tenant" }) }));
vi.mock("../timelogs", () => ({ TimelogsLoader: {} }));
vi.mock("../stacks", () => ({
    StacksLoader: {
        getOne: mocks.stacksGetOne,
        addTaskOrder: mocks.stacksAddTaskOrder,
        removeTaskOrder: vi.fn(),
    },
}));
vi.mock("../projects", () => ({
    ProjectsLoader: { getOne: mocks.projectsGetOne, getAll: mocks.projectsGetAll },
}));
vi.mock("../permissions", () => ({ PermissionsLoader: { create: mocks.permissionsCreate } }));
vi.mock("../notifications", () => ({ NotificationsLoader: { add: mocks.notificationsAdd } }));
vi.mock("../../services/automations", () => ({
    AutomationsService: { triggerAutomation: mocks.automationsTrigger },
}));
vi.mock("../../events", () => ({ sendRealtimeUpdate: vi.fn() }));
vi.mock("../../utils/cache", () => ({ invalidateApiCacheForCurrentRequest: vi.fn() }));
vi.mock("../utils", () => ({
    findAll: mocks.findAll,
    findOne: mocks.findOne,
    createOne: mocks.createOne,
    updateOne: mocks.updateOne,
    deleteAll: vi.fn(),
    afterTransactionCommit: vi.fn(),
    withTransaction: async (transaction: unknown, action: Function) => action(transaction),
    sanitizeWherePermissions: (filter: unknown) => filter,
    sanitizeWhere: (filter: unknown) => filter,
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
    await expect(TasksLoader.duplicate("task-1", { projectId: "project-1" })).rejects.toMatchObject({
        statusCode: 404,
    });
    expect(mocks.createOne).not.toHaveBeenCalled();
});

it("rejects when the target project cannot be verified", async () => {
    mocks.projectsGetOne.mockImplementation(async (id: string) => {
        if (id === "project-2") throw Errors.notFound("Task not found");
        return { id: "project-1" };
    });
    await expect(TasksLoader.duplicate("task-1", { projectId: "project-2" })).rejects.toMatchObject({
        statusCode: 404,
    });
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

it("strips server-owned fields and parent from partialData and the source task", async () => {
    await TasksLoader.duplicate("task-1", {
        projectId: "project-1",
        partialData: {
            id: "injected-id",
            tenant: "other-tenant",
            parent: "parent-task-id",
            subtasksOrder: ["injected-sub"],
            createdBy: "other-user",
            done: false,
        },
    });
    const created = mocks.createOne.mock.calls[0][0].data;
    expect(created.id).toBeUndefined();
    expect(created.tenant).toBeUndefined();
    expect(created.parent).toBeUndefined();
    expect(created.createdBy).toBeUndefined();
    expect(created.subtasksOrder).toEqual([]);
    expect(created.done).toBe(false);
});

it("clears the cover image when cover is false", async () => {
    await TasksLoader.duplicate("task-1", { projectId: "project-1", cover: false });
    const created = mocks.createOne.mock.calls[0][0].data;
    expect(created.cover).toBeNull();
});

it("copies attachments into the destination task when attachments is true", async () => {
    mocks.attachmentFindAll.mockResolvedValue([
        {
            fileId: "file-1",
            hasPreview: true,
            originalName: "a.png",
            type: "image",
            toJSON() {
                return this;
            },
        },
        {
            fileId: "file-2",
            hasPreview: false,
            originalName: "b.pdf",
            type: "file",
            toJSON() {
                return this;
            },
        },
    ]);
    await TasksLoader.duplicate("task-1", { projectId: "project-1", attachments: true });
    const attachmentCreates = mocks.createOne.mock.calls.filter(
        call => call[0].data.recordId === "new-task-id"
    );
    expect(attachmentCreates).toHaveLength(2);
    expect(attachmentCreates[0][0].data).toEqual({
        fileId: "file-1",
        recordId: "new-task-id",
        hasPreview: true,
        originalName: "a.png",
        type: "image",
    });
});

it("copies timelogs into the destination task when timelogs is true", async () => {
    mocks.timelogFindAll.mockResolvedValue([
        {
            description: "focus",
            date: new Date("2026-01-01T00:00:00.000Z"),
            duration: 60,
            billable: true,
            billed: false,
            person: "user-1",
            status: "approved",
            approvedBy: "user-1",
            approvedOn: new Date("2026-01-02T00:00:00.000Z"),
            rejectReason: null,
            toJSON() {
                return this;
            },
        },
    ]);
    await TasksLoader.duplicate("task-1", { projectId: "project-2", timelogs: true });
    const timelogCreates = mocks.createOne.mock.calls.filter(call => call[0].data.task === "new-task-id");
    expect(timelogCreates).toHaveLength(1);
    expect(timelogCreates[0][0].data).toEqual({
        description: "focus",
        date: new Date("2026-01-01T00:00:00.000Z"),
        duration: 60,
        billable: true,
        billed: false,
        person: "user-1",
        project: "project-2",
        task: "new-task-id",
        status: "approved",
        approvedBy: "user-1",
        approvedOn: new Date("2026-01-02T00:00:00.000Z"),
        rejectReason: null,
    });
});

it("copies direct subtasks and re-parents them under the new task", async () => {
    mocks.taskFindAll.mockResolvedValue([
        {
            id: "sub-1",
            title: "Sub task",
            stack: "stack-1",
            project: "project-1",
            cover: true,
            assignees: [],
            subtasksOrder: [],
        },
    ]);
    mocks.projectsGetOne.mockResolvedValue({ id: "project-1" });
    mocks.projectsGetAll.mockResolvedValue([{ id: "project-1" }]);
    mocks.findAll.mockResolvedValue([{ id: "new-task-id", project: "project-1" }]);
    await TasksLoader.duplicate("task-1", { projectId: "project-1", subtasks: true });

    // The subtask is created under the new task's id (same mock id as the parent).
    const subCreate = mocks.createOne.mock.calls.find(call => call[0].data.title === "Sub task");
    expect(subCreate).toBeDefined();
    expect(subCreate![0].data.parent).toBe("new-task-id");
    expect(subCreate![0].data.stack).toBe("stack-1");
    expect(subCreate![0].data.project).toBe("project-1");
    expect(subCreate![0].data.subtasksOrder).toEqual([]);

    // The new task's subtasksOrder is set to the created subtask ids.
    expect(mocks.updateOne).toHaveBeenCalledWith(
        expect.objectContaining({
            entity: expect.anything(),
            id: "new-task-id",
            data: { subtasksOrder: ["new-task-id"] },
        })
    );
});

it("keeps tasks untouched when all copy toggles are off", async () => {
    await TasksLoader.duplicate("task-1", { projectId: "project-1" });
    expect(mocks.createOne).toHaveBeenCalledTimes(1);
    expect(mocks.attachmentFindAll).not.toHaveBeenCalled();
    expect(mocks.timelogFindAll).not.toHaveBeenCalled();
    expect(mocks.taskFindAll).not.toHaveBeenCalled();
    expect(mocks.updateOne).not.toHaveBeenCalled();
});
