// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BookmarksButton } from "app/widgets/sidebar/BookmarksButton/BookmarksButton";
import { RecentsStore } from "app/store/recents";
import { resetStores } from "testUtils/resetStores";

describe("BookmarksButton", () => {
    beforeEach(() => resetStores());

    it("renders the Bookmarks button", () => {
        render(
            <MemoryRouter>
                <BookmarksButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("bookmarks-button")).toBeInTheDocument();
    });

    it("records a recent item on click", () => {
        const { container } = render(
            <MemoryRouter initialEntries={["/"]}>
                <BookmarksButton />
            </MemoryRouter>
        );
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        const items = RecentsStore.get().items;
        expect(items.length).toBeGreaterThan(0);
        expect(items[0].url).toBe("/bookmarks");
    });
});
