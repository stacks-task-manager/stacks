// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { NewTag } from "app/widgets/common/NewTag/NewTag";
import { resetStores } from "testUtils/resetStores";

describe("NewTag", () => {
    beforeEach(() => resetStores());

    it("renders the label", () => {
        render(<NewTag label="Add tag" onAdd={jest.fn()} />);
        expect(screen.getByText("Add tag")).toBeInTheDocument();
    });
});
