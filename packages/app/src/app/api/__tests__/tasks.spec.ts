// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.

jest.mock("../request", () => ({
    __esModule: true,
    default: { post: jest.fn() },
}));

import request from "../request";
import { TasksAPI } from "../tasks";

const mockedPost = jest.mocked(request.post);

describe("TasksAPI.duplicate", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("posts the raw params to the duplicate endpoint", async () => {
        const params = {
            projectId: "project-1",
            stackId: "stack-1",
            top: true,
            cover: false,
            attachments: true,
            timelogs: true,
            subtasks: false,
            partialData: { title: "Copy" },
        };
        mockedPost.mockResolvedValue("new-task-id");

        const newId = await TasksAPI.duplicate("task-1", params);

        expect(mockedPost).toHaveBeenCalledWith("/api/tasks/task-1/duplicate", params);
        expect(newId).toBe("new-task-id");
    });

    it("does not wrap the params in a { params } envelope", async () => {
        const params = { projectId: "project-1" };
        mockedPost.mockResolvedValue("new-task-id");

        await TasksAPI.duplicate("task-1", params);

        const [url, body] = mockedPost.mock.calls[0];
        expect(url).toBe("/api/tasks/task-1/duplicate");
        expect(body).toEqual(params);
        expect(body).not.toHaveProperty("params");
    });
});
