// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { IconsPopover } from "app/widgets/common/IconsPopover/IconsPopover";
import { resetStores } from "testUtils/resetStores";

describe("IconsPopover", () => {
    beforeEach(() => resetStores());

    it("renders the trigger child", () => {
        render(
            <IconsPopover onChange={jest.fn()}>
                <button>Pick icon</button>
            </IconsPopover>
        );
        expect(screen.getByText("Pick icon")).toBeInTheDocument();
    });
});
