// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Home dashboard API (server-persisted; round-trips through /api/home).
 */
import { IHomeDashboard } from "@stacks/types";
import request from "./request";

export const HomeAPI = {
    /** Loads the saved dashboard (or the server's empty default payload). */
    async load(): Promise<IHomeDashboard> {
        return request.get("/api/home");
    },
    /** Upserts the current user's dashboard; returns the saved row. */
    async save(payload: {
        todos: { id: string; title: string; date?: string; completed: boolean }[];
        todoSorting: string;
        notes: string;
        baseUpdated?: string;
    }): Promise<IHomeDashboard> {
        return request.put("/api/home", payload);
    },
};
