// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { SidebarButtonSkeleton } from "app/widgets/sidebar/SidebarButtonSkeleton/SidebarButtonSkeleton";
import { resetStores } from "testUtils/resetStores";

describe("SidebarButtonSkeleton", () => {
    beforeEach(() => resetStores());

    it("renders skeleton wrapper", () => {
        const { container } = render(<SidebarButtonSkeleton />);
        expect(container.querySelector(".sidebar-button-wrapper")).toBeInTheDocument();
    });
});
