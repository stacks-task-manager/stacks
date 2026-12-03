// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Per-user home dashboard (todos, todo ordering, notes).
 *
 * One live row per user: `upsert` creates the row on first save and otherwise
 * replaces the existing row in place. Updates happen through a conditional
 * `UPDATE ... WHERE id = <row> AND updated = <expected>` so a concurrent save
 * that landed between our read and our write makes the conditional match 0
 * rows (we then surface a 409) instead of silently overwriting the winner's
 * content. `baseUpdated`, when provided, is the expected `updated` value the
 * client last saw; otherwise the freshly-read row's `updated` is used.
 */
import { HomeDashboardEntity } from "@stacks/db";
import type { IHomeDashboard } from "@stacks/types";
import { translate } from "@stacks/translations";
import { Errors } from "../errors";
import { invalidateApiCacheForCurrentRequest } from "../utils/cache";
import { getCurrentUser } from "./context";
import { sanitizeWhere, withTransaction } from "./utils";

type HomeDashboardData = Pick<IHomeDashboard, "todos" | "todoSorting" | "notes"> & {
    baseUpdated?: string;
};

const DEFAULT_DASHBOARD: IHomeDashboard = { todos: [], todoSorting: "manual", notes: "" };

function toDashboard(row: { toJSON?: () => Record<string, any> } | null): IHomeDashboard {
    if (!row) return { ...DEFAULT_DASHBOARD };
    const json = typeof row.toJSON === "function" ? row.toJSON() : (row as Record<string, any>);
    const updated = json.updated != null ? new Date(json.updated) : null;
    return {
        todos: Array.isArray(json.todos) ? json.todos : [],
        todoSorting: json.todoSorting ?? "manual",
        notes: json.notes ?? "",
        ...(updated != null && !Number.isNaN(updated.getTime()) ? { updated: updated.toISOString() } : {}),
    };
}

function isUniqueViolation(error: unknown): boolean {
    const candidate = error as { code?: string; name?: string } | null | undefined;
    return candidate?.code === "23505" || candidate?.name === "SequelizeUniqueConstraintError";
}

async function getOne(): Promise<IHomeDashboard> {
    const user = getCurrentUser();
    const row = await HomeDashboardEntity.findOne({
        where: sanitizeWhere({ user: user.id }),
    });
    return toDashboard(row);
}

async function updateExisting(
    row: any,
    data: HomeDashboardData,
    where: Record<string, any>,
    transaction: any,
    userId: string
): Promise<IHomeDashboard> {
    let expectedUpdated: Date;
    if (data.baseUpdated != null) {
        expectedUpdated = new Date(data.baseUpdated);
        if (Number.isNaN(expectedUpdated.getTime())) {
            throw Errors.badRequest(translate("Invalid baseUpdated timestamp"));
        }
    } else {
        expectedUpdated = new Date(row.updated);
    }

    const [affected] = await HomeDashboardEntity.update(
        {
            todos: data.todos,
            todoSorting: data.todoSorting,
            notes: data.notes,
            updatedBy: userId,
        },
        { where: { id: row.id, updated: expectedUpdated }, transaction }
    );
    if (affected === 0) {
        throw Errors.conflict(
            translate("Home dashboard was modified in another tab — reload it before saving")
        );
    }

    invalidateApiCacheForCurrentRequest();
    const fresh = await HomeDashboardEntity.findOne({ where, transaction });
    return toDashboard(fresh ?? row);
}

async function upsert(data: HomeDashboardData): Promise<IHomeDashboard> {
    const user = getCurrentUser();
    const where = sanitizeWhere({ user: user.id });

    return withTransaction(undefined, async transaction => {
        const existing = await HomeDashboardEntity.findOne({ where, transaction });

        if (existing) {
            return updateExisting(existing, data, where, transaction, user.id);
        }

        try {
            const created = await HomeDashboardEntity.create(
                {
                    tenant: user.tenant,
                    user: user.id,
                    todos: data.todos,
                    todoSorting: data.todoSorting,
                    notes: data.notes,
                    createdBy: user.id,
                    updatedBy: user.id,
                },
                { transaction }
            );
            invalidateApiCacheForCurrentRequest();
            return toDashboard(created);
        } catch (error) {
            if (!isUniqueViolation(error)) throw error;
            // Lost the create race: another request created the row — fall back to the
            // same conditional update path so a concurrent winner's content is not
            // silently overwritten.
            const winner = await HomeDashboardEntity.findOne({ where, transaction });
            if (!winner) throw error;
            return updateExisting(winner, data, where, transaction, user.id);
        }
    });
}

export const HomeLoader = {
    getOne,
    upsert,
};
