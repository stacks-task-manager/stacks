// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { DocumentTintMenuItem } from "app/widgets/common/DocumentTintMenuItem/DocumentTintMenuItem";
import { RecordsStore } from "app/store/records";
import { resetStores } from "testUtils/resetStores";

describe("DocumentTintMenuItem", () => {
    beforeEach(() => resetStores());

    it("renders nothing when the document is not in the store", () => {
        const { container } = render(<DocumentTintMenuItem documentId="missing" />);
        expect(container.textContent).toBe("");
    });

    it("renders the tint menu item when the document exists", () => {
        act(() => {
            RecordsStore.set({
                ...RecordsStore.get(),
                documents: [{ id: "d1", tint: "#ff0000", permissions: { isPublic: false } } as any],
            });
        });
        render(<DocumentTintMenuItem documentId="d1" />);
        expect(screen.getByTestId("project-toolbar-tint")).toBeInTheDocument();
    });
});
