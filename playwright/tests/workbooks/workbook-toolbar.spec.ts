import { test, expect } from "../../fixtures";
import Project from "../../pages/project";
import TasksTable from "../../pages/tasksTable";
import Workbooks from "../../pages/workbooks";

const RUN_TAG = `WBToolbar ${Date.now()}`;

/**
 * Workbook list and detail chrome: exports (including the JSON payload),
 * permissions, the create dialog's validation and its filter fields, keyboard
 * navigation, unknown-id recovery, and delete cancellation. Workbook CRUD basics
 * live in workbooks.spec.ts; detail-view content lives in workbook-detail.spec.ts.
 */
test.describe("/workbooks toolbar and list flows", () => {
    let workbooks: Workbooks;
    let project: Project;
    let apiTasks: TasksTable;
    let projectId: string;
    let stackId: string;
    let taskId: string;
    let workbookIds: string[] = [];
    let projectIds: string[] = [];
    let taskIds: string[] = [];

    test.beforeEach(async ({ page, login }) => {
        await login({ page });
        workbookIds = [];
        projectIds = [];
        taskIds = [];
        workbooks = new Workbooks(page);
        project = new Project(page);
        apiTasks = new TasksTable(page);

        projectId = await project.addNew({ name: `WB toolbar ${RUN_TAG}` });
        projectIds.push(projectId);
        stackId = await apiTasks.createStackViaApi({ projectId, title: `Stack ${RUN_TAG}` });
        taskId = await apiTasks.createTaskViaApi({
            projectId,
            stackId,
            title: `WB toolbar task ${RUN_TAG}`,
        });
        taskIds.push(taskId);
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
        for (const ownedTaskId of taskIds) {
            try {
                await apiTasks.deleteTaskViaApi(ownedTaskId);
            } catch (error) {
                errors.push(`task ${ownedTaskId}: ${error}`);
            }
        }
        for (const ownedProjectId of projectIds) {
            try {
                await project.deleteById(ownedProjectId);
            } catch (error) {
                errors.push(`project ${ownedProjectId}: ${error}`);
            }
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

    test("exports the workbook as JSON and as Excel from the toolbar menu", async () => {
        const workbookId = await createWorkbook(`Export ${RUN_TAG}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        const jsonExport = await workbooks.exportViaMenu("json");
        workbooks.expectExportResult(jsonExport, "json", "workbook");
        // The payload carries the workbook's tasks, not only metadata.
        expect(jsonExport.body.toString("utf8")).toContain(`WB toolbar task ${RUN_TAG}`);

        const excelExport = await workbooks.exportViaMenu("excel");
        workbooks.expectExportResult(excelExport, "xlsx", "workbook");
    });

    test("the create dialog's state, priority and overdue filters shape the workbook", async ({ page }) => {
        // Only the high-priority overdue task passes all three filters: the seeded
        // task has no priority, and the done task fails priority and overdue.
        const highOverdueId = await apiTasks.createTaskViaApi({
            projectId,
            stackId,
            title: `WB dialog overdue ${RUN_TAG}`,
        });
        taskIds.push(highOverdueId);
        await apiTasks.setTaskPriorityViaApi(highOverdueId, "high");
        await apiTasks.setTaskDueDateAndProgressViaApi(highOverdueId, "2020-01-01T00:00:00.000Z", 0);

        const doneId = await apiTasks.createTaskViaApi({
            projectId,
            stackId,
            title: `WB dialog done ${RUN_TAG}`,
        });
        taskIds.push(doneId);
        await apiTasks.setTaskDoneViaApi(doneId, true);

        await workbooks.open();
        await workbooks.openCreateDialog();
        await workbooks.fillTitle(`Dialog filters ${RUN_TAG}`);
        await workbooks.selectProject(projectId, `WB toolbar ${RUN_TAG}`);
        await workbooks.selectTaskState("all");
        await workbooks.selectTaskPriority("high");
        await workbooks.enableOverdueFilter();
        const workbookId = await workbooks.saveDialog();
        workbookIds.push(workbookId);

        const table = new TasksTable(page, `workbook:${workbookId}`);
        await table.expectRowCount(1);
        await table.expectRowVisible(highOverdueId);
        await table.expectRowAbsent(taskId);
        await table.expectRowAbsent(doneId);

        const record = (await workbooks.listViaApi()).find(
            (candidate: { id: string }) => candidate.id === workbookId
        );
        expect(record?.filters.state).toBe("all");
        expect(record?.filters.priority).toBe("high");
        expect(record?.filters.overdue).toBe(true);
    });

    test("permissions dialog toggles the public flag and the change persists", async () => {
        const workbookId = await createWorkbook(`Permissions ${RUN_TAG}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);

        await workbooks.openPermissionsDialog();
        await workbooks.togglePublicAndSave();

        // A new workbook defaults to public, so the first toggle flips it private.
        let record = (await workbooks.listViaApi()).find(
            (candidate: { id: string }) => candidate.id === workbookId
        );
        expect(record?.permissions?.isPublic).toBe(false);

        // Toggle back so the scenario also proves the reverse direction.
        await workbooks.openPermissionsDialog();
        await workbooks.togglePublicAndSave();

        record = (await workbooks.listViaApi()).find(
            (candidate: { id: string }) => candidate.id === workbookId
        );
        expect(record?.permissions?.isPublic).toBe(true);
    });

    test("create dialog keeps save disabled until a title is entered and cancel creates nothing", async () => {
        await workbooks.open();

        await workbooks.openCreateDialog();
        await workbooks.expectSaveDisabledWithoutTitle();
        await workbooks.fillTitle(`Cancelled ${RUN_TAG}`);
        await workbooks.expectSaveEnabled();
        await workbooks.cancelDialog();

        const titles = (await workbooks.listViaApi()).map((workbook: { title: string }) => workbook.title);
        expect(titles).not.toContain(`Cancelled ${RUN_TAG}`);
    });

    test("a list card opens through keyboard activation", async () => {
        const workbookId = await createWorkbook(`Keyboard ${RUN_TAG}`);

        await workbooks.open();
        await workbooks.openCardByKeyboard(workbookId);
    });

    test("an unknown workbook id redirects back to the list", async () => {
        await workbooks.openUnknownWorkbook(crypto.randomUUID());
    });

    test("cancelling the delete confirmation keeps the workbook", async () => {
        const workbookId = await createWorkbook(`Keep ${RUN_TAG}`);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.cancelDelete();

        const ids = (await workbooks.listViaApi()).map((workbook: { id: string }) => workbook.id);
        expect(ids).toContain(workbookId);
    });

    test("a workbook whose filters match no task shows the empty slate", async () => {
        const emptyProjectId = await project.addNew({ name: `WB empty ${RUN_TAG}` });
        projectIds.push(emptyProjectId);

        const workbookId = await workbooks.createViaApi({
            title: `Empty ${RUN_TAG}`,
            filters: { projects: [emptyProjectId], state: "all" },
        });
        workbookIds.push(workbookId);

        await workbooks.openWorkbook(workbookId);
        await workbooks.waitForTasks(workbookId);
        await workbooks.expectEmptySlate();
    });
});
