// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CalendarButton } from "app/widgets/sidebar/CalendarButton/CalendarButton";
import { RecentsStore } from "app/store/recents";
import { resetStores } from "testUtils/resetStores";

describe("CalendarButton", () => {
    beforeEach(() => resetStores());

    it("renders the calendar button", () => {
        render(
            <MemoryRouter>
                <CalendarButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("calendar-button")).toBeInTheDocument();
    });

    it("records a recent item on click", () => {
        const { container } = render(
            <MemoryRouter initialEntries={["/"]}>
                <CalendarButton />
            </MemoryRouter>
        );
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        expect(RecentsStore.get().items[0]?.url).toBe("/calendar");
    });
});
