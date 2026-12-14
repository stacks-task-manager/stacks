// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HomeButton } from "app/widgets/sidebar/HomeButton/HomeButton";
import { RecentsStore } from "app/store/recents";
import { resetStores } from "testUtils/resetStores";

describe("HomeButton", () => {
    beforeEach(() => resetStores());

    it("renders the Home button", () => {
        render(
            <MemoryRouter>
                <HomeButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("home-button")).toBeInTheDocument();
    });

    it("records a recent item on click", () => {
        const { container } = render(
            <MemoryRouter initialEntries={["/"]}>
                <HomeButton />
            </MemoryRouter>
        );
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        const items = RecentsStore.get().items;
        expect(items.length).toBeGreaterThan(0);
        expect(items[0].url).toBe("/home");
    });
});
