// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { expect, it, vi } from "vitest";
import { Hono } from "hono";
import type { Context } from "hono";
import { errorHandler } from "../../utils/errorHandler";
import { registerResponseHelpers } from "../../services/response";
import tasksRoutes from "../tasks";

const mocks = vi.hoisted(() => ({ getAll: vi.fn(), getOne: vi.fn(), countAll: vi.fn(), duplicate: vi.fn() }));
vi.mock("../../loaders/tasks", () => ({
    TasksLoader: {
        getAll: mocks.getAll,
        countAll: mocks.countAll,
        getOne: mocks.getOne,
        duplicate: mocks.duplicate,
    },
}));
vi.mock("../../utils/cache", () => ({
    cacheMiddleware: (_options: { ttl: number }) => async (_ctx: Context, next: () => unknown) => {
        await next();
    },
    invalidateApiCacheForCurrentRequest: vi.fn(),
}));

const mountTasks = (): Hono => {
    const app = new Hono();
    registerResponseHelpers(app);
    app.onError(errorHandler);
    const guarded = new Hono();
    guarded.route("/", tasksRoutes);
    app.route("/api/tasks", guarded);
    return app;
};

const UUID = "11111111-1111-4111-8111-111111111111";
const UUID_2 = "22222222-2222-4222-8222-222222222222";
const JSON_HEADERS = { "Content-Type": "application/json", Locale: "en" };

it("POST /:id/duplicate replies 200 with the new task id", async () => {
    mocks.duplicate.mockResolvedValue("new-task-id");
    const app = mountTasks();

    const res = await app.request(`/api/tasks/${UUID}/duplicate`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({
            projectId: UUID_2,
            stackId: UUID_2,
            top: true,
            cover: false,
            attachments: true,
            timelogs: true,
            subtasks: true,
        }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toBe("new-task-id");
    expect(mocks.duplicate).toHaveBeenCalledWith(
        UUID,
        expect.objectContaining({
            stackId: UUID_2,
            projectId: UUID_2,
            top: true,
            cover: false,
            attachments: true,
            timelogs: true,
            subtasks: true,
        })
    );
});

it("rejects a payload missing the required projectId", async () => {
    const app = mountTasks();
    const res = await app.request(`/api/tasks/${UUID}/duplicate`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ stackId: UUID_2 }),
    });
    expect(res.status).not.toBe(200);
    expect(mocks.duplicate).not.toHaveBeenCalled();
});

it("rejects a malformed source task id", async () => {
    const app = mountTasks();
    const res = await app.request("/api/tasks/not-a-uuid/duplicate", {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ projectId: UUID_2 }),
    });
    expect(res.status).not.toBe(200);
    expect(mocks.duplicate).not.toHaveBeenCalled();
});
