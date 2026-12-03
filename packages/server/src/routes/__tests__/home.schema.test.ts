// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { describe, expect, it } from "vitest";
import { HomeDashboardSchema } from "../schema/home";

const validPayload = {
    todos: [
        { id: "todo-1", title: "First task", date: "2026-01-01T10:00:00.000Z", completed: false },
        { id: "todo-2", title: "No date", completed: true },
    ],
    todoSorting: "manual",
    notes: "<p>Some notes</p>",
};

describe("home route schema", () => {
    it("accepts a valid dashboard payload", () => {
        const result = HomeDashboardSchema.safeParse(validPayload);
        expect(result.success).toBe(true);
        expect(result.data).toEqual(validPayload);
    });

    it("accepts the optional baseUpdated field", () => {
        const result = HomeDashboardSchema.safeParse({
            ...validPayload,
            baseUpdated: "2026-01-02T00:00:00.000Z",
        });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.baseUpdated).toBe("2026-01-02T00:00:00.000Z");
    });

    it("rejects unknown fields", () => {
        expect(HomeDashboardSchema.safeParse({ ...validPayload, unexpected: true }).success).toBe(false);
    });

    it("rejects invalid dates and invalid baseUpdated", () => {
        expect(
            HomeDashboardSchema.safeParse({
                ...validPayload,
                todos: [{ id: "todo-1", title: "bad date", date: "next friday", completed: false }],
            }).success
        ).toBe(false);
        expect(HomeDashboardSchema.safeParse({ ...validPayload, baseUpdated: "not-a-date" }).success).toBe(
            false
        );
    });

    it("rejects non-object todos", () => {
        expect(HomeDashboardSchema.safeParse({ ...validPayload, todos: ["todo-1"] }).success).toBe(false);
    });

    it("rejects payloads missing required fields", () => {
        expect(HomeDashboardSchema.safeParse({ todos: [], notes: "" }).success).toBe(false);
        expect(HomeDashboardSchema.safeParse({ todos: [], todoSorting: "manual" }).success).toBe(false);
    });
});
