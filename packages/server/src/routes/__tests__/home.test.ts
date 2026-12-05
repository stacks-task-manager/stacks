// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { expect, it, vi } from "vitest";
import { Hono } from "hono";
import { errorHandler } from "../../utils/errorHandler";
import { registerResponseHelpers } from "../../services/response";
import homeRoutes from "../home";

const mocks = vi.hoisted(() => ({ getOne: vi.fn(), upsert: vi.fn() }));
vi.mock("../../loaders/home", () => ({
    HomeLoader: { getOne: mocks.getOne, upsert: mocks.upsert },
}));

const mountHome = (): Hono => {
    const app = new Hono();
    registerResponseHelpers(app);
    app.onError(errorHandler);
    const guarded = new Hono();
    guarded.route("/", homeRoutes);
    app.route("/api/home", guarded);
    return app;
};

const JSON_HEADERS = { "Content-Type": "application/json", Locale: "en" };

it("GET /api/home replies 200 with the dashboard", async () => {
    const dashboard = { todos: [], todoSorting: "manual", notes: "<p>hi</p>" };
    mocks.getOne.mockResolvedValue(dashboard);
    const app = mountHome();

    const res = await app.request("/api/home");

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(dashboard);
    expect(mocks.getOne).toHaveBeenCalledTimes(1);
});

it("PUT /api/home replies 200 with the upserted dashboard", async () => {
    const payload = {
        todos: [{ id: "todo-1", title: "First task", completed: false }],
        todoSorting: "manual",
        notes: "<p>hi</p>",
        baseUpdated: "2026-01-02T00:00:00.000Z",
    };
    const saved = { ...payload, updated: "2026-01-03T00:00:00.000Z" };
    mocks.upsert.mockResolvedValue(saved);
    const app = mountHome();

    const res = await app.request("/api/home", {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify(payload),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toEqual(saved);
    expect(mocks.upsert).toHaveBeenCalledWith(payload);
});

it("rejects a PUT /api/home payload missing required fields", async () => {
    const app = mountHome();

    const res = await app.request("/api/home", {
        method: "PUT",
        headers: JSON_HEADERS,
        body: JSON.stringify({ todos: [] }),
    });

    expect(res.status).not.toBe(200);
    expect(mocks.upsert).not.toHaveBeenCalled();
});
