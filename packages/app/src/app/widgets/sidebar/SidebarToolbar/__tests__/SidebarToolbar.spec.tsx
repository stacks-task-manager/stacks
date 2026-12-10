// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { SidebarToolbar } from "app/widgets/sidebar/SidebarToolbar/SidebarToolbar";
import { resetStores } from "testUtils/resetStores";

describe("SidebarToolbar", () => {
    beforeEach(() => resetStores());

    it("renders search and edit buttons", () => {
        const { container } = render(<SidebarToolbar />);
        expect(container.querySelectorAll("button").length).toBe(2);
    });
});
