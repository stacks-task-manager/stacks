// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { SearchButton } from "app/widgets/search/SearchButton/SearchButton";

// Search is specced in its own suite; stub it to keep this spec about the toggle behavior.
jest.mock("app/widgets/search/Search/Search", () => ({
    Search: ({ onClose }: { onClose: () => void }) => (
        <div data-testid="search-stub">
            <button data-testid="search-close" onClick={onClose}>
                close
            </button>
        </div>
    ),
}));

describe("SearchButton", () => {
    it("renders the global search button", () => {
        render(<SearchButton />);
        expect(screen.getByTestId("global-search-button")).toBeInTheDocument();
        expect(screen.queryByTestId("search-stub")).not.toBeInTheDocument();
    });

    it("opens the search overlay on click and closes it via onClose", () => {
        render(<SearchButton />);
        fireEvent.click(screen.getByTestId("global-search-button"));
        expect(screen.getByTestId("search-stub")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("search-close"));
        expect(screen.queryByTestId("search-stub")).not.toBeInTheDocument();
    });
});
