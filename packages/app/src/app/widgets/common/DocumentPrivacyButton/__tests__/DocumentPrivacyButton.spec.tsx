// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { DocumentPrivacyButton } from "app/widgets/common/DocumentPrivacyButton/DocumentPrivacyButton";
import { RecordsStore } from "app/store/records";
import { resetStores } from "testUtils/resetStores";

describe("DocumentPrivacyButton", () => {
    beforeEach(() => resetStores());

    it("renders nothing for a public document", () => {
        act(() => {
            RecordsStore.set({
                ...RecordsStore.get(),
                documents: [{ id: "d1", permissions: { isPublic: true } } as any],
            });
        });
        const { container } = render(<DocumentPrivacyButton documentId="d1" onClick={jest.fn()} />);
        expect(container.textContent).toBe("");
    });

    it("renders the privacy button for a private document", () => {
        act(() => {
            RecordsStore.set({
                ...RecordsStore.get(),
                documents: [{ id: "d1", permissions: { isPublic: false } } as any],
            });
        });
        const onClick = jest.fn();
        render(<DocumentPrivacyButton documentId="d1" onClick={onClick} />);
        // ToolbarButton has no testId; it renders a tooltip-wrapped button in the toolbar classes
        const button = document.querySelector(".toolbar-button");
        expect(button).toBeInTheDocument();
    });
});
