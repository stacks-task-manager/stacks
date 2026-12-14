// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { TagEditPopover } from "app/widgets/common/TagEditPopover/TagEditPopover";
import { resetStores } from "testUtils/resetStores";

describe("TagEditPopover", () => {
    beforeEach(() => resetStores());

    it("renders the trigger child", () => {
        render(
            <TagEditPopover onChange={jest.fn()}>
                <button>Edit</button>
            </TagEditPopover>
        );
        expect(screen.getByText("Edit")).toBeInTheDocument();
    });
});
