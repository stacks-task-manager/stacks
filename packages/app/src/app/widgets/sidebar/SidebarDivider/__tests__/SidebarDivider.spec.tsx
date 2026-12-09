// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { SidebarDivider } from "app/widgets/sidebar/SidebarDivider/SidebarDivider";
import { resetStores } from "testUtils/resetStores";

describe("SidebarDivider", () => {
    beforeEach(() => resetStores());

    it("renders the title", () => {
        render(<SidebarDivider title="MY TITLE" />);
        expect(screen.getByText("MY TITLE")).toBeInTheDocument();
    });

    it("renders children", () => {
        render(
            <SidebarDivider title="T">
                <span>child-content</span>
            </SidebarDivider>
        );
        expect(screen.getByText("child-content")).toBeInTheDocument();
    });
});
