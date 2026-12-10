// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { CircularProgress } from "app/widgets/common/CircularProgress/CircularProgress";

describe("CircularProgress", () => {
    it("renders the progress percentage and two circles", () => {
        const { container } = render(<CircularProgress progress={50} />);
        expect(screen.getByText("50%")).toBeInTheDocument();
        expect(container.querySelectorAll("circle")).toHaveLength(2);
    });

    it("defaults to 75 percent", () => {
        render(<CircularProgress />);
        expect(screen.getByText("75%")).toBeInTheDocument();
    });
});
