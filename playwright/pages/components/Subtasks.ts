import { expect, Locator, Page } from "@playwright/test";
import { DateRangePicker } from "./DatePicker";

export class Subtasks {
    public page: Page;
    public dateRangePicker: DateRangePicker;
    public wrapper: Locator;
    public input: Locator;
    public addButton: Locator;

    constructor(page: Page) {
        this.page = page;
        this.dateRangePicker = new DateRangePicker(page);
        this.wrapper = page.getByTestId("subtasks-wrapper");
        this.input = this.wrapper.getByTestId("subtasks-input");
        this.addButton = this.wrapper.getByTestId("new-subtask-button");
    }

    public async saveSubtask(subtask: string) {
        await this.input.fill(subtask);
        await this.input.press("Enter");
        await this.expectSubtaskVisible(subtask);
    }

    public async addSubtask(subtask: string) {
        if (await this.input.isVisible()) {
            await this.saveSubtask(subtask);
            return;
        }

        await this.addButton.click();
        await this.input.waitFor({ state: "visible" });
        await this.saveSubtask(subtask);
    }

    public async getSubtasks() {
        return await this.wrapper.getByTestId("subtask-item").all();
    }

    public async countSubtasks(): Promise<number> {
        return await this.wrapper.getByTestId("subtask-item").count();
    }

    public async expectSubtaskHidden(title: string): Promise<void> {
        await expect(this.subtaskRowByTitle(title)).toBeHidden();
    }

    public async getSubtaskId(title: string): Promise<string> {
        return this.getSubtaskIdFromRow(this.subtaskRowByTitle(title));
    }

    public async expectSubtaskPersisted(projectId: string, parentId: string, title: string): Promise<void> {
        const response = await this.page.request.get(`/api/tasks?project=${projectId}`);
        expect(response.ok()).toBeTruthy();
        const responseBody = await response.json();
        const tasks = responseBody.data ?? responseBody;
        expect(tasks).toEqual(expect.arrayContaining([expect.objectContaining({ title, parent: parentId })]));
    }

    public async detachSubtask(title: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        const subtaskId = await this.getSubtaskIdFromRow(row);
        const menu = await this.openSubtaskMenu(row, subtaskId);
        const detachAction = menu.getByTestId(`subtask-menu-detach-${subtaskId}`);
        await expect(detachAction).toBeVisible();
        await detachAction.click();
        const confirmButton = this.page.getByTestId("confirm-dialog-confirm-button");
        await expect(confirmButton).toBeVisible();
        const updateResponse = this.page.waitForResponse(
            response =>
                response.request().method() === "PATCH" && response.url().includes(`/api/tasks/${subtaskId}`)
        );
        await confirmButton.click();
        const response = await updateResponse;
        expect(response.ok()).toBeTruthy();
    }

    public async deleteSubtask(title: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        const subtaskId = await this.getSubtaskIdFromRow(row);
        const menu = await this.openSubtaskMenu(row, subtaskId);
        const deleteAction = menu.getByTestId(`subtask-menu-delete-${subtaskId}`);
        await expect(deleteAction).toBeVisible();
        await deleteAction.click();
        const confirmButton = this.page.getByTestId("confirm-dialog-confirm-button");
        await expect(confirmButton).toBeVisible();
        const deleteResponse = this.page.waitForResponse(
            response =>
                response.request().method() === "DELETE" && response.url().includes(`/api/tasks/${subtaskId}`)
        );
        await confirmButton.click();
        const response = await deleteResponse;
        expect(response.ok()).toBeTruthy();
    }

    public async pressAddHotkey(): Promise<void> {
        await this.page.keyboard.press("Shift+S");
        await this.input.waitFor({ state: "visible" });
    }

    public async expectInputVisible(): Promise<void> {
        await expect(this.input).toBeVisible();
    }

    public async toggleCompletion(title: string): Promise<void> {
        await this.subtaskStateByTitle(title).click();
    }

    public async expectMenuActions(title: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        const subtaskId = await this.getSubtaskIdFromRow(row);
        const menu = await this.openSubtaskMenu(row, subtaskId);
        for (const action of ["open-task", "edit-inline", "add-here", "detach", "delete"]) {
            await expect(menu.getByTestId(`subtask-menu-${action}-${subtaskId}`)).toBeVisible();
        }
        await row.getByTestId("subtask-menu-button").click({ force: true });
        await expect(menu).toBeHidden();
    }

    public async editInlineFromMenu(title: string, updatedTitle: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        const subtaskId = await this.getSubtaskIdFromRow(row);
        const menu = await this.openSubtaskMenu(row, subtaskId);
        const editAction = menu.getByTestId(`subtask-menu-edit-inline-${subtaskId}`);
        await expect(editAction).toBeVisible();
        await editAction.click();
        const input = this.wrapper.getByTestId("subtask-title-input");
        await expect(input).toBeVisible();
        await input.fill(updatedTitle);
        const updateResponse = this.page.waitForResponse(
            response =>
                response.request().method() === "PATCH" && response.url().includes(`/api/tasks/${subtaskId}`)
        );
        await this.page.keyboard.press("Enter");
        expect((await updateResponse).ok()).toBeTruthy();
    }

    public async editInlineWithModifier(title: string, updatedTitle: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        const subtaskId = await this.getSubtaskIdFromRow(row);
        const modifier = process.platform === "darwin" ? "Meta" : "Control";
        await row.getByTestId("subtask-title").click({ modifiers: [modifier] });
        const input = this.wrapper.getByTestId("subtask-title-input");
        await input.fill(updatedTitle);
        const updateResponse = this.page.waitForResponse(
            response =>
                response.request().method() === "PATCH" && response.url().includes(`/api/tasks/${subtaskId}`)
        );
        await this.page.keyboard.press("Enter");
        expect((await updateResponse).ok()).toBeTruthy();
    }

    public async openSubtask(title: string): Promise<void> {
        await this.subtaskRowByTitle(title).getByTestId("subtask-title").click();
    }

    public async expectSubtaskVisible(title: string): Promise<void> {
        await expect(this.subtaskRowByTitle(title)).toBeVisible();
    }

    public async expectSubtaskCompletion(title: string, completed: boolean): Promise<void> {
        const state = this.subtaskStateByTitle(title);
        if (completed) {
            await expect(state).toHaveClass(/(^|\s)active(\s|$)/);
        } else {
            await expect(state).not.toHaveClass(/(^|\s)active(\s|$)/);
        }
    }

    public async expectCompletionProgress(percent: number): Promise<void> {
        await expect(this.wrapper.getByTestId("subtasks-progress-value")).toHaveText(`${percent}%`);
        await expect(this.wrapper.getByTestId("subtasks-progress-bar")).toHaveAttribute(
            "aria-valuenow",
            String(percent)
        );
    }

    public subtaskRowByTitle(title: string): Locator {
        return this.wrapper
            .getByTestId("subtask-item")
            .filter({ has: this.page.getByTestId("subtask-title").filter({ hasText: title }) });
    }

    public subtaskStateByTitle(title: string): Locator {
        return this.subtaskRowByTitle(title).getByTestId("subtask-state");
    }

    public async getSubtask(subtask: string) {
        return await this.wrapper.getByTestId("subtask-item").getByText(subtask);
    }

    public async setNextWeekDates(title: string): Promise<string> {
        const subtask = this.subtaskRowByTitle(title);
        await subtask.hover({ force: true });
        const dateButton = subtask.getByTestId("subtask-dates-picker-button");
        await dateButton.click({ force: true });
        await this.dateRangePicker.wrapper.waitFor({ state: "visible" });
        await this.dateRangePicker.wrapper.getByTestId("date-range-picker-range-next-week").click();
        const selectedRange = (
            await this.dateRangePicker.wrapper.getByTestId("formatted-date-range").innerText()
        ).trim();
        const subtaskId = await this.getSubtaskIdFromRow(subtask);
        const updateResponse = this.page.waitForResponse(
            response =>
                response.request().method() === "PATCH" && response.url().includes(`/api/tasks/${subtaskId}`)
        );
        await this.dateRangePicker.applyButton.click();
        const response = await updateResponse;
        expect(response.ok()).toBeTruthy();
        return selectedRange;
    }

    public async getDateRangeText(title: string): Promise<string> {
        const subtask = this.subtaskRowByTitle(title);
        await subtask.hover({ force: true });
        const dateButton = subtask.getByTestId("subtask-dates-picker-button");
        await dateButton.click({ force: true });
        await this.dateRangePicker.wrapper.waitFor({ state: "visible" });
        const text = (
            await this.dateRangePicker.wrapper.getByTestId("formatted-date-range").innerText()
        ).trim();
        await this.dateRangePicker.cancelButton.click();
        return text;
    }

    public async assignPerson(title: string, personId: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        await row.getByTestId("subtask-assignees").click();
        const personItem = this.page.getByTestId(`person-item-${personId}`);
        await personItem.waitFor({ state: "visible" });
        await personItem.click();
    }

    public async toggleCurrentUserAssignment(title: string): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        await row.hover();
        const assignees = row.getByTestId("subtask-assignees");
        await expect(assignees).toBeVisible();
        await assignees.click();
        await this.page.getByTestId("person-item-current-user").first().click();
        await this.page.keyboard.press("Escape");
        await expect(this.page.getByTestId("person-item-current-user").first()).toBeHidden();
    }

    public async expectCurrentUserAssignment(title: string, assigned: boolean): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        await row.hover();
        const assignees = row.getByTestId("subtask-assignees");
        await expect(assignees).toBeVisible();
        await assignees.click();
        await expect(this.page.getByTestId("person-item-current-user").first()).toHaveAttribute(
            "data-selected",
            String(assigned)
        );
        // The popover moves focus to its search input only after its open animation finishes.
        // Waiting for that focus keeps the Escape below on the input handler (which stops
        // propagation), instead of racing it against the drawer's container keydown handler.
        await expect(this.page.getByTestId("assignees-search")).toBeFocused();
        await this.page.keyboard.press("Escape");
        await expect(this.page.getByTestId("person-item-current-user").first()).toBeHidden();
    }

    public async expectPersonAssigned(title: string, personId: string, assigned: boolean): Promise<void> {
        const row = this.subtaskRowByTitle(title);
        await expect(row.getByTestId(`person-item-${personId}`)).toHaveAttribute(
            "data-selected",
            String(assigned)
        );
    }

    private async getSubtaskIdFromRow(row: Locator): Promise<string> {
        const id = await row.getAttribute("data-id");
        if (!id) throw new Error("Subtask row did not expose its entity ID");
        return id;
    }

    private async openSubtaskMenu(row: Locator, subtaskId: string): Promise<Locator> {
        const menuButton = row.getByTestId("subtask-menu-button");
        const menu = this.page.getByTestId(`subtask-menu-${subtaskId}`);
        // The menu button is hover-revealed by design: .subtask-wrapper:hover .hiddable
        // toggles its visibility in _subtask.scss. A re-render after the detach reload can
        // reset the drawer scroll between the hover and the click, which drops :hover and
        // hides the button again. Re-establish the hover and retry the click until the menu
        // opens so the click always lands on the designed hover interaction.
        await expect
            .poll(
                async () => {
                    if (await menu.isVisible()) {
                        return true;
                    }
                    await row.hover().catch(() => undefined);
                    if (!(await menuButton.isVisible())) {
                        return false;
                    }
                    await menuButton.click({ timeout: 1000 }).catch(() => undefined);
                    return await menu
                        .waitFor({ state: "visible", timeout: 1000 })
                        .then(() => true)
                        .catch(() => false);
                },
                { timeout: 10000, message: "subtask menu to open" }
            )
            .toBe(true);
        return menu;
    }
}
