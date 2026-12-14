// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, fireEvent, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Folder } from "app/widgets/sidebar/Folder/Folder";
import { SidebarStore } from "app/store/sidebar";
import { resetStores } from "testUtils/resetStores";
import type { TreeNode } from "@stacks/types";

const folder: TreeNode = {
    id: "folder-1",
    title: "My Folder",
    type: "folder",
    permissions: { private: false, public: true, roles: [], users: [] } as any,
    children: [],
} as any;

describe("Folder (real store)", () => {
    beforeEach(() => resetStores());

    it("renders folder title", () => {
        render(
            <MemoryRouter>
                <Folder folder={folder} depth={0} isOpen={false} onClick={() => {}} />
            </MemoryRouter>
        );
        expect(screen.getByTestId("sidebar-folder-folder-1")).toBeInTheDocument();
        expect(screen.getByText("My Folder")).toBeInTheDocument();
    });

    it("marks the folder selected on click", () => {
        const onClick = jest.fn();
        render(
            <MemoryRouter>
                <Folder folder={folder} depth={0} isOpen={false} onClick={onClick} />
            </MemoryRouter>
        );
        fireEvent.click(screen.getByText("My Folder"));
        expect(screen.getByTestId("sidebar-folder-folder-1")).toHaveClass("selected");
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("passes isSelected when store has folder selected", () => {
        act(() => SidebarStore.set({ ...SidebarStore.get(), selectedRecord: "folder-1" }));
        render(
            <MemoryRouter>
                <Folder folder={folder} depth={0} isOpen={false} onClick={() => {}} />
            </MemoryRouter>
        );
        expect(screen.getByTestId("sidebar-folder-folder-1")).toHaveClass("selected");
    });
});
