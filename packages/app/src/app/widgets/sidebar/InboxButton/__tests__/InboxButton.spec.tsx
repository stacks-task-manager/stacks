// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { InboxButton } from "app/widgets/sidebar/InboxButton/InboxButton";
import { RecentsStore } from "app/store/recents";
import { resetStores } from "testUtils/resetStores";

describe("InboxButton", () => {
    beforeEach(() => resetStores());

    it("renders the inbox button", () => {
        render(
            <MemoryRouter>
                <InboxButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("inbox-button")).toBeInTheDocument();
    });

    it("records a recent item on click", () => {
        const { container } = render(
            <MemoryRouter initialEntries={["/"]}>
                <InboxButton />
            </MemoryRouter>
        );
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        expect(RecentsStore.get().items[0]?.url).toBe("/inbox");
    });
});
