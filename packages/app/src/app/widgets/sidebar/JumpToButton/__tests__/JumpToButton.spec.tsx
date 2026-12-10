// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { JumpToButton } from "app/widgets/sidebar/JumpToButton/JumpToButton";
import { resetStores } from "testUtils/resetStores";

describe("JumpToButton", () => {
    beforeEach(() => resetStores());

    it("renders the jump-to button", () => {
        render(
            <MemoryRouter>
                <JumpToButton />
            </MemoryRouter>
        );
        expect(screen.getByTestId("jumpto-button")).toBeInTheDocument();
    });
});
