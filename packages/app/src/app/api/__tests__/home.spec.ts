// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.

jest.mock("../request", () => ({
    __esModule: true,
    default: { get: jest.fn(), put: jest.fn() },
}));

import request from "../request";
import { HomeAPI } from "../home";

const mockedGet = jest.mocked(request.get);
const mockedPut = jest.mocked(request.put);

describe("HomeAPI", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("loads the dashboard via GET /api/home", async () => {
        const payload = { todos: [], todoSorting: "manual", notes: "<p>hi</p>" };
        mockedGet.mockResolvedValue(payload);

        const dashboard = await HomeAPI.load();

        expect(mockedGet).toHaveBeenCalledWith("/api/home");
        expect(dashboard).toEqual(payload);
    });

    it("upserts the dashboard via PUT /api/home with the payload", async () => {
        const payload = {
            todos: [{ id: "todo-1", title: "First task", completed: false }],
            todoSorting: "manual",
            notes: "<p>hi</p>",
            baseUpdated: "2026-01-02T00:00:00.000Z",
        };
        const saved = { ...payload, updated: "2026-01-03T00:00:00.000Z" };
        mockedPut.mockResolvedValue(saved);

        const dashboard = await HomeAPI.save(payload);

        expect(mockedPut).toHaveBeenCalledWith("/api/home", payload);
        expect(dashboard).toEqual(saved);
    });
});
