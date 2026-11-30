// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requestContext } from "../../services/requestContext";
import type { User } from "../../types";

const baseContext = (overrides: Partial<User> = {}) => ({
    user: {
        id: "user-1",
        tenant: "tenant-1",
        role: "role-1",
        admin: false,
        ...overrides,
    } as User,
    instanceId: "instance-1",
    role: { id: "role-1", title: "r", access: {} } as any,
    requestId: "req-1",
    timestamp: Date.now(),
});

const findOneMock = vi.fn();
const createMock = vi.fn();
const updateMock = vi.fn();

vi.mock("@stacks/db", async importOriginal => {
    const original = await importOriginal<typeof import("@stacks/db")>();
    return {
        ...original,
        HomeDashboardEntity: {
            findOne: (...args: any[]) => findOneMock(...args),
            create: (...args: any[]) => createMock(...args),
            update: (...args: any[]) => updateMock(...args),
        },
    };
});

vi.mock("../utils", async importOriginal => {
    const original = await importOriginal<typeof import("../utils")>();
    return {
        ...original,
        withTransaction: (_transaction: any, operation: any) => operation({ id: "tx-1" }),
        invalidateApiCacheForCurrentRequest: vi.fn(),
    };
});

const { HomeLoader } = await import("../home");

const validData = {
    todos: [{ id: "todo-1", title: "First task", completed: false }],
    todoSorting: "manual",
    notes: "<p>Some notes</p>",
};

const rowData = (overrides: Record<string, any> = {}) => ({
    id: "row-1",
    tenant: "tenant-1",
    user: "user-1",
    todos: validData.todos,
    todoSorting: "manual",
    notes: validData.notes,
    updated: new Date("2026-01-02T00:00:00.000Z"),
    ...overrides,
});

const makeRow = (data: Record<string, any>) => ({
    ...data,
    toJSON: () => data,
});

const runWithContext = <T>(fn: () => T, overrides: Partial<User> = {}) =>
    requestContext.run(baseContext(overrides), fn);

/**
 * Mocks a stored row whose `update` mutates the row (like the real entity), so the
 * re-fetch after the conditional update returns fresh values.
 */
const mockRow = (overrides: Record<string, any> = {}) => {
    const row = rowData(overrides);
    findOneMock.mockResolvedValue(makeRow(row));
    updateMock.mockImplementation((values: Record<string, any>) => {
        Object.assign(row, values);
        return [1];
    });
    return row;
};

beforeEach(() => {
    vi.clearAllMocks();
});

describe("HomeLoader.getOne", () => {
    it("returns the empty default payload when no row exists", async () => {
        findOneMock.mockResolvedValueOnce(null);

        await runWithContext(async () => {
            const result = await HomeLoader.getOne();
            expect(result).toEqual({ todos: [], todoSorting: "manual", notes: "" });
        });
    });

    it("returns the saved row for the current user", async () => {
        findOneMock.mockResolvedValueOnce(makeRow(rowData()));

        await runWithContext(async () => {
            const result = await HomeLoader.getOne();
            expect(result.todos).toEqual(validData.todos);
            expect(result.todoSorting).toBe("manual");
            expect(result.notes).toBe(validData.notes);
            expect(result.updated).toBeInstanceOf(Date);
        });

        expect(findOneMock).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({ user: "user-1", tenant: "tenant-1", deleted: null }),
            })
        );
    });
});

describe("HomeLoader.upsert", () => {
    it("creates a row for the current user when none exists", async () => {
        findOneMock.mockResolvedValueOnce(null);
        createMock.mockResolvedValueOnce(makeRow(rowData()));

        await runWithContext(async () => {
            const result = await HomeLoader.upsert(validData);
            expect(result.todos).toEqual(validData.todos);
            expect(result.notes).toBe(validData.notes);
        });

        expect(createMock).toHaveBeenCalledWith(
            expect.objectContaining({
                user: "user-1",
                tenant: "tenant-1",
                createdBy: "user-1",
                updatedBy: "user-1",
            }),
            expect.anything()
        );
    });

    it("updates the existing row instead of creating a duplicate", async () => {
        mockRow({ todos: [], notes: "" });

        await runWithContext(async () => {
            const result = await HomeLoader.upsert(validData);
            expect(result.notes).toBe(validData.notes);
        });

        expect(createMock).not.toHaveBeenCalled();
        expect(updateMock).toHaveBeenCalledWith(
            expect.objectContaining({ todos: validData.todos, notes: validData.notes }),
            expect.objectContaining({
                where: { id: "row-1", updated: new Date("2026-01-02T00:00:00.000Z") },
            })
        );
    });

    it("rejects with 409 when the conditional update matches no rows (stale baseUpdated)", async () => {
        findOneMock.mockResolvedValue(makeRow(rowData()));
        updateMock.mockResolvedValue([0]);

        await runWithContext(async () => {
            await expect(
                HomeLoader.upsert({ ...validData, baseUpdated: "2026-01-01T00:00:00.000Z" })
            ).rejects.toMatchObject({ statusCode: 409 });
        });

        expect(updateMock).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                where: { id: "row-1", updated: new Date("2026-01-01T00:00:00.000Z") },
            })
        );
    });

    it("rejects with 409 when a concurrent write moved the row between the read and the update", async () => {
        findOneMock.mockResolvedValue(makeRow(rowData()));
        updateMock.mockResolvedValue([0]);

        await runWithContext(async () => {
            // No baseUpdated: the expected value is the row's own updated timestamp.
            await expect(HomeLoader.upsert(validData)).rejects.toMatchObject({ statusCode: 409 });
        });

        expect(updateMock).toHaveBeenCalledWith(
            expect.anything(),
            expect.objectContaining({
                where: { id: "row-1", updated: new Date("2026-01-02T00:00:00.000Z") },
            })
        );
    });

    it("rejects with 400 when baseUpdated is not a real timestamp", async () => {
        findOneMock.mockResolvedValue(makeRow(rowData()));

        await runWithContext(async () => {
            await expect(
                HomeLoader.upsert({ ...validData, baseUpdated: "not-a-date" })
            ).rejects.toMatchObject({ statusCode: 400 });
        });

        expect(updateMock).not.toHaveBeenCalled();
    });

    it("allows a matching baseUpdated", async () => {
        mockRow();

        await runWithContext(async () => {
            const result = await HomeLoader.upsert({ ...validData, baseUpdated: "2026-01-02T00:00:00.000Z" });
            expect(result.notes).toBe(validData.notes);
        });
    });

    it("two sequential upserts converge on one row", async () => {
        findOneMock
            .mockResolvedValueOnce(null)
            .mockImplementation(() => Promise.resolve(makeRow(rowData())));
        createMock.mockResolvedValueOnce(makeRow(rowData()));
        updateMock.mockImplementation((values: Record<string, any>, options?: any) => {
            return [1];
        });

        await runWithContext(async () => {
            await HomeLoader.upsert(validData);
            const result = await HomeLoader.upsert({
                ...validData,
                baseUpdated: "2026-01-02T00:00:00.000Z",
            });
            expect(result.notes).toBe(validData.notes);
        });

        expect(createMock).toHaveBeenCalledTimes(1);
        expect(updateMock).toHaveBeenCalledTimes(1);
    });

    it("re-finds and conditionally updates the row when a unique constraint violation races the create", async () => {
        const winner = rowData({ todos: [], notes: "" });
        findOneMock
            .mockResolvedValueOnce(null)
            .mockImplementation(() => Promise.resolve(makeRow(winner)));
        createMock.mockRejectedValueOnce(Object.assign(new Error("unique violation"), { code: "23505" }));
        updateMock.mockImplementation((values: Record<string, any>) => {
            Object.assign(winner, values);
            return [1];
        });

        await runWithContext(async () => {
            const result = await HomeLoader.upsert(validData);
            expect(result.notes).toBe(validData.notes);
        });

        expect(createMock).toHaveBeenCalledTimes(1);
        expect(updateMock).toHaveBeenCalledTimes(1);
        expect(updateMock).toHaveBeenCalledWith(
            expect.objectContaining({ notes: validData.notes }),
            expect.objectContaining({
                where: { id: "row-1", updated: new Date("2026-01-02T00:00:00.000Z") },
            })
        );
    });
});

describe("HomeLoader scoping", () => {
    it("scopes queries to the current user's own row within the tenant", async () => {
        findOneMock.mockResolvedValueOnce(null);

        await runWithContext(
            async () => {
                await HomeLoader.getOne();
            },
            { id: "user-2" }
        );

        expect(findOneMock).toHaveBeenCalledWith(
            expect.objectContaining({
                where: expect.objectContaining({ user: "user-2", tenant: "tenant-1", deleted: null }),
            })
        );
    });
});
