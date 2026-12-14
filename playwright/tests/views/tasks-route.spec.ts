import { addDays, format } from "date-fns";
import type { Browser, BrowserContext, Page } from "@playwright/test";
import { test, expect } from "../../fixtures";
import { bootstrapContext } from "../../fixtures/bootstrapContext";
import users from "../../config/users";
import Project from "../../pages/project";
import TaskDetails from "../../pages/taskDetails";
import TasksTable from "../../pages/tasksTable";

/**
 * Filter-key coverage for the filtered tasks route (`/app/tasks?…`): the keys the
 * existing specs do not touch (query, assigned/unassigned, open/completed, ids
 * comma-splitting, stack, from/to overlap windows, start/due whole-day windows,
 * parent, archived), the blank/error states, and the task-details deep link that
 * keeps its filter. In-cell edits and the priority/tag/status/progress keys live
 * in tasks-filtered-table.spec.ts.
 *
 * Reproduce: `yarn playwright test tests/views/tasks-route.spec.ts --project=chrome --retries=0`
 */
const RUN_TAG = `Tasks route ${Date.now()}`;
const PROJECT_A = `Tasks route project A ${RUN_TAG}`;
const PROJECT_B = `Tasks route project B ${RUN_TAG}`;
const PROJECT_C = `Tasks route project C ${RUN_TAG}`;
const STACK_A = "Route stack A";
const STACK_A2 = "Route stack A2";
const STACK_B = "Route stack B";
const STACK_C = "Route stack C";
const TITLE_TOKEN = `Route query title ${RUN_TAG}`;
const DESC_TOKEN = `Route query description ${RUN_TAG}`;

/** Full ISO datetime (UTC midnight) for API date seeding, matching the convention in other specs. */
const day = (offset: number) => `${format(addDays(new Date(), offset), "yyyy-MM-dd")}T00:00:00.000Z`;

test.describe("Tasks - Filtered route filter keys and states", () => {
    let browser: Browser;
    let context: BrowserContext;
    let page: Page;
    let project: Project;
    let tasksTable: TasksTable;
    let taskDetails: TaskDetails;
    let projectAId: string;
    let projectBId: string;
    let projectCId: string;
    let stackAId: string;
    let stackA2Id: string;
    let stackBId: string;
    let stackCId: string;
    let queryTaskId: string;
    let assignedTaskId: string;
    let doneTaskId: string;
    let taskBId: string;
    /**
     * Task ids the parent/archived tests create, registered in creation order;
     * cleaned (in reverse, so children precede parents) before their project.
     */
    let extraTaskIds: string[] = [];

    test.beforeAll(async ({ login: loginPage }: any) => {
        ({ browser, context, page } = await bootstrapContext());
        await loginPage({ page });

        project = new Project(page);
        tasksTable = new TasksTable(page);
        taskDetails = new TaskDetails(page);

        projectAId = await project.addNew({ name: PROJECT_A });
        projectBId = await project.addNew({ name: PROJECT_B });
        projectCId = await project.addNew({ name: PROJECT_C });
        stackAId = await tasksTable.createStackViaApi({ projectId: projectAId, title: STACK_A });
        stackA2Id = await tasksTable.createStackViaApi({ projectId: projectAId, title: STACK_A2 });
        stackBId = await tasksTable.createStackViaApi({ projectId: projectBId, title: STACK_B });
        stackCId = await tasksTable.createStackViaApi({ projectId: projectCId, title: STACK_C });

        queryTaskId = await tasksTable.createTaskViaApi({
            projectId: projectAId,
            stackId: stackAId,
            title: TITLE_TOKEN,
        });
        await tasksTable.setTaskDescriptionViaApi(queryTaskId, DESC_TOKEN);

        assignedTaskId = await tasksTable.createTaskViaApi({
            projectId: projectAId,
            stackId: stackAId,
            title: `Route assigned ${RUN_TAG}`,
        });
        const personId = await tasksTable.getPersonIdByEmail(users.admin.username);
        await tasksTable.setTaskAssigneesViaApi(assignedTaskId, [personId]);
        await tasksTable.setTaskStartDateViaApi(assignedTaskId, day(1));
        await tasksTable.setTaskDueDateAndProgressViaApi(assignedTaskId, day(2), 0);

        doneTaskId = await tasksTable.createTaskViaApi({
            projectId: projectAId,
            stackId: stackA2Id,
            title: `Route done ${RUN_TAG}`,
        });
        await tasksTable.setTaskDoneViaApi(doneTaskId, true);

        taskBId = await tasksTable.createTaskViaApi({
            projectId: projectBId,
            stackId: stackBId,
            title: `Route project B ${RUN_TAG}`,
        });
    });

    test.beforeEach(({ attachVideoContext }: any) => {
        attachVideoContext(context);
    });

    test.afterAll(async () => {
        const cleanupErrors: string[] = [];

        for (const [label, taskId] of [
            ["query task", queryTaskId],
            ["assigned task", assignedTaskId],
            ["done task", doneTaskId],
            ["project B task", taskBId],
        ] as const) {
            try {
                if (page && !page.isClosed() && taskId) await tasksTable.deleteTaskViaApi(taskId);
            } catch (error) {
                cleanupErrors.push(`${label} cleanup failed: ${error}`);
            }
        }

        // Reverse registration order deletes children before their parents.
        for (const [index, taskId] of [...extraTaskIds].reverse().entries()) {
            try {
                if (page && !page.isClosed() && taskId) await tasksTable.deleteTaskViaApi(taskId);
            } catch (error) {
                cleanupErrors.push(`extra task #${index} cleanup failed: ${error}`);
            }
        }

        for (const [label, projectId] of [
            ["project A", projectAId],
            ["project B", projectBId],
            ["project C", projectCId],
        ] as const) {
            try {
                if (page && !page.isClosed() && projectId) await project.deleteById(projectId);
            } catch (error) {
                cleanupErrors.push(`${label} cleanup failed: ${error}`);
            }
        }

        // bootstrapContext() launches the browser outside Playwright's management,
        // so teardown happens here — same pattern as tasks-filtered-table.spec.ts.
        try {
            if (page && !page.isClosed()) await page.close();
        } catch (error) {
            cleanupErrors.push(`page close failed: ${error}`);
        }
        try {
            if (context) await context.close();
        } catch (error) {
            cleanupErrors.push(`context close failed: ${error}`);
        }
        try {
            if (browser) await browser.close();
        } catch (error) {
            cleanupErrors.push(`browser close failed: ${error}`);
        }

        if (cleanupErrors.length > 0) {
            throw new Error(`Cleanup failed:\n${cleanupErrors.join("\n")}`);
        }
    });

    test("query matches task titles and descriptions", async () => {
        await tasksTable.openFilteredTasks({ project: projectAId, query: TITLE_TOKEN });
        await tasksTable.expectRowVisible(queryTaskId);
        await tasksTable.expectRowAbsent(assignedTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);
        await tasksTable.expectRowAbsent(taskBId);

        const apiIds = await tasksTable.filteredTaskIds({ project: projectAId, query: TITLE_TOKEN });
        expect(apiIds).toContain(queryTaskId);
        expect(apiIds).not.toContain(assignedTaskId);

        await tasksTable.openFilteredTasks({ project: projectAId, query: DESC_TOKEN });
        await tasksTable.expectRowVisible(queryTaskId);
        await tasksTable.expectRowAbsent(assignedTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);
    });

    test("assigned and unassigned keys split the project tasks", async () => {
        await tasksTable.openFilteredTasks({ project: projectAId, assigned: "true" });
        await tasksTable.expectRowVisible(assignedTaskId);
        await tasksTable.expectRowAbsent(queryTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);

        const apiIds = await tasksTable.filteredTaskIds({ project: projectAId, assigned: "true" });
        expect(apiIds).toContain(assignedTaskId);
        expect(apiIds).not.toContain(queryTaskId);

        await tasksTable.openFilteredTasks({ project: projectAId, unassigned: "true" });
        await tasksTable.expectRowVisible(queryTaskId);
        await tasksTable.expectRowVisible(doneTaskId);
        await tasksTable.expectRowAbsent(assignedTaskId);
    });

    test("open and completed keys split the project tasks", async () => {
        await tasksTable.openFilteredTasks({ project: projectAId, completed: "true" });
        await tasksTable.expectRowVisible(doneTaskId);
        await tasksTable.expectRowAbsent(queryTaskId);
        await tasksTable.expectRowAbsent(assignedTaskId);

        await tasksTable.openFilteredTasks({ project: projectAId, open: "true" });
        await tasksTable.expectRowVisible(queryTaskId);
        await tasksTable.expectRowVisible(assignedTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);
    });

    test("ids accepts a comma-separated list and stack scopes one stack", async () => {
        await tasksTable.openFilteredTasks({ ids: `${queryTaskId},${assignedTaskId}` });
        await tasksTable.expectRowVisible(queryTaskId);
        await tasksTable.expectRowVisible(assignedTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);

        await tasksTable.openFilteredTasks({ project: projectAId, stack: stackA2Id });
        await tasksTable.expectRowVisible(doneTaskId);
        await tasksTable.expectRowAbsent(queryTaskId);
        await tasksTable.expectRowAbsent(assignedTaskId);

        const apiIds = await tasksTable.filteredTaskIds({ stack: stackA2Id });
        expect(apiIds).toContain(doneTaskId);
        expect(apiIds).not.toContain(queryTaskId);
    });

    test("from and to form an overlap window that keeps undated tasks", async () => {
        const nearFrom = await tasksTable.dayWindowValue(0);
        const nearTo = await tasksTable.dayWindowValue(10);
        await tasksTable.openFilteredTasks({ project: projectAId, from: nearFrom, to: nearTo });
        await tasksTable.expectRowVisible(assignedTaskId);
        await tasksTable.expectRowVisible(queryTaskId);

        // A window beyond the task's dates excludes it; undated tasks stay unconstrained.
        const farFrom = await tasksTable.dayWindowValue(30);
        const farTo = await tasksTable.dayWindowValue(40);
        await tasksTable.openFilteredTasks({ project: projectAId, from: farFrom, to: farTo });
        await tasksTable.expectRowAbsent(assignedTaskId);
        await tasksTable.expectRowVisible(queryTaskId);
    });

    test("start and due whole-day windows select only tasks dated inside them", async () => {
        const startDay = await tasksTable.dayWindowValue(1);
        await tasksTable.openFilteredTasks({
            project: projectAId,
            startFrom: startDay,
            startTo: startDay,
        });
        await tasksTable.expectRowVisible(assignedTaskId);
        await tasksTable.expectRowAbsent(queryTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);

        const dueDay = await tasksTable.dayWindowValue(2);
        await tasksTable.openFilteredTasks({
            project: projectAId,
            dueFrom: dueDay,
            dueTo: dueDay,
        });
        await tasksTable.expectRowVisible(assignedTaskId);
        await tasksTable.expectRowAbsent(queryTaskId);
        await tasksTable.expectRowAbsent(doneTaskId);

        // No task starts that far out: the route renders its empty state.
        const farDay = await tasksTable.dayWindowValue(30);
        await tasksTable.gotoEmptyFilteredTasks({
            project: projectAId,
            startFrom: farDay,
            startTo: farDay,
        });
    });

    test("invalid filter values are dropped and the remaining filter still applies", async () => {
        await tasksTable.openFilteredTasks({ project: projectAId, priority: "bogus" });
        await tasksTable.expectRowCount(3);

        await tasksTable.openFilteredTasks({ project: projectAId, dueFrom: "2026-02-30" });
        await tasksTable.expectRowCount(3);

        await tasksTable.openFilteredTasks({ project: projectAId, progress: "abc" });
        await tasksTable.expectRowCount(3);
    });

    test("a malformed filter uuid shows the load-error slate and no filter shows the blank slate", async () => {
        await tasksTable.expectErrorSlate({ ids: "not-a-uuid" });
        await tasksTable.expectNoFilterSlate();
    });

    test("the task-details deep link opens the drawer and closing keeps the filter", async () => {
        await tasksTable.openTaskDetailsDeepLink(queryTaskId, { project: projectAId });
        await taskDetails.waitUntilOpen();
        await taskDetails.expectTaskId(queryTaskId);

        await taskDetails.close();
        await taskDetails.expectPath("/app/tasks", { project: projectAId });
        // The kept project filter shows every project A task — including the done one —
        // and must exclude the project B task.
        await tasksTable.expectRowVisible(queryTaskId);
        await tasksTable.expectRowVisible(doneTaskId);
        await tasksTable.expectRowAbsent(taskBId);
    });

    test("the parent key returns only the direct subtasks of a task", async () => {
        // Register each id right after creation so a failed child creation still cleans the parent.
        const parentId = await tasksTable.createTaskViaApi({
            projectId: projectCId,
            stackId: stackCId,
            title: `Route parent ${RUN_TAG}`,
        });
        extraTaskIds.push(parentId);
        const childId = await tasksTable.createTaskViaApi({
            projectId: projectCId,
            stackId: stackCId,
            title: `Route child ${RUN_TAG}`,
            parentId,
        });
        extraTaskIds.push(childId);

        await tasksTable.openFilteredTasks({ project: projectCId, parent: parentId });
        await tasksTable.expectRowVisible(childId);
        await tasksTable.expectRowAbsent(parentId);
        await tasksTable.expectRowAbsent(queryTaskId);

        const apiIds = await tasksTable.filteredTaskIds({ project: projectCId, parent: parentId });
        expect(apiIds).toEqual([childId]);
    });

    test("the archived key shows archived tasks and the default list hides them", async () => {
        const archivedId = await tasksTable.createTaskViaApi({
            projectId: projectCId,
            stackId: stackCId,
            title: `Route archived ${RUN_TAG}`,
        });
        extraTaskIds.push(archivedId);
        await tasksTable.archiveTaskViaApi(archivedId);

        // Without the key, archived tasks stay out of the project's list.
        await tasksTable.openFilteredTasks({ project: projectCId });
        await tasksTable.expectRowAbsent(archivedId);

        // With the key, only the archived tasks of the project come back.
        await tasksTable.openFilteredTasks({ project: projectCId, archived: "true" });
        await tasksTable.expectRowVisible(archivedId);
        await tasksTable.expectRowAbsent(queryTaskId);
        await tasksTable.expectRowCount(1);
    });
});
