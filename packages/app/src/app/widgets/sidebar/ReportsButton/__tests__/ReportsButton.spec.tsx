// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ReportsButton } from "app/widgets/sidebar/ReportsButton/ReportsButton";
import { RecentsStore } from "app/store/recents";
import { resetStores } from "testUtils/resetStores";

describe("ReportsButton", () => {
    beforeEach(() => resetStores());

    it("renders the Reports button", () => {
        render(
            <MemoryRouter>
                <ReportsButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("reports-button")).toBeInTheDocument();
    });

    it("records a recent item on click", () => {
        const { container } = render(
            <MemoryRouter initialEntries={["/"]}>
                <ReportsButton />
            </MemoryRouter>
        );
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        const items = RecentsStore.get().items;
        expect(items.length).toBeGreaterThan(0);
        expect(items[0].url).toBe("/reports");
    });
});
