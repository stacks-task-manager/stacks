// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * AI chat panel messages and streaming.
 */
import { createChatId } from "app/utils/aiChat";
import { produce } from "immer";
import {
    AiChatStore,
    AI_CHAT_MESSAGES_KEY,
    IAiChatStore,
    type AiChatMessage,
    type AiChatWidget,
} from "../aiChat";
import { setStorage } from "app/utils/storage";

function persistMessages() {
    const { messages, conversationId } = AiChatStore.get();
    setStorage(AI_CHAT_MESSAGES_KEY, { messages, conversationId });
}

/** Models often emit leading newlines after tool calls; strip so bubbles and history stay clean. */
function normalizeAssistantText(text: string): string {
    return text.replace(/^\s+/, "");
}

export const AiChatActions = {
    setServerEnabled(enabled: boolean) {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                s.serverEnabled = enabled;
                if (!enabled) {
                    s.panelOpen = false;
                }
            })
        );
    },

    /** Reload persisted messages after authenticated bootstrap selects the tenant namespace. */
    loadSaved() {
        AiChatStore.init();
    },

    togglePanel() {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                if (!s.serverEnabled) {
                    return;
                }
                s.panelOpen = !s.panelOpen;
            })
        );
    },

    openPanel() {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                if (!s.serverEnabled) {
                    return;
                }
                s.panelOpen = true;
            })
        );
    },

    closePanel() {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                s.panelOpen = false;
            })
        );
    },

    /** Returns clientRequestId to send over WebSocket (correlates deltas / done / error). */
    appendUserMessage(content: string, recordMessage = true): string {
        const messageId = createChatId("u");
        const clientRequestId = createChatId("req");
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                // Structured choice replies travel to the server without an extra chat bubble.
                if (recordMessage) s.messages.push({ id: messageId, role: "user", content });
                s.isAwaitingReply = true;
                s.activeClientRequestId = clientRequestId;
                s.streamingAssistantContent = "";
            })
        );
        persistMessages();
        return clientRequestId;
    },

    appendAssistantDelta(delta: string) {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                s.streamingAssistantContent += delta;
            })
        );
    },

    finalizeAssistantTurn(clientRequestId: string, text: string, widgets: AiChatWidget[]) {
        const id = createChatId("a");
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                if (s.activeClientRequestId !== clientRequestId) {
                    return;
                }
                const msg: AiChatMessage = {
                    id,
                    role: "assistant",
                    content: normalizeAssistantText(text),
                    widgets: widgets.length ? widgets : undefined,
                };
                s.messages.push(msg);
                s.isAwaitingReply = false;
                s.activeClientRequestId = null;
                s.streamingAssistantContent = "";
            })
        );
        persistMessages();
    },

    answerChoice(messageId: string, widgetId: string, selectedOptionIds: string[]) {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                const message = s.messages.find(m => m.id === messageId);
                const widget = message?.widgets?.find(
                    (candidate): candidate is Extract<AiChatWidget, { type: "choice" }> =>
                        candidate.type === "choice" && candidate.id === widgetId
                );
                if (!widget || widget.answered || selectedOptionIds.length === 0) {
                    return;
                }
                widget.answered = true;
                widget.selectedOptionIds = selectedOptionIds;
            })
        );
        persistMessages();
    },

    /**
     * Stop streaming / awaiting for this request without mutating `messages` (errors are shown via toast in the UI).
     */
    clearActiveChatRequestIfMatch(clientRequestId: string) {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                if (s.activeClientRequestId !== clientRequestId) {
                    return;
                }
                s.isAwaitingReply = false;
                s.activeClientRequestId = null;
                s.streamingAssistantContent = "";
            })
        );
    },

    clearConversation() {
        AiChatStore.set(
            produce((s: IAiChatStore) => {
                s.messages = [];
                s.conversationId = createChatId("conversation");
                s.isAwaitingReply = false;
                s.activeClientRequestId = null;
                s.streamingAssistantContent = "";
            })
        );
        setStorage(AI_CHAT_MESSAGES_KEY, { messages: [] });
    },
};
