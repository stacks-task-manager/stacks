// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Persisted home dashboard payload.
 */
import { z } from "zod/v4";

const isoDate = z
    .string()
    .max(100)
    .refine(value => !Number.isNaN(new Date(value).getTime()), { message: "Invalid date" });

const HomeTodoItemSchema = z
    .object({
        id: z.string().trim().min(1).max(100),
        title: z.string().max(500),
        date: isoDate.optional(),
        completed: z.boolean(),
    })
    .strict();

export const HomeDashboardSchema = z
    .object({
        todos: z.array(HomeTodoItemSchema).max(500),
        todoSorting: z.string().max(100),
        notes: z.string().max(1_000_000),
        baseUpdated: isoDate.optional(),
    })
    .strict();
