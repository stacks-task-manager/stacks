import { addDays, format } from "date-fns";
import { test, expect } from "../../fixtures";
import Gantt from "../../pages/gantt";
import Project from "../../pages/project";
import TaskDetails from "../../pages/taskDetails";
import TasksTable from "../../pages/tasksTable";
import Workbooks from "../../pages/workbooks";

const RUN_TAG = `WBDetail ${Date.now()}`;

/** Bare date key, matching the Gantt DOM's `data-start`/`data-end` convention (gantt.spec.ts). */
const day = (offset: number) => format(addDays(new Date(), offset), "yyyy-MM-dd");
/** Full ISO datetime (UTC midnight) for API date seeding, matching the convention in other specs. */
const isoDay = (offset: number) => `${day(offset)}T00:00:00.000Z`;

/**
 * Workbook detail view: task-table interactions, the Gantt view (keyboard and
 * pointer reschedules), the task-details overlay reached from the table, the
 * Gantt, and the `/app/workbooks/:id/:tid` deep link, plus parent/child tree
 * rendering. Workbook list CRUD, overview summaries, and title editing live in
 * workbooks.spec.ts.
 */
test.describe("/workbooks/:id detail", () => {
    let workbooks: Workbooks;
    let gantt: Gantt;
    let taskDetails: TaskDetails;
    let project: Project;
    let apiTasks: TasksTable;
    let projectId: string;
    let stackId: string;
    let workbookIds: string[] = [];
    let taskIds: string[] = [];
    /** Extra project/stack ids the tree test creates (cleaned before the scenario's own). */
    let extraProjectIds: string[] = [];
    let extraStackIds: string[] = [];
    let datedTaskId: string;
    let plainTaskId: string;

    const DATED_TOKEN = `WB dated ${RUN_TAG}`;
    const PLAIN_TOKEN = `WB plain ${RUN_TAG}`;

    test.beforeEach(async ({ page, login }) => {
        await login({ page });
        workbookIds = [];
        taskIds = [];
        extraProjectIds = [];
        extraStackIds = [];
        workbooks = new Workbooks(page);
        gantt = new Gantt(page);
        taskDetails = new TaskDetails(page);
        project = new Project(page);
        // API-level helpers do not depend on the table id; the workbook's own
        // TasksTable instance is created per test once the workbook id is known.
        apiTasks = new TasksTable(page);

        projectId = await project.addNew({ name: `WB detail ${RUN_TAG}` });
        stackId = await apiTasks.createStackViaApi({ projectId, title: `Stack ${RUN_TAG}` });

        datedTaskId = await apiTasks.createTaskViaApi({
            projectId,
            stackId,
            title: DATED_TOKEN,
        });
        await apiTasks.setTaskStartDateViaApi(datedTaskId, isoDay(1));
        await apiTasks.setTaskDueDateAndProgressViaApi(datedTaskId, isoDay(2), 0);

        plainTaskId = await apiTasks.createTaskViaApi({
            projectId,
            stackId,
            title: PLAIN_TOKEN,
        });
        taskIds.push(datedTaskId, plainTaskId);
    });

    test.afterEach(async () => {
        const errors: string[] = [];
        for (const workbookId of workbookIds) {
            try {
                await workbooks.deleteViaApi(workbookId);
            } catch (error) {
                errors.push(`workbook ${workbookId}: ${error}`);
            }
        }
        // Reverse registration (creation) order deletes children before their parents.
        for (const taskId of [...taskIds].reverse()) {
            try {
                await apiTasks.deleteTaskViaApi(taskId);
            } catch (error) {
                errors.push(`task ${taskId}: ${error}`);
            }
        }
        for (const treeStackId of extraStackIds) {
            try {
                await apiTasks.deleteStackViaApi(treeStackId);
            } catch (error) {
                errors.push(`stack ${treeStackId}: ${error}`);
            }
        }
        for (const treeProjectId of extraProjectIds) {
            try {
                await project.deleteById(treeProjectId);
            } catch (error) {
                errors.push(`project ${treeProjectId}: ${error}`);
            }
        }
        try {
            await apiTasks.deleteStackViaApi(stackId);
        } catch (error) {
            errors.push(`stack ${stackId}: ${error}`);
        }
        try {
            await project.deleteById(projectId);
        } catch (error) {
            errors.push(`project ${projectId}: ${error}`);
        }
        if (errors.length > 0) {
            throw new Error(`Cleanup failed:\n${errors.join("\n")}`);
        }
    });

    /** Creates a workbook scoped to the seeded project and remembers it for cleanup. */
    const createWorkbook = async (title: string) => {
        const workbookId = await workbooks.createViaApi({
            title,
            filters: { projects: [projectId], state: "todo" },
        });
        workbookIds.push(workbookId);
        return workbookId;
    };

    test("gantt view schedules a dated task, reschedules it, and the dates persist", async ({ page }) => {
        const workbookId = await createWorkbook(`Gantt ${RUN_TAG}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.selectView("gantt");

        await gantt.reveal(datedTaskId);
        await gantt.expectDates(datedTaskId, day(1), day(2));

        // Keyboard reschedule flow: focus the bar, F2, edit the date range.
        await gantt.editDates(datedTaskId, day(3), day(5));
        await gantt.expectDates(datedTaskId, day(3), day(5));

        // The reschedule must survive a reload (server-side PATCH, not local state).
        await page.reload();
        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.selectView("gantt");
        await gantt.expectDates(datedTaskId, day(3), day(5));
    });

    test("dragging a Gantt bar moves the task and the new dates persist", async ({ page }) => {
        const workbookId = await createWorkbook(`Gantt drag ${RUN_TAG}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.selectView("gantt");

        await gantt.reveal(datedTaskId);
        await gantt.expectDates(datedTaskId, day(1), day(2));

        // A two-day drag shifts the whole bar; the drop saves through the API.
        await gantt.drag(datedTaskId, 2);
        await gantt.expectDates(datedTaskId, day(3), day(4));

        await page.reload();
        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.selectView("gantt");
        await gantt.expectDates(datedTaskId, day(3), day(4));
    });

    test("clicking a Gantt row opens the task details overlay and closing returns to the workbook", async ({
        page,
    }) => {
        const workbookId = await createWorkbook(`Gantt nav ${RUN_TAG}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.selectView("gantt");

        await gantt.expectTaskNavigation(datedTaskId);
        await taskDetails.waitUntilOpen();
        await taskDetails.expectTaskId(datedTaskId);

        await taskDetails.close();
        await page.waitForURL(`**/app/workbooks/${workbookId}`);
        await expect(workbooks.workbookView).toBeVisible();
    });

    test("clicking a table row opens the task details overlay and closing returns to the workbook", async ({
        page,
    }) => {
        const workbookId = await createWorkbook(`Table nav ${RUN_TAG}`);
        const table = new TasksTable(page, `workbook:${workbookId}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        await table.openTaskFromRow(plainTaskId);
        await taskDetails.waitUntilOpen();
        await taskDetails.expectTaskId(plainTaskId);

        await taskDetails.close();
        await page.waitForURL(`**/app/workbooks/${workbookId}`);
        await expect(workbooks.workbookView).toBeVisible();
    });

    test("the task-details deep link opens the overlay and closing returns to the workbook", async ({
        page,
    }) => {
        const workbookId = await createWorkbook(`Deep link ${RUN_TAG}`);

        await workbooks.openTaskDeepLink(workbookId, plainTaskId);
        await taskDetails.waitUntilOpen();
        await taskDetails.expectTaskId(plainTaskId);

        await taskDetails.close();
        await page.waitForURL(`**/app/workbooks/${workbookId}`);
        await expect(workbooks.workbookView).toBeVisible();
    });

    test("toolbar search narrows the workbook task list", async ({ page }) => {
        const workbookId = await createWorkbook(`Search ${RUN_TAG}`);
        const table = new TasksTable(page, `workbook:${workbookId}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        await workbooks.searchTasks(`dated ${RUN_TAG}`);
        await table.expectRowVisible(datedTaskId);
        await table.expectRowAbsent(plainTaskId);

        await workbooks.searchTasks("");
        await table.expectRowVisible(datedTaskId);
        await table.expectRowVisible(plainTaskId);
    });

    test("renaming the workbook title inline persists", async ({ page }) => {
        const workbookId = await createWorkbook(`Rename ${RUN_TAG}`);
        const renamed = `Renamed ${RUN_TAG}`;

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        await workbooks.renameTitleInline(renamed);
        await workbooks.expectToolbarTitle(renamed);

        const record = (await workbooks.listViaApi()).find(
            (candidate: { id: string }) => candidate.id === workbookId
        );
        expect(record?.title).toBe(renamed);

        await page.reload();
        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.expectToolbarTitle(renamed);
    });

    test("add-task dialog creates a task that appears after reloading the table", async ({ page }) => {
        const workbookId = await createWorkbook(`Add task ${RUN_TAG}`);
        const table = new TasksTable(page, `workbook:${workbookId}`);
        const newTaskTitle = `WB added ${RUN_TAG}`;

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        await workbooks.openAddTaskDialog();
        const newTaskId = await workbooks.createTaskViaDialog(newTaskTitle, { projectId, stackId });
        taskIds.push(newTaskId);

        await workbooks.reloadTasks();
        await table.expectRowVisible(newTaskId);
        await expect(table.cell(newTaskId, "title")).toContainText(newTaskTitle);
    });

    test("reloading the table reflects server-side changes", async ({ page }) => {
        const workbookId = await createWorkbook(`Reload ${RUN_TAG}`);
        const table = new TasksTable(page, `workbook:${workbookId}`);
        const serverTitle = `WB server ${RUN_TAG}`;

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        // Change the task outside the open page so only a refetch can reveal it.
        await apiTasks.setTaskTitleViaApi(plainTaskId, serverTitle);

        await workbooks.reloadTasks();
        await expect(table.cell(plainTaskId, "title")).toContainText(serverTitle);
    });

    test("parent and child tasks render as a nested tree in the workbook table", async ({ page }) => {
        // A dedicated project keeps the tree scoped: the shared scenario's tasks
        // would add rows and break the chain assertions.
        const treeProjectId = await project.addNew({ name: `WB tree ${RUN_TAG}` });
        extraProjectIds.push(treeProjectId);
        const treeStackId = await apiTasks.createStackViaApi({
            projectId: treeProjectId,
            title: `Tree stack ${RUN_TAG}`,
        });
        extraStackIds.push(treeStackId);

        // Register each id right after creation so a failed child creation still cleans the parent.
        const parentId = await apiTasks.createTaskViaApi({
            projectId: treeProjectId,
            stackId: treeStackId,
            title: `WB tree parent ${RUN_TAG}`,
        });
        taskIds.push(parentId);
        const childId = await apiTasks.createTaskViaApi({
            projectId: treeProjectId,
            stackId: treeStackId,
            title: `WB tree child ${RUN_TAG}`,
            parentId,
        });
        taskIds.push(childId);

        const treeWorkbookId = await workbooks.createViaApi({
            title: `WB tree ${RUN_TAG}`,
            filters: { projects: [treeProjectId], state: "all" },
        });
        workbookIds.push(treeWorkbookId);

        await workbooks.openWorkbook(treeWorkbookId);
        await workbooks.waitForTasks(treeWorkbookId);
        const table = new TasksTable(page, `workbook:${treeWorkbookId}`);
        await table.expectNestedTaskTree([parentId, childId]);
    });
});
