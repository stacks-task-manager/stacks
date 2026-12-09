// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ToolbarBookmarks } from "app/widgets/toolbars/ToolbarBookmarks/ToolbarBookmarks";
import { toggleNewBookmark } from "app/store/global";
import { useMousetrap } from "app/hooks";
import { resetStores } from "testUtils/resetStores";

jest.mock("app/hooks", () => ({
    ...jest.requireActual("app/hooks"),
    useMousetrap: jest.fn(),
}));

// The toolbar has no rendered reflection of isNewBookmarkVisible (the dialog lives in the
// bookmarks view), so the spec asserts the dispatched action instead of store internals.
jest.mock("app/store/global", () => ({
    ...jest.requireActual("app/store/global"),
    toggleNewBookmark: jest.fn(),
}));

describe("ToolbarBookmarks", () => {
    beforeEach(() => {
        resetStores();
        jest.clearAllMocks();
    });

    it("renders title and search input", () => {
        render(<ToolbarBookmarks />);
        expect(screen.getByText("BOOKMARKS")).toBeInTheDocument();
        expect(screen.getByTestId("bookmarks-search-input")).toBeInTheDocument();
    });

    it("binds ctrl+n / command+n to toggleNewBookmark", () => {
        render(<ToolbarBookmarks />);
        expect(useMousetrap).toHaveBeenCalledWith(["ctrl+n", "command+n"], toggleNewBookmark);
    });

    it("dispatches toggleNewBookmark when Add bookmark is clicked", () => {
        render(<ToolbarBookmarks />);
        const addButton = screen.getByText("ADD BOOKMARK").closest('[role="button"]') as HTMLElement;
        expect(addButton).toBeTruthy();
        fireEvent.click(addButton);
        expect(toggleNewBookmark).toHaveBeenCalledTimes(1);
    });
});
