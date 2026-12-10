// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PeopleButton } from "app/widgets/sidebar/PeopleButton/PeopleButton";
import { RecentsStore } from "app/store/recents";
import { resetStores } from "testUtils/resetStores";

describe("PeopleButton", () => {
    beforeEach(() => resetStores());

    it("renders the people button", () => {
        render(
            <MemoryRouter>
                <PeopleButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("people-button")).toBeInTheDocument();
    });

    it("records a recent item on click", () => {
        const { container } = render(
            <MemoryRouter initialEntries={["/"]}>
                <PeopleButton />
            </MemoryRouter>
        );
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        expect(RecentsStore.get().items[0]?.url).toBe("/people");
    });
});
