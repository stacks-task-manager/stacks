// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Copy/move coverage for the CopyMove flow (R-1/R-2/R-3).
 *
 * Copy/duplicate is driven at the API level — `POST /api/tasks/:id/duplicate` —
 * the same endpoint `TasksActions.copy()` calls. The copy action inside the
 * rendered CopyMove dialog is unreachable: the copy button carries an unconditional
 * `disabled` prop and the copy scope checkboxes only render under `action === COPY`,
 * which the dialog never sets (see the D1 note in the PR description). The dialog
 * is exercised for the move flow only, via the proven `TaskArchives.moveTaskToProject`.
 *
 * Every copy test sets every toggle explicitly (the store defaults are all `false`)
 * and asserts server-stored state: the new task lives in the destination project/stack,
 * the attachments/timelogs/subtasks come along (or are genuinely absent), and the
 * source task is left intact.
 *
 * All records are scenario-owned (TOKEN); cleanup runs children-first in afterAll.
 */
import type { Browser, BrowserContext, Page } from "@playwright/test";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { randomUUID } from "node:crypto";
import { expect, test } from "../../fixtures";
import { bootstrapContext } from "../../fixtures/bootstrapContext";
import { closeDb, getDb } from "../../fixtures/db";
import Auth from "../../pages/auth";
import BoardView from "../../pages/boardView";
import Project from "../../pages/project";
import Preferences from "../../pages/preferences";
import TaskDetails from "../../pages/taskDetails";
import TasksTable from "../../pages/tasksTable";
import { TaskTimeLogs } from "../../pages/components/TaskTimeLogs";
import { TaskArchives } from "../../pages/components/TaskArchives";

const TOKEN = `e2e-copymove-${Date.now()}`;
const USER_EMAIL = `copymove-${TOKEN}@example.com`;
const PASSWORD = "CopyMove123!";
const FILE_NAME = `e2e-copymove-attachment-${TOKEN}.txt`;
const SOURCE_COVER = "https://example.com/copymove-cover.png";

type CopyToggles = {
    cover: boolean;
    attachments: boolean;
    timelogs: boolean;
    subtasks: boolean;
};

test.describe("Project - Task copy/move", () => {
    let browser: Browser;
    let context: BrowserContext;
    let page: Page;
    let userRoleTitle: string | undefined;
    let project: Project;
    let board: BoardView;
    let details: TaskDetails;
    let tasksTable: TasksTable;
    let timelogs: TaskTimeLogs;
    let archives: TaskArchives;
    let preferences: Preferences;

    let sourceProjectId: string;
    let destinationProjectId: string;
    let sourceStackId: string;
    let destinationStackId: string;
    let filePath: string;
    let attachmentsPrefOriginal: boolean;
    let timePrefOriginal: boolean;

    // Attachment rows created by this scenario (source uploads and copied rows),
    // deleted individually in afterAll.
    const attachmentIds: string[] = [];

    async function csrfHeaders(): Promise<Record<string, string>> {
        const response = await page.request.get("/auth/csrf");
        expect(response.ok(), `CSRF token request returned ${response.status()}`).toBeTruthy();
        const body = await response.json();
        return { Origin: new URL(page.url()).origin, "x-csrf-token": body.data?.token };
    }

    async function duplicateTask(sourceTaskId: string, toggles: CopyToggles): Promise<string> {
        const response = await page.request.post(`/api/tasks/${sourceTaskId}/duplicate`, {
            headers: await csrfHeaders(),
            data: { projectId: destinationProjectId, stackId: destinationStackId, top: false, ...toggles },
        });
        expect(
            response.ok(),
            `Duplicate returned ${response.status()}: ${await response.text()}`
        ).toBeTruthy();
        const body = await response.json();
        const newTaskId = body.data;
        expect(
            typeof newTaskId === "string" && newTaskId.length > 0,
            "duplicate response must carry the new task id"
        ).toBeTruthy();
        return newTaskId;
    }

    async function listAttachments(recordId: string): Promise<any[]> {
        const response = await page.request.get(`/api/files/attachments/${recordId}`);
        expect(
            response.ok(),
            `Attachments lookup for ${recordId} returned HTTP ${response.status()}`
        ).toBeTruthy();
        const body = await response.json();
        return Array.isArray(body.data) ? body.data : [];
    }

    async function tasksInProject(projectId: string): Promise<any[]> {
        const response = await page.request.get(`/api/tasks?project=${projectId}`);
        expect(response.ok(), `Task lookup for ${projectId} returned HTTP ${response.status()}`).toBeTruthy();
        const body = await response.json();
        return Array.isArray(body.data) ? body.data : [];
    }

    async function subtasksInProject(projectId: string, parentId: string): Promise<any[]> {
        const response = await page.request.get(`/api/tasks?project=${projectId}`);
        expect(response.ok(), `Task lookup for ${projectId} returned HTTP ${response.status()}`).toBeTruthy();
        const body = await response.json();
        const tasks = Array.isArray(body.data) ? body.data : [];
        return tasks.filter((task: any) => task.parent === parentId);
    }

    /** Creates the scenario source task, then optionally seeds the given entities on it. */
    async function makeSourceTask(needs: {
        subtask?: boolean;
        timelog?: boolean;
        attachment?: boolean;
    }): Promise<string> {
        const sourceTaskId = await tasksTable.createTaskViaApi({
            projectId: sourceProjectId,
            stackId: sourceStackId,
            title: `CopyMove source ${randomUUID()}`,
        });
        // Give the task a cover so the cover toggle is meaningful (null on source would pass vacuously).
        const patchResponse = await page.request.patch(`/api/tasks/${sourceTaskId}`, {
            headers: await csrfHeaders(),
            data: { cover: SOURCE_COVER },
        });
        expect(patchResponse.ok(), `Cover seeding returned ${patchResponse.status()}`).toBeTruthy();

        if (needs.subtask) {
            await tasksTable.createTaskViaApi({
                projectId: sourceProjectId,
                stackId: sourceStackId,
                title: `CopyMove subtask ${randomUUID()}`,
                parentId: sourceTaskId,
            });
        }

        if (needs.timelog) {
            await details.openProjectTask(sourceProjectId, sourceTaskId);
            await details.openTimeEntries();
            await timelogs.create(sourceTaskId, "1h", `CopyMove timelog ${randomUUID()}`);
            await details.close();
        }

        if (needs.attachment) {
            await details.openProjectTask(sourceProjectId, sourceTaskId);
            const attachmentId = await details.addTaskAttachment(filePath);
            attachmentIds.push(attachmentId);
            await details.close();
        }

        return sourceTaskId;
    }

    test.beforeAll(async () => {
        userRoleTitle = await getDb().createActiveUserWithAccess(USER_EMAIL, PASSWORD, {
            people: { read: true },
            companies: { read: true },
            roles: { read: true },
            calendar: { read: true },
            timelogs: { read: true, write: true },
            project_settings: { read: true, write: true },
        });
        ({ browser, context, page } = await bootstrapContext({ ignoreAuth: true }));
        await new Auth(page).loginAndWaitForAuthenticatedRequest(USER_EMAIL, PASSWORD);

        project = new Project(page);
        board = new BoardView(page);
        details = new TaskDetails(page);
        tasksTable = new TasksTable(page);
        timelogs = new TaskTimeLogs(page);
        archives = new TaskArchives(page);
        preferences = new Preferences(page);

        // The drawer renders its Files and Time entries sections only when the
        // corresponding `taskDetails*` preferences are on; enable them for the run
        // and restore the originals in afterAll.
        await page.goto("/app");
        const snapshot = await preferences.snapshotPreferences();
        attachmentsPrefOriginal = Boolean(snapshot.taskDetailsAttachments);
        timePrefOriginal = Boolean(snapshot.taskDetailsTime);
        await preferences.toggleSetting("Task details", "Show attachments", true);
        await preferences.toggleSetting("Task details", "Show time entries", true);

        sourceProjectId = await project.addNew({ name: `CopyMove source ${TOKEN}` });
        if (!sourceProjectId) throw new Error("Source project was not created");
        destinationProjectId = await project.addNew({ name: `CopyMove destination ${TOKEN}` });
        if (!destinationProjectId) throw new Error("Destination project was not created");

        sourceStackId = await tasksTable.createStackViaApi({
            projectId: sourceProjectId,
            title: `CopyMove source stack ${TOKEN}`,
        });
        destinationStackId = await tasksTable.createStackViaApi({
            projectId: destinationProjectId,
            title: `CopyMove destination stack ${TOKEN}`,
        });

        filePath = path.join(os.tmpdir(), FILE_NAME);
        fs.writeFileSync(filePath, "copymove attachment body".repeat(20));
    });

    test.afterAll(async () => {
        const cleanupErrors: string[] = [];
        const attempt = async (label: string, action: () => Promise<unknown>) => {
            try {
                await action();
            } catch (error) {
                cleanupErrors.push(`${label}: ${error}`);
            }
        };

        // Attachments are not cascaded by task cleanup — delete each row explicitly.
        for (const attachmentId of attachmentIds) {
            await attempt(`delete attachment ${attachmentId}`, async () => {
                const response = await page.request.delete(`/api/files/attachment/${attachmentId}`, {
                    headers: await csrfHeaders(),
                });
                if (![200, 204, 404].includes(response.status())) {
                    throw new Error(`attachment ${attachmentId} cleanup returned HTTP ${response.status()}`);
                }
            });
        }

        // Restore the two task-details preferences to their original state.
        if (page && !page.isClosed()) {
            await attempt("restore Show attachments", () =>
                preferences.setPref("taskDetailsAttachments", attachmentsPrefOriginal)
            );
            await attempt("restore Show time entries", () =>
                preferences.setPref("taskDetailsTime", timePrefOriginal)
            );
            await attempt("close preferences", () => preferences.closePreferences());
        }

        // Tasks (children before parents) then projects, then the scenario user.
        if (sourceProjectId) {
            await attempt("cleanup source tasks", () => getDb().cleanupProjectTaskRecords(sourceProjectId));
            await attempt("delete source project", () => project.deleteById(sourceProjectId));
        }
        if (destinationProjectId) {
            await attempt("cleanup destination tasks", () =>
                getDb().cleanupProjectTaskRecords(destinationProjectId)
            );
            await attempt("delete destination project", () => project.deleteById(destinationProjectId));
        }
        if (userRoleTitle) {
            await attempt("delete scenario user", () => getDb().cleanupUser(USER_EMAIL));
            await attempt("delete scenario role", () => getDb().cleanupRole(userRoleTitle!));
        }

        await attempt("close db", () => closeDb());
        if (page) await attempt("close page", () => page.close());
        if (context) await attempt("close context", () => context.close());
        if (browser) await attempt("close browser", () => browser.close());
        if (cleanupErrors.length) throw new AggregateError(cleanupErrors, "CopyMove cleanup failed");
    });

    test("copy with all toggles on", async () => {
        const subtaskTitle = `CopyMove subtask ${randomUUID()}`;
        const sourceTaskId = await makeSourceTask({ subtask: true, timelog: true, attachment: true });
        // Rename the seeded subtask to a known title via a direct PATCH so the assertion is exact.
        const [seededSubtask] = await subtasksInProject(sourceProjectId, sourceTaskId);
        if (!seededSubtask) throw new Error("seeded subtask missing");
        const renameResponse = await page.request.patch(`/api/tasks/${seededSubtask.id}`, {
            headers: await csrfHeaders(),
            data: { title: subtaskTitle },
        });
        expect(renameResponse.ok(), "subtask rename returned an error").toBeTruthy();

        const newId = await duplicateTask(sourceTaskId, {
            cover: true,
            attachments: true,
            timelogs: true,
            subtasks: true,
        });

        const copy = await archives.loadTask(newId);
        expect(copy.project).toBe(destinationProjectId);
        expect(copy.stack).toBe(destinationStackId);
        expect(copy.title).toBe((await archives.loadTask(sourceTaskId)).title);
        expect(copy.cover).toBe(SOURCE_COVER);

        const sourceAttachments = await listAttachments(sourceTaskId);
        const copyAttachments = await listAttachments(newId);
        expect(sourceAttachments.length).toBe(1);
        expect(copyAttachments.length).toBe(1);
        expect(copyAttachments[0].fileId).toBe(sourceAttachments[0].fileId);
        // Track the copied attachment row for teardown.
        attachmentIds.push(copyAttachments[0].id);

        const sourceTimelogs = await timelogs.load(sourceTaskId);
        const copyTimelogs = await timelogs.load(newId);
        expect(sourceTimelogs.length).toBe(1);
        expect(copyTimelogs.length).toBe(1);
        expect(copyTimelogs[0].id).not.toBe(sourceTimelogs[0].id);
        expect(copyTimelogs[0].description).toBe(sourceTimelogs[0].description);

        const copySubtasks = await subtasksInProject(destinationProjectId, newId);
        expect(copySubtasks.length).toBe(1);
        expect(copySubtasks[0].title).toBe(subtaskTitle);

        // Source is left intact.
        const source = await archives.loadTask(sourceTaskId);
        expect(source.cover).toBe(SOURCE_COVER);
        expect((await timelogs.load(sourceTaskId)).length).toBe(1);
        expect((await listAttachments(sourceTaskId)).length).toBe(1);
        expect((await subtasksInProject(sourceProjectId, sourceTaskId)).length).toBe(1);
    });

    test("copy with all toggles off", async () => {
        const sourceTaskId = await makeSourceTask({ subtask: true, timelog: true, attachment: true });

        const newId = await duplicateTask(sourceTaskId, {
            cover: false,
            attachments: false,
            timelogs: false,
            subtasks: false,
        });

        const copy = await archives.loadTask(newId);
        expect(copy.project).toBe(destinationProjectId);
        expect(copy.stack).toBe(destinationStackId);
        expect(copy.cover).toBeNull();
        expect((await listAttachments(newId)).length).toBe(0);
        expect((await timelogs.load(newId)).length).toBe(0);
        expect((await subtasksInProject(destinationProjectId, newId)).length).toBe(0);

        // Source is left intact.
        expect((await listAttachments(sourceTaskId)).length).toBe(1);
        expect((await timelogs.load(sourceTaskId)).length).toBe(1);
        expect((await subtasksInProject(sourceProjectId, sourceTaskId)).length).toBe(1);
    });

    test("copy with subtasks only", async () => {
        const sourceTaskId = await makeSourceTask({ subtask: true });

        const newId = await duplicateTask(sourceTaskId, {
            cover: false,
            attachments: false,
            timelogs: false,
            subtasks: true,
        });

        const copy = await archives.loadTask(newId);
        expect(copy.project).toBe(destinationProjectId);
        expect(copy.stack).toBe(destinationStackId);
        expect(copy.cover).toBeNull();

        const copySubtasks = await subtasksInProject(destinationProjectId, newId);
        expect(copySubtasks.length).toBe(1);

        expect((await listAttachments(newId)).length).toBe(0);
        expect((await timelogs.load(newId)).length).toBe(0);

        // Source is left intact.
        expect((await subtasksInProject(sourceProjectId, sourceTaskId)).length).toBe(1);
    });

    test("copy with timelogs only", async () => {
        const sourceTaskId = await makeSourceTask({ timelog: true });

        const newId = await duplicateTask(sourceTaskId, {
            cover: false,
            attachments: false,
            timelogs: true,
            subtasks: false,
        });

        const copyTimelogs = await timelogs.load(newId);
        expect(copyTimelogs.length).toBe(1);
        expect((await timelogs.load(sourceTaskId)).length).toBe(1);

        expect((await listAttachments(newId)).length).toBe(0);
        expect((await subtasksInProject(destinationProjectId, newId)).length).toBe(0);

        const copy = await archives.loadTask(newId);
        expect(copy.project).toBe(destinationProjectId);
        expect(copy.stack).toBe(destinationStackId);
    });

    test("copy with attachments only", async () => {
        const sourceTaskId = await makeSourceTask({ attachment: true });

        const newId = await duplicateTask(sourceTaskId, {
            cover: false,
            attachments: true,
            timelogs: false,
            subtasks: false,
        });

        const sourceAttachments = await listAttachments(sourceTaskId);
        const copyAttachments = await listAttachments(newId);
        expect(sourceAttachments.length).toBe(1);
        expect(copyAttachments.length).toBe(1);
        expect(copyAttachments[0].fileId).toBe(sourceAttachments[0].fileId);
        attachmentIds.push(copyAttachments[0].id);

        expect((await timelogs.load(newId)).length).toBe(0);
        expect((await subtasksInProject(destinationProjectId, newId)).length).toBe(0);

        expect((await listAttachments(sourceTaskId)).length).toBe(1);
    });

    test("should move a task to another project via the dialog", async () => {
        test.setTimeout(90_000);
        const title = `CopyMove move ${randomUUID()}`;
        let taskId: string;
        try {
            await board.gotoProject(sourceProjectId);
            await board.addTaskToStack(sourceStackId, title);
            // The card's title is lazily rendered per intersection, so identify the new
            // task and the card by id instead.
            const created = (await tasksInProject(sourceProjectId)).find((t: any) => t.title === title);
            if (!created) throw new Error("created move task not found on the server");
            taskId = created.id;

            await board.openCardById(taskId);
            await archives.moveTaskToProject(taskId, destinationProjectId, destinationStackId);

            const movedTask = await archives.loadTask(taskId);
            expect(movedTask.project).toBe(destinationProjectId);
            expect(movedTask.stack).toBe(destinationStackId);
            const sourceStacks = await archives.loadProjectStacks(sourceProjectId);
            const destinationStacks = await archives.loadProjectStacks(destinationProjectId);
            expect(sourceStacks.find(stack => stack.id === sourceStackId)?.tasksOrder).not.toContain(taskId);
            expect(destinationStacks.find(stack => stack.id === destinationStackId)?.tasksOrder).toContain(
                taskId
            );

            await board.gotoProject(sourceProjectId);
            await expect(board.getCardById(taskId)).toHaveCount(0);
            await board.gotoProject(destinationProjectId);
            await expect(board.getCardById(taskId)).toBeVisible();
        } finally {
            // Close the drawer if it is still open; cleanup happens in afterAll.
            await details.close().catch(() => undefined);
        }
    });
});
