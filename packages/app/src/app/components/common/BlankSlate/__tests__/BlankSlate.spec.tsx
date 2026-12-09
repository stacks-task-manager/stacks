// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { BlankSlate } from "app/components/common/BlankSlate/BlankSlate";

describe("BlankSlate", () => {
    it("renders title and description", () => {
        render(<BlankSlate icon="inbox" title="Nothing here" description="Add something" />);
        expect(screen.getByText("Nothing here")).toBeInTheDocument();
        // description is passed to NonIdealState; it may render in multiple spots
        expect(screen.getAllByText("Add something").length).toBeGreaterThan(0);
    });

    it("applies data-testid when provided", () => {
        render(<BlankSlate icon="inbox" testId="slate" />);
        expect(screen.getByTestId("slate")).toBeInTheDocument();
    });
});
