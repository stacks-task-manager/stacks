// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Request body validation for activity creation.
 */
import { z } from "zod/v4";
import { sanitizeStoredRichHtml } from "../../utils/sanitizeRichText";

/** Stored rich text (TipTap HTML) sanitized at the write boundary. */
const RichTextSchema = z.string().transform(sanitizeStoredRichHtml);

/** Payload for creating a task activity (log or message). */
export const NewActivitySchema = z.object({
    title: z.string().optional(),
    resourceId: z.uuid(),
    resourceType: z.enum(["task"]),
    type: z.enum(["log", "message"]),
    parent: z.uuid().optional(),
    content: RichTextSchema.optional(),
    change: z.union([z.string(), z.json()]).optional(),
});

/** Payload for updating or deleting an owned task comment. */
export const CommentMutationSchema = z.object({
    resourceId: z.uuid(),
    content: z.string().min(1).transform(sanitizeStoredRichHtml).optional(),
});
