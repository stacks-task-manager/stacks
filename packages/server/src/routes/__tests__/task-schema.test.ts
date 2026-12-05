// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { describe, expect, it } from "vitest";
import { DuplicateTaskSchema } from "../schema/task";

const projectId = "11111111-1111-4111-8111-111111111111";
const stackId = "22222222-2222-4222-8222-222222222222";

describe("DuplicateTaskSchema", () => {
    it("accepts a minimal payload with only projectId", () => {
        const result = DuplicateTaskSchema.safeParse({ projectId });
        expect(result.success).toBe(true);
        expect(result.data).toEqual({ projectId });
    });

    it("accepts an optional stackId (a UUID or the empty string)", () => {
        expect(DuplicateTaskSchema.safeParse({ projectId, stackId }).success).toBe(true);
        expect(DuplicateTaskSchema.safeParse({ projectId, stackId: "" }).success).toBe(true);
    });

    it("accepts the optional copy toggles and partialData", () => {
        const result = DuplicateTaskSchema.safeParse({
            projectId,
            stackId: "",
            top: false,
            cover: true,
            attachments: false,
            timelogs: false,
            subtasks: false,
            partialData: { title: "Copy", done: false, progress: 0, completed: undefined },
        });
        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.top).toBe(false);
            expect(result.data.cover).toBe(true);
            expect(result.data.attachments).toBe(false);
            expect(result.data.timelogs).toBe(false);
            expect(result.data.subtasks).toBe(false);
            expect(result.data.partialData?.title).toBe("Copy");
        }
    });

    it("rejects the unsupported comments copy toggle", () => {
        expect(DuplicateTaskSchema.safeParse({ projectId, comments: true }).success).toBe(false);
    });

    it("rejects a missing projectId", () => {
        expect(DuplicateTaskSchema.safeParse({}).success).toBe(false);
        expect(DuplicateTaskSchema.safeParse({ stackId }).success).toBe(false);
    });

    it("rejects an invalid stackId", () => {
        expect(DuplicateTaskSchema.safeParse({ projectId, stackId: "not-a-uuid" }).success).toBe(false);
    });

    it("rejects unknown fields", () => {
        expect(DuplicateTaskSchema.safeParse({ projectId, unexpected: true }).success).toBe(false);
    });
});
