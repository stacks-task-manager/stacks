// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Per-user home dashboard: GET returns the saved dashboard (or an empty default
 * payload when none exists yet), PUT upserts one row per user.
 */
import { Hono } from "hono";
import type { Context } from "hono";
import { HomeLoader } from "../loaders/home";
import { validator } from "../middleware/validator";
import { asyncHandler } from "../utils/errorHandler";
import { HomeDashboardSchema } from "./schema/home";

const home = new Hono();

home.get(
    "/",
    asyncHandler(async (c: Context) => {
        const dashboard = await HomeLoader.getOne();
        return c.replySuccess(dashboard);
    })
);

home.put(
    "/",
    validator(HomeDashboardSchema),
    asyncHandler(async (c: Context) => {
        const payload = c.req.valid("json");
        const dashboard = await HomeLoader.upsert(payload);
        return c.replySuccess(dashboard);
    })
);

export default home;
