// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { existsSync } from "fs";
import { join } from "path";
import { describe, test, expect } from "vitest";
import { sequelize } from "@stacks/db";
import { workspaceSeed } from "../src/seed/workspace";

const WORKSPACE_BUNDLE_PRESENT = existsSync(join(process.cwd(), "import", "workspace"));

// A present bundle would make workspaceSeed run a real import (including
// renaming the developer's local folder), so the test must skip — but say so
// loudly instead of silently losing this regression coverage.
if (WORKSPACE_BUNDLE_PRESENT) {
    console.warn("⚠️ workspaceSeed transaction hygiene test skipped: an import/workspace bundle is present.");
}

/** Counts database connections currently idle inside an open transaction. */
const countIdleInTransaction = async (): Promise<number> => {
    const [rows] = await sequelize.query(
        `SELECT count(*)::int AS n FROM pg_stat_activity
         WHERE datname = current_database() AND state = 'idle in transaction'`
    );
    return (rows as { n: number }[])[0].n;
};

describe("workspaceSeed transaction hygiene", () => {
    test.skipIf(WORKSPACE_BUNDLE_PRESENT)(
        "guard paths return without leaking an open transaction",
        async () => {
            // With no import/workspace bundle present, workspaceSeed returns early.
            // The early returns must not leave an open transaction behind: a leaked
            // transaction pins its connection, holds "idle in transaction" state in
            // Postgres, and keeps short-lived processes (e.g. the reset:db CLI) from
            // ever exiting. Comparing snapshots before/after the call keeps the test
            // immune to unrelated connections that were already idle in transaction.
            const before = await countIdleInTransaction();

            await workspaceSeed();

            const after = await countIdleInTransaction();
            expect(after).toBe(before);
        }
    );
});
