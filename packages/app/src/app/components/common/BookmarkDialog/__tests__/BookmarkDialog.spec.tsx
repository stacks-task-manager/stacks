// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BookmarkDialog } from "app/components/common/BookmarkDialog/BookmarkDialog";
import { GlobalStore, toggleNewBookmark } from "app/store/global";
import { resetStores } from "testUtils/resetStores";

describe("BookmarkDialog (real store)", () => {
    beforeEach(() => resetStores());
    afterEach(() => {
        if (GlobalStore.get().isNewBookmarkVisible) act(() => toggleNewBookmark());
    });

    it("renders nothing when the new bookmark dialog is hidden", () => {
        const { container } = render(
            <MemoryRouter>
                <BookmarkDialog />
            </MemoryRouter>
        );
        expect(container.firstChild).toBeNull();
    });

    it("opens with title and url inputs when toggleNewBookmark makes it visible", async () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <BookmarkDialog />
            </MemoryRouter>
        );
        act(() => toggleNewBookmark());
        await screen.findByTestId("new-bookmark-name-input");
        expect(screen.getByTestId("new-bookmark-url-input")).toBeInTheDocument();
    });
});
