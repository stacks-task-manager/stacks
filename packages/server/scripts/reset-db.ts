// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Dev-only database reset CLI.
 *
 * Drops every table, recreates the schema from the Sequelize models, and runs
 * the boot-time seeding pipeline (`src/seed/index.ts`) — the same order the
 * server bootstrap uses — leaving the database in the state it would be in
 * right after the app's first run: license tenants, default roles, admin
 * users, and default calendars.
 *
 * Not shipped in release bundles: this file lives under `scripts/`, which is
 * not copied into `dist/` or the release bundle.
 *
 * Usage:
 *   yarn workspace @stacks/server reset:db          (interactive confirmation)
 *   yarn workspace @stacks/server reset:db --yes    (skip the prompt)
 */
import { createInterface } from "readline/promises";
import { sequelize, TenantEntity, UserEntity } from "@stacks/db";
import { initializeLicense } from "@stacks/license";
import { seedDatabase } from "../src/seed/index.js";

const DEFAULT_DATABASE = "stacks_hono";

const databaseTarget = () =>
    `${process.env.POSTGRES_HOST ?? "localhost"}:${process.env.POSTGRES_PORT ?? "5432"}/${
        process.env.POSTGRES_DB ?? DEFAULT_DATABASE
    }`;

function refuseInProduction() {
    if (process.env.NODE_ENV === "production") {
        console.error("❌ reset:db is a development tool and cannot run with NODE_ENV=production.");
        process.exit(1);
    }
}

/** Destructive by design: require an explicit, typed confirmation unless --yes. */
async function confirmDestructiveReset() {
    if (process.argv.includes("--yes")) {
        return;
    }
    if (!process.stdin.isTTY) {
        console.error("❌ No interactive terminal — re-run with --yes to confirm the reset explicitly.");
        process.exit(1);
    }

    const database = process.env.POSTGRES_DB ?? DEFAULT_DATABASE;
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const answer = await rl.question(
        `⚠️  This deletes ALL data in ${databaseTarget()}.\n` +
            `Type the database name "${database}" to continue: `
    );
    rl.close();

    if (answer.trim() !== database) {
        console.error("❌ Confirmation did not match the database name. Nothing was changed.");
        process.exit(1);
    }
}

async function main() {
    refuseInProduction();
    await confirmDestructiveReset();

    console.log("🗑️  Recreating schema from models...");
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    console.log("✅ Schema recreated");

    // License must be initialized before seeding — the seeders call getLicense()
    // synchronously, which hard-exits if the cache is empty.
    await initializeLicense();

    await seedDatabase();

    // seedDatabase() logs errors instead of throwing; verify the seed landed.
    const systemUsers = await UserEntity.count({ where: { system: true } });
    const tenants = await TenantEntity.count();
    if (systemUsers === 0 || tenants === 0) {
        console.error("❌ Seeding did not complete — see the errors above.");
        process.exitCode = 1;
    } else {
        console.log(`✅ Database reset: ${tenants} tenant(s) and ${systemUsers} system user seeded.`);
    }

    await sequelize.close();

    // Modules pulled in by the seed pipeline start module-level cleanup timers
    // (see src/utils/cache.ts) that would keep this one-shot CLI alive forever.
    // Brief delay lets piped stdout flush before exiting.
    await new Promise(resolve => setTimeout(resolve, 50));
    process.exit(process.exitCode ?? 0);
}

main().catch(error => {
    console.error("❌ Database reset failed:", error instanceof Error ? error.message : String(error));
    process.exit(1);
});
