import { expect, Locator, Page } from "@playwright/test";
import Base from "./base";
import TaskContextMenu from "./components/TaskContextMenu";

class BoardView extends Base {
    public board: Locator;
    public blankSlate: Locator;
    public blankSlateAddButton: Locator;
    public addNewColumnButton: Locator;
    public columns: Locator;
    public columnContextMenu: Locator;
    public columnContextMenuItems: Locator;
    public taskStackLimitIndicator: Locator;
    public cards: Locator;

    constructor(page: Page) {
        super(page);

        this.board = page.getByTestId("board-view");
        this.blankSlate = this.board.getByTestId("board-no-columns-blank-slate");
        this.blankSlateAddButton = this.board.getByTestId("board-no-columns-blank-slate-add-button");
        this.addNewColumnButton = this.board.getByTestId("stack-add-new");
        this.columns = this.board.getByTestId("board-column");
        this.columnContextMenu = page.getByTestId("column-menu");
        this.columnContextMenuItems = this.columnContextMenu.getByRole("menuitem");
        this.taskStackLimitIndicator = this.board.getByTestId("task-stack-limit-indicator");
        this.cards = this.board.getByTestId("task-card");
    }

    public getColumnByIndex(columnIndex: number): Locator {
        return this.columns.nth(columnIndex);
    }

    public getColumnByName(columnName: string): Locator {
        return this.columns.filter({
            has: this.page.getByTestId("column-header-title").filter({ hasText: columnName }),
        });
    }

    public async addColumn(columnName: string): Promise<string> {
        await this.blankSlateAddButton.or(this.addNewColumnButton).click();
        await this.page.getByTestId("popup-new-generic-input").fill(columnName);
        await this.page.getByTestId("popup-new-generic-button").click();
        const column = this.getColumnByName(columnName);
        await expect(column.getByTestId("column-header-title")).toHaveText(columnName);
        const id = await column.getAttribute("data-id");
        if (!id) throw new Error(`New board column ${columnName} did not expose its entity ID`);
        return id;
    }

    public async gotoProject(projectId: string): Promise<void> {
        await this.page.goto(`/app/project/${projectId}`);
        await expect(this.board).toBeVisible();
    }

    public async renameColumn(oldColumnName: string, newColumnName: string): Promise<void> {
        const column = await this.getColumnByName(oldColumnName);
        await column.getByTestId("column-header-wrapper").dblclick();
        const input = this.board.getByTestId("column-header-title-input");
        await expect(input).toBeVisible();
        await input.fill(newColumnName);
        await input.press("Enter");
        await expect(input).toBeHidden();
    }

    public async deleteColumn(columnName: string): Promise<void> {
        const column = await this.getColumnByName(columnName);
        const stackId = await column.getAttribute("data-id");
        if (!stackId) throw new Error(`Board column ${columnName} did not expose its entity ID`);

        await column.getByTestId("column-header-wrapper").hover();
        const menuButton = column.getByTestId("column-header-menu-button");
        await expect(menuButton).toBeVisible();
        await menuButton.click();

        const deleteMenuItem = this.columnContextMenuItems.filter({ hasText: "Delete stack..." });
        await expect(deleteMenuItem).toBeVisible();

        const responsePromise = this.page.waitForResponse(
            response =>
                response.request().method() === "DELETE" && response.url().includes(`/api/stacks/${stackId}`)
        );

        await deleteMenuItem.click();
        const dialog = this.page.getByRole("alertdialog");
        await dialog.getByRole("button", { name: "Yes" }).click();
        await dialog.waitFor({ state: "hidden" });

        const response = await responsePromise;
        expect(response.ok(), `Deleting column ${columnName} returned ${response.status()}`).toBeTruthy();
    }

    public getCardByName(cardName: string): Locator {
        return this.cards.filter({
            has: this.page.getByTestId("task-card-title").filter({ hasText: cardName }),
        });
    }

    public async expectCardVisible(cardName: string): Promise<void> {
        await expect(this.getCardByName(cardName)).toBeVisible();
    }

    public async expectCardAbsent(cardName: string): Promise<void> {
        await expect(this.getCardByName(cardName)).toHaveCount(0);
    }

    public async getCardIdByName(cardName: string): Promise<string> {
        const card = this.getCardByName(cardName);
        await expect(card).toBeVisible();
        const id = await card.getAttribute("data-id");
        if (!id) throw new Error(`Task card ${cardName} did not expose its entity ID`);
        return id;
    }

    /** Finds the card element by its task id (the outer wrapper always renders,
     *  unlike the card content which lazy-renders per viewport intersection). */
    public getCardById(taskId: string): Locator {
        return this.board.locator(`[data-testid="task-card"][data-id="${taskId}"]`);
    }

    /** Opens the task-details drawer for the card of the given task id. */
    public async openCardById(taskId: string): Promise<void> {
        const card = this.getCardById(taskId);
        await expect(card).toBeVisible();
        const clickTarget = card.getByTestId("task-card-click-target");
        await clickTarget.scrollIntoViewIfNeeded();
        await clickTarget.click();
        await expect(this.page.getByTestId("task-details")).toBeVisible();
    }

    public async openCard(cardName: string): Promise<void> {
        const card = await this.getCardByName(cardName);
        const clickTarget = card.getByTestId("task-card-click-target");
        await expect(card).toBeVisible();
        await clickTarget.scrollIntoViewIfNeeded();
        await clickTarget.click();
        await expect(this.page.getByTestId("task-details")).toBeVisible();
    }

    public async deleteTaskCard(taskName: string): Promise<void> {
        const task = this.getCardByName(taskName);

        // hover card to show context menu
        await task.getByTestId("task-card-inner-wrapper").hover();
        await task.getByTestId("task-context-button").waitFor({ state: "visible" });
        // hover context menu to show quick actions
        await task.getByTestId("task-context-button").hover();
        // when quick actions are visible, delete button should be visible
        await task.getByTestId("task-context-button-delete").waitFor({ state: "visible" });
        await task.getByTestId("task-context-button-delete").click();
        // confirm delete
        await this.page.getByRole("alertdialog").getByRole("button", { name: "Yes" }).click();
        await expect(this.page.getByRole("alertdialog")).toBeHidden();
    }

    /**
     * Opens the card's dots context menu for the given task. Returns the menu
     * surface; callers must act on it (or close it) before the next step.
     */
    public async openTaskContextMenu(taskTitle: string): Promise<TaskContextMenu> {
        const card = this.getCardByName(taskTitle);
        await expect(card).toBeVisible();
        const menu = new TaskContextMenu(this.page, card);
        await menu.open();
        return menu;
    }

    /**
     * Keyboard-selects the first `count` tasks of the first column, mirroring the
     * navigation sequence in {@link BoardView.expectKeyboardShortcuts} (ArrowRight
     * enters the column and anchors the first task; ArrowDown walks down;
     * Shift+ArrowUp range-selects back to the anchor). This is the app's own
     * multi-selection path — not a click-based selection.
     */
    public async selectFirstTasks(count: number): Promise<void> {
        if (count < 1) throw new Error("selectFirstTasks requires at least one task");
        await this.page.getByTestId("toggle-sidebar-button").focus();
        await this.page.keyboard.press("ArrowRight");
        await expect(this.getColumnByIndex(0).getByTestId("selected-board-column")).toBeVisible();
        for (let i = 1; i < count; i++) {
            await this.page.keyboard.press("ArrowDown");
        }
        if (count > 1) {
            await this.page.keyboard.press("Shift+ArrowUp");
        }
        const cards = this.getColumnByIndex(0).getByTestId("task-card-click-target");
        for (let i = 0; i < count; i++) {
            await expect(cards.nth(i)).toHaveAttribute("data-selected", "true");
        }
    }

    /**
     * The quick-add popup closes with an exit transition; wait until it unmounts so
     * subsequent interactions (notably raw-mouse drags, which bypass actionability
     * checks) do not hit the still-mounted overlay.
     */
    private async waitForQuickAddPopupClosed(): Promise<void> {
        await this.page.getByTestId("new-task-title-input").waitFor({ state: "hidden" });
    }

    public async addTaskToColumn(columnName: string, taskTitle: string): Promise<void> {
        const column = await this.getColumnByName(columnName);
        await column.getByTestId("column-add-task-button").click();
        await this.page.getByTestId("new-task-title-input").fill(taskTitle);
        const responsePromise = this.page.waitForResponse(
            response => response.request().method() === "POST" && response.url().includes("/api/tasks")
        );
        await this.page.keyboard.press("Enter");
        const response = await responsePromise;
        expect(
            response.ok(),
            `Task create returned ${response.status()}: ${await response.text()}`
        ).toBeTruthy();
        await this.waitForQuickAddPopupClosed();
    }

    public async addTaskToStack(stackId: string, taskTitle: string): Promise<void> {
        const column = this.page.locator(`[data-testid="board-column"][data-id="${stackId}"]`);
        await column.getByTestId("column-add-task-button").click();
        await this.page.getByTestId("new-task-title-input").fill(taskTitle);
        const responsePromise = this.page.waitForResponse(
            response => response.request().method() === "POST" && response.url().includes("/api/tasks")
        );
        await this.page.keyboard.press("Enter");
        const response = await responsePromise;
        expect(
            response.ok(),
            `Task create returned ${response.status()}: ${await response.text()}`
        ).toBeTruthy();
        await this.waitForQuickAddPopupClosed();
    }

    public async deleteTasksFromColumn(
        columnName: string,
        stackId: string,
        taskIds: string[]
    ): Promise<void> {
        const column = this.getColumnByName(columnName);
        await column.getByTestId("column-header-wrapper").hover();
        await column.getByTestId("column-header-menu-button").click();
        await this.columnContextMenuItems.getByText("Delete stack...").click();

        const dialog = this.page.getByRole("alertdialog");
        await dialog.getByTestId("confirm-dialog-checkbox").click();
        await expect(dialog.getByTestId("confirm-dialog-checkbox-input")).toBeChecked();

        const deleteResponse = this.page.waitForResponse(
            response =>
                response.request().method() === "DELETE" &&
                response.url().includes(`/api/stacks/${stackId}`) &&
                response.url().includes("tasks=true")
        );
        await dialog.getByRole("button", { name: "Yes" }).click();
        const response = await deleteResponse;
        expect(
            response.ok(),
            `Deleting stack tasks failed: ${response.status()} ${await response.text()}`
        ).toBeTruthy();

        const persistedResponse = await this.page.request.get(`/api/tasks?stack=${stackId}`);
        expect(persistedResponse.ok()).toBeTruthy();
        const responseBody = await persistedResponse.json();
        const persistedTasks = responseBody.data ?? responseBody;
        const persistedIds = persistedTasks.map((task: { id: string }) => task.id);
        for (const id of taskIds) expect(persistedIds).not.toContain(id);

        await expect(column).toBeVisible();
        await expect(column.getByTestId("task-card")).toHaveCount(0);
        await this.page.reload();
        await expect(this.getColumnByName(columnName)).toBeVisible();
        await expect(this.getColumnByName(columnName).getByTestId("task-card")).toHaveCount(0);
    }

    public async addTaskToColumnByIndex(columnIndex: number, taskTitle: string): Promise<void> {
        const column = this.getColumnByIndex(columnIndex);
        const tasks = column.getByTestId("task-card-click-target");
        const previousCount = await tasks.count();
        await column.getByTestId("column-add-task-button").click();
        await this.page.getByTestId("new-task-title-input").fill(taskTitle);
        await this.page.keyboard.press("Enter");
        await expect(tasks).toHaveCount(previousCount + 1);
        await this.waitForQuickAddPopupClosed();
    }

    public async expectKeyboardShortcuts() {
        const firstColumn = this.getColumnByIndex(0);
        const secondColumn = this.getColumnByIndex(1);
        const firstColumnTasks = firstColumn.getByTestId("task-card-click-target");
        const firstTask = firstColumnTasks.nth(0);
        const secondTask = firstColumnTasks.nth(1);

        await this.page.getByTestId("toggle-sidebar-button").focus();
        await this.page.keyboard.press("ArrowRight");
        await expect(firstColumn.getByTestId("selected-board-column")).toBeVisible();
        await expect(firstTask).toHaveAttribute("data-selected", "true");

        await this.page.keyboard.press("ArrowRight");
        await expect(secondColumn.getByTestId("selected-board-column")).toBeVisible();
        await this.page.keyboard.press("ArrowLeft");
        await expect(firstColumn.getByTestId("selected-board-column")).toBeVisible();

        await this.page.keyboard.press("ArrowDown");
        await expect(secondTask).toHaveAttribute("data-selected", "true");
        await this.page.keyboard.press("Shift+ArrowUp");
        await expect(firstTask).toHaveAttribute("data-selected", "true");
        await expect(secondTask).toHaveAttribute("data-selected", "true");
        await this.page.keyboard.press("Escape");
        await expect(firstColumn.getByTestId("selected-board-column")).toBeHidden();
        await expect(firstTask).toHaveAttribute("data-selected", "false");

        await this.page.keyboard.press("ArrowRight");
        const toggleResponse = this.page.waitForResponse(
            response => response.url().includes("/api/tasks/") && response.request().method() === "PATCH"
        );
        await this.page.keyboard.press("Space");
        await toggleResponse;

        await this.page.keyboard.press("Enter");
        await expect(this.page.getByTestId("task-details")).toBeVisible();
        await this.page.keyboard.press("Escape");
        await expect(this.page.getByTestId("task-details")).toBeHidden();

        await this.page.keyboard.press("ArrowRight");
        await this.page.keyboard.press("Meta+N");
        await expect(this.page.getByTestId("new-task-title-input")).toBeVisible();
        await this.page.getByTestId("new-task-dialog-cancel-button").click();

        await this.page.keyboard.press("Meta+Shift+N");
        await expect(this.page.getByTestId("popup-new-generic-input")).toBeVisible();
        await this.page.getByTestId("popup-new-generic-input").press("Escape");
        await expect(this.page.getByTestId("popup-new-generic-input")).toBeHidden();

        await this.page.keyboard.press("Escape");
        await this.page.getByTestId("toggle-sidebar-button").focus();
        await this.page.keyboard.press("ArrowRight");
        await expect(firstColumn.getByTestId("selected-board-column")).toBeVisible();
        await this.page.keyboard.press("Shift+ArrowLeft");
        await expect(firstColumn).toHaveClass(/collapsed/);
        await this.page.keyboard.press("Shift+ArrowRight");
        await expect(firstColumn).not.toHaveClass(/collapsed/);

        await this.page.getByTestId("toggle-sidebar-button").focus();
        await this.page.keyboard.press("Control+F");
        await expect(this.page.getByTestId("project-filters-sidebar")).toBeVisible();
    }

    public async moveColumn(columnName: string, amount: number): Promise<void> {
        const column = await this.getColumnByName(columnName);

        const header = column.getByTestId("column-header-wrapper");
        const box = await header.boundingBox();
        if (box) {
            const x = box.x + box.width / 2;
            const y = box.y + box.height / 2;

            await this.page.mouse.move(x, y);
            await this.page.mouse.down();
            await this.page.mouse.move(x + amount, y, { steps: 10 });
            await this.page.mouse.up();
        }
    }

    public async moveColumnToPosition(columnName: string, targetIndex: number): Promise<void> {
        const sourceColumn = this.getColumnByName(columnName);
        const targetColumn = this.columns.nth(targetIndex);
        const sourceHeader = sourceColumn.getByTestId("column-header-wrapper");
        const targetHeader = targetColumn.getByTestId("column-header-wrapper");

        await sourceHeader.scrollIntoViewIfNeeded();
        await targetHeader.scrollIntoViewIfNeeded();

        const sourceBox = await sourceHeader.boundingBox();
        const targetBox = await targetHeader.boundingBox();

        if (!sourceBox || !targetBox) {
            throw new Error(`Unable to drag column "${columnName}" because a header has no bounding box`);
        }

        const startX = sourceBox.x + sourceBox.width / 2;
        const startY = sourceBox.y + sourceBox.height / 2;
        const targetCenterX = targetBox.x + targetBox.width / 2;
        const targetCenterY = targetBox.y + targetBox.height / 2;
        const movingRight = targetCenterX > startX;
        const endX = movingRight ? targetBox.x + targetBox.width * 0.8 : targetBox.x + targetBox.width * 0.2;

        const responsePromise = this.page.waitForResponse(
            response => response.url().includes("/api/stacks/move") && response.request().method() === "POST"
        );

        await this.page.mouse.move(startX, startY);
        await this.page.mouse.down();
        await this.page.mouse.move(startX, startY + 10, { steps: 5 });
        await this.page.mouse.move(endX, targetCenterY, { steps: 30 });
        await this.page.mouse.up();

        await responsePromise;
        await expect
            .poll(async () => {
                const titles = await this.columns.getByTestId("column-header-title").allTextContents();
                return titles.indexOf(columnName);
            })
            .toBe(targetIndex);
    }

    /** Returns the card with the given title inside the named column. */
    public getCardInColumn(columnName: string, cardName: string): Locator {
        return this.getColumnByName(columnName)
            .getByTestId("task-card")
            .filter({ has: this.page.getByTestId("task-card-title").filter({ hasText: cardName }) });
    }

    /** Returns the task counter shown in the column header (completed + incomplete). */
    public getTaskCounter(columnName: string): Locator {
        return this.getColumnByName(columnName).getByTestId("columns-task-counter");
    }

    /**
     * Returns the rendered card titles of the column, in display order. Card content
     * renders lazily per viewport intersection, so the first card is awaited before
     * reading; keep the column short enough that every card stays on screen.
     */
    public async getTaskTitlesInColumn(columnName: string): Promise<string[]> {
        const column = this.getColumnByName(columnName);
        await expect(column.getByTestId("task-card-title").first()).toBeVisible({ timeout: 10000 });
        return column.getByTestId("task-card-title").allInnerTexts();
    }

    /**
     * Opens the column header menu and picks an "Order tasks" entry (for example
     * "priority-asc" or "title-desc"), then waits for the persisted stack update.
     * The submenu opens in a portaled flyout, so its items are addressed page-scoped.
     */
    public async orderColumnTasks(columnName: string, order: string): Promise<void> {
        const column = this.getColumnByName(columnName);
        await column.getByTestId("column-header-wrapper").hover();
        await column.getByTestId("column-header-menu-button").click();
        await expect(this.columnContextMenu).toBeVisible();

        await this.page.getByTestId("column-order-tasks").hover();
        const orderItem = this.page.getByTestId(`column-order-${order}`);
        await expect(orderItem).toBeVisible();

        const responsePromise = this.page.waitForResponse(
            response => response.request().method() === "PATCH" && response.url().includes("/api/stacks/")
        );
        await orderItem.click();
        const response = await responsePromise;
        expect(response.ok(), `Ordering column ${columnName} returned ${response.status()}`).toBeTruthy();

        // Selecting a leaf item dismisses the menu; press Escape defensively if it lingers.
        if (await this.columnContextMenu.isVisible()) {
            await this.page.keyboard.press("Escape");
            await expect(this.columnContextMenu).toBeHidden();
        }
    }

    /**
     * Drags a card within its column so that it lands directly before (or after) the
     * card with the given title. The drop point is derived from the target card's
     * midpoint, so the target must keep a stable position while the drag is active.
     */
    public async dragTaskWithinColumn(
        taskName: string,
        columnName: string,
        targetTaskName: string,
        position: "before" | "after"
    ): Promise<void> {
        const task = this.getCardInColumn(columnName, taskName);
        const target = this.getCardInColumn(columnName, targetTaskName);
        await expect(task).toBeVisible();
        await expect(target).toBeVisible();
        await task.scrollIntoViewIfNeeded();
        await target.scrollIntoViewIfNeeded();

        const taskBox = await task.boundingBox();
        const targetBox = await target.boundingBox();
        const wrapper = this.getColumnByName(columnName).getByTestId("column-tasks-wrapper");
        const wrapperBox = await wrapper.boundingBox();
        if (!taskBox || !targetBox || !wrapperBox) {
            throw new Error(`Cannot drag "${taskName}" in "${columnName}": card or column is not visible`);
        }

        // Grab the draggable wrapper at the card's top-left corner, away from inner
        // elements that might capture events or are not drag handles.
        const startX = taskBox.x + 5;
        const startY = taskBox.y + 5;
        const endX = wrapperBox.x + wrapperBox.width / 2;
        const fraction = position === "before" ? 0.25 : 0.75;
        const endY = targetBox.y + targetBox.height * fraction;

        const responsePromise = this.page.waitForResponse(
            response => response.request().method() === "POST" && response.url().includes("/api/tasks/move")
        );
        await this.page.mouse.move(startX, startY);
        await this.page.mouse.down();
        // Exceed the drag activation distance before travelling to the target.
        await this.page.mouse.move(startX, startY + 10, { steps: 5 });
        await this.page.mouse.move(endX, endY, { steps: 30 });
        await this.page.mouse.up();

        const response = await responsePromise;
        expect(response.ok(), `Moving task "${taskName}" returned ${response.status()}`).toBeTruthy();
        await this.waitForDroppedCardToSettle(taskName, columnName);
    }

    /**
     * After a drag-and-drop commit the dropped card's lazy-load wrapper can briefly
     * render a skeleton (a stale intersection-observer callback fires while the
     * drag source is hidden) before the card content re-renders. Wait until the
     * dragged card's title is rendered again so callers observe a settled board.
     */
    private async waitForDroppedCardToSettle(taskName: string, columnName: string): Promise<void> {
        const card = this.getColumnByName(columnName).getByTestId("task-card").filter({ hasText: taskName });
        await expect
            .poll(() => card.getByTestId("task-card-title").count(), {
                message: `Card "${taskName}" should finish rendering in "${columnName}" after a drag`,
            })
            .toBeGreaterThan(0);
    }

    public async moveTaskInColumn(taskName: string, columnName: string, amount: number): Promise<void> {
        const task = this.board.getByTestId("task-card").filter({ hasText: taskName }).first();
        const column = await this.getColumnByName(columnName);

        const taskBox = await task.boundingBox();
        const columnBox = await column.boundingBox();
        if (taskBox && columnBox) {
            const x = columnBox.x + columnBox.width / 2;
            const y = columnBox.y + columnBox.height / 2;

            await this.page.mouse.move(taskBox.x + taskBox.width / 2, taskBox.y + taskBox.height / 2);
            await this.page.mouse.down();
            await this.page.mouse.move(x, y + amount, { steps: 10 });
            await this.page.mouse.up();
        }
    }

    public async moveTaskToColumn(taskName: string, columnName: string): Promise<void> {
        const task = this.board.getByTestId("task-card").filter({ hasText: taskName }).first();
        const targetColumn = this.getColumnByName(columnName).getByTestId("column-tasks-wrapper");

        await expect(task).toBeVisible();
        await task.scrollIntoViewIfNeeded();
        await targetColumn.scrollIntoViewIfNeeded();

        const taskBox = await task.boundingBox();
        const targetBox = await targetColumn.boundingBox();
        if (!taskBox || !targetBox) {
            throw new Error(
                `Cannot move task "${taskName}" to column "${columnName}": card or column is not visible`
            );
        }

        // Target the top-left of the task card to ensure we grab the draggable wrapper
        // and avoid inner elements that might capture events or not be draggable handles.
        const startX = taskBox.x + 5;
        const startY = taskBox.y + 5;

        // Target the top of the column (safe zone for empty columns), capped so short
        // columns still receive the drop inside their bounds.
        const endX = targetBox.x + targetBox.width / 2;
        const endY = targetBox.y + Math.min(30, targetBox.height / 2);

        const responsePromise = this.page.waitForResponse(
            response => response.request().method() === "POST" && response.url().includes("/api/tasks/move")
        );
        await this.page.mouse.move(startX, startY);
        await this.page.mouse.down();
        // Exceed the drag activation distance before travelling to the target.
        await this.page.mouse.move(startX, startY + 10, { steps: 5 });
        await this.page.mouse.move(endX, endY, { steps: 30 });
        await this.page.mouse.up();

        const response = await responsePromise;
        expect(response.ok(), `Moving task "${taskName}" returned ${response.status()}`).toBeTruthy();
        await this.waitForDroppedCardToSettle(taskName, columnName);
    }
}

export default BoardView;
