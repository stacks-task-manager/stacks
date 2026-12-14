// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Document } from "app/widgets/sidebar/Document/Document";
import { resetStores } from "testUtils/resetStores";
import type { TreeNode } from "@stacks/types";

const record: TreeNode = {
    id: "doc-1",
    title: "My Document",
    type: "file",
    permissions: { private: false, public: true, roles: [], users: [] } as any,
    children: [],
} as any;

describe("Document (real store)", () => {
    beforeEach(() => resetStores());

    it("renders record title and is not active by default", () => {
        render(
            <MemoryRouter>
                <Document record={record} depth={0} />
            </MemoryRouter>
        );
        const button = screen.getByTestId("sidebar-document-doc-1");
        expect(screen.getByText("My Document")).toBeInTheDocument();
        expect(button).not.toHaveClass("active");
    });

    it("is active when the current route is the record", () => {
        render(
            <MemoryRouter initialEntries={["/file/doc-1"]}>
                <Document record={record} depth={0} />
            </MemoryRouter>
        );
        expect(screen.getByTestId("sidebar-document-doc-1")).toHaveClass("active");
    });
});
