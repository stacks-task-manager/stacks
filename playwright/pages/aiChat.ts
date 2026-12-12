import { expect, type Locator, type Page } from "@playwright/test";
import Base from "./base";
import type { AiChatWidget } from "@stacks/types";

export type ChoiceControl = "buttons" | "radio" | "checkbox";
export type SeedChoiceWidget = {
    id: string;
    question: string;
    control: ChoiceControl;
    options: Array<{ id: string; label: string }>;
    submitLabel?: string;
};
export type SeedChatMessage = {
    id: string;
    role: "user" | "assistant";
    content: string;
    widgets?: AiChatWidget[];
};

class AiChat extends Base {
    public assistantButton: Locator;
    public panel: Locator;
    public input: Locator;
    public sendButton: Locator;
    public closeButton: Locator;
    public clearButton: Locator;

    constructor(page: Page) {
        super(page);
        this.assistantButton = page.getByTestId("ai-chat-open");
        this.panel = page.getByTestId("ai-chat-panel");
        this.input = page.getByTestId("ai-chat-input");
        this.sendButton = page.getByTestId("ai-chat-send");
        this.closeButton = page.getByTestId("ai-chat-close");
        this.clearButton = page.getByTestId("ai-chat-clear");
    }

    async expectResult(label: string) {
        await expect(this.page.getByTestId("ai-chat-result")).toContainText(label);
    }
    async expectStatus(label: string) {
        await expect(this.page.getByTestId("ai-chat-status")).toContainText(label);
    }
    async openResult() {
        await this.page.getByTestId("ai-chat-result-link").first().click();
    }
    async expectPath(path: string) {
        await expect(this.page).toHaveURL(new RegExp(path));
    }

    choice(id: string): Locator {
        return this.page.getByTestId(`ai-chat-choice-${id}`);
    }

    option(id: string): Locator {
        return this.page.getByTestId(`ai-chat-choice-option-${id}`);
    }

    next(id: string): Locator {
        return this.page.getByTestId(`ai-chat-choice-next-${id}`);
    }

    /** AI chat only renders when the server reports it configured; call before asserting widgets. */
    async isAvailable(): Promise<boolean> {
        try {
            await this.assistantButton.waitFor({ state: "visible", timeout: 4000 });
            return true;
        } catch {
            return false;
        }
    }

    async open() {
        await this.assistantButton.click();
        await this.panel.waitFor({ state: "visible" });
    }

    /**
     * The tenant-scoped localStorage key the app uses for a storage key. Mirrors the helper in
     * `pages/myTasks.ts`: the storage tenant is the authenticated bootstrap `session.tenantId`,
     * which cannot be read from `document.cookie` because the hint cookies are httpOnly.
     */
    private async scopedStorageKey(key: string): Promise<string> {
        return await this.page.evaluate(async key => {
            const response = await fetch("/api/boot");
            if (!response.ok) throw new Error(`Boot data lookup failed with HTTP ${response.status}`);
            const { data } = await response.json();
            const tenantId = data?.session?.tenantId;
            if (!tenantId) throw new Error("Boot data did not include the storage tenant");
            return `${tenantId}/${key}`;
        }, key);
    }

    /**
     * Seed a persisted choice-widget conversation into localStorage (the same key the chat store
     * reads on boot), then reload so the widgets render without needing a live AI round-trip.
     */
    async seed(messages: SeedChatMessage[]) {
        const storageKey = await this.scopedStorageKey("ai-chat-messages");
        await this.page.evaluate(
            ({ storageKey, payload }) => {
                window.localStorage.setItem(storageKey, JSON.stringify(payload));
            },
            { storageKey, payload: { messages } }
        );
        await this.page.reload();
        await this.open();
    }

    async expectQuestion(id: string, question: string) {
        await expect(this.choice(id)).toContainText(question);
    }

    async expectOption(id: string, label: string) {
        await expect(this.option(id)).toContainText(label);
    }

    async select(id: string) {
        await this.option(id).click();
    }

    async expectNext(enabled: boolean, id: string) {
        const button = this.next(id);
        if (enabled) {
            await expect(button).toBeEnabled();
        } else {
            await expect(button).toBeDisabled();
        }
    }

    async submit(id: string) {
        await this.next(id).click();
    }

    async expectDisabled(id: string) {
        const root = this.option(id);
        const input = this.page.getByTestId(`ai-chat-choice-input-${id}`);
        if (await input.count()) {
            await expect(input).toBeDisabled();
        } else {
            await expect(root).toBeDisabled();
        }
    }
}

export default AiChat;
