import { Download, expect, Locator, Page, Request } from "@playwright/test";
import Base from "./base";
import Sidebar from "./sidebar";

/**
 * W5 — /file/:id view + FileMenu.
 *
 * Covers the quick-add upload flow (name + formatted size), reload persistence,
 * and the `...` menu (download / preview / delete). Download and preview open a
 * new tab (`/api/files/download/:id`, `/api/files/preview/:id`); we assert the
 * popup URL and close it rather than downloading the body.
 */
class File extends Base {
    private sidebar: Sidebar;
    private lastDocumentId: string | null = null;

    constructor(page: Page) {
        super(page);
        this.sidebar = new Sidebar(page);
    }

    public name(): Locator {
        return this.page.getByTestId("file-name");
    }

    public size(): Locator {
        return this.page.getByTestId("file-size");
    }

    public menuButton(): Locator {
        return this.page.getByTestId("file-menu-button");
    }

    public menu(): Locator {
        return this.page.getByTestId("file-menu");
    }

    public menuDownload(): Locator {
        return this.page.getByTestId("file-menu-download");
    }

    public menuPreview(): Locator {
        return this.page.getByTestId("file-menu-preview");
    }

    public menuDelete(): Locator {
        return this.page.getByTestId("file-menu-delete");
    }

    /** Drives the sidebar quick-add "File" flow and returns the created document id. */
    public async openFromQuickAdd(filePath: string): Promise<string> {
        const documentId = await this.sidebar.addFileDocument(filePath);
        this.lastDocumentId = documentId;
        return documentId;
    }

    /**
     * Waits for the file view to finish loading (upload complete + navigation).
     * The app navigates to /file/:id only after the upload finishes, so we wait for that
     * navigation first: without it, the assertions below can pass against a previously
     * rendered file view (same document name) while this test's upload is still in flight.
     * Asserts the file name instead of the `file-view` container: the container is a
     * zero-height wrapper (its card child is absolutely positioned), so Playwright can
     * never consider it visible; the name only exists in the loaded (non-skeleton) branch.
     */
    public async waitForLoaded() {
        if (this.lastDocumentId) {
            await this.page.waitForURL(`**/file/${this.lastDocumentId}`);
        }
        await expect(this.name()).toBeVisible({ timeout: 30000 });
    }

    /** Asserts the loaded file view shows the given original name and formatted size. */
    public async expectFile(name: string, size: string) {
        await expect(this.name()).toBeVisible();
        await expect(this.name()).toHaveText(name);
        await expect(this.size()).toHaveText(size);
    }

    /** Opens the `...` file menu. */
    public async openMenu() {
        await this.menuButton().click();
        await this.menu().waitFor({ state: "visible" });
    }

    /**
     * Clicks a menu item that opens in a new tab (`openInNewTab`) and returns the URL it
     * targets. Download and preview both open a tab; a forced download also emits a
     * `download` event. We capture the targeted URL, assert it, and cancel/close so
     * nothing is written to disk. This proves the menu wiring without scraping a
     * response body.
     *
     * Listeners are one-shot and disarable: `context.waitForEvent` promises cannot be
     * cancelled, so a waiter left pending by an earlier capture (e.g. the download
     * capture's "page" waiter) would steal — and close — a later capture's popup before
     * that capture can read its URL.
     *
     * The "new-tab" capture settles on the context `request` stream, not on the popup
     * itself: `waitForLoadState` on a `window.open(..., "noopener")` tab can hang
     * forever even after the document committed (trace-proven), while the request URL
     * is exactly what the menu targeted. Popups are closed fire-and-forget either way
     * so no tab leaks past the capture.
     */
    private async captureUrl(
        menuItem: Locator,
        pathFragment: string,
        mode: "download" | "new-tab"
    ): Promise<string> {
        const context = this.page.context();

        const eventPromise = new Promise<string | null>(resolve => {
            const onPage = (popup: Page) => {
                void popup.close().catch(() => undefined);
            };
            const onDownload = (download: Download) => {
                cleanup();
                void download.cancel().catch(() => undefined);
                resolve(download.url());
            };
            const onRequest = (request: Request) => {
                if (mode !== "new-tab" || !request.url().includes(pathFragment)) return;
                cleanup();
                resolve(request.url());
            };
            const cleanup = () => {
                clearTimeout(timer);
                context.off("page", onPage);
                context.off("download", onDownload);
                context.off("request", onRequest);
            };
            const timer = setTimeout(() => {
                cleanup();
                resolve(null);
            }, 15000);
            context.on("page", onPage);
            context.on("download", onDownload);
            context.on("request", onRequest);
        });

        await this.openMenu();
        await menuItem.click();

        const url = await eventPromise;
        if (!url) {
            throw new Error(
                "Neither a download event nor a new-tab request fired within 15s of the menu click"
            );
        }
        if (!url.includes(pathFragment)) {
            throw new Error(`Expected a URL containing "${pathFragment}", got "${url}"`);
        }
        return url;
    }

    /** Clicks "Download..." and returns the download URL (proves the wiring). */
    public async downloadUrl(): Promise<string> {
        return this.captureUrl(this.menuDownload(), "/api/files/download/", "download");
    }

    /** Clicks "Preview..." and returns the preview URL (proves the wiring). */
    public async previewUrl(): Promise<string> {
        return this.captureUrl(this.menuPreview(), "/api/files/preview/", "new-tab");
    }

    /** Clicks "Delete" in the file menu, surfacing the confirmation dialog. */
    public async requestDelete() {
        await this.openMenu();
        await this.menuDelete().click();
    }

    /** Confirms the pending delete dialog. */
    public async confirmDelete() {
        const dialog = this.page.getByRole("alertdialog");
        await dialog.waitFor({ state: "visible" });
        await dialog.getByTestId("confirm-dialog-confirm-button").click();
        await dialog.waitFor({ state: "hidden" });
    }

    /** Asserts the "requested file was not found" warning toast. */
    public async expectMissingFileToast() {
        await expect(this.page.getByText("The requested file was not found")).toBeVisible();
    }

    /** Asserts the sidebar tree no longer lists the given document. */
    public async expectSidebarDocumentGone(name: string) {
        await expect(this.sidebar.documentsTreeItems.filter({ hasText: name })).toHaveCount(0);
    }
}

export default File;
