// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { SidebarSkeleton } from "app/widgets/sidebar/SidebarSkeleton/SidebarSkeleton";
import { resetStores } from "testUtils/resetStores";

describe("SidebarSkeleton", () => {
    beforeEach(() => resetStores());

    it("renders 5 skeleton items", () => {
        const { container } = render(<SidebarSkeleton />);
        expect(container.querySelectorAll(".item").length).toBe(5);
    });
});
