// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { Scroller } from "app/components/common/Scroller/Scroller";

describe("Scroller", () => {
    it("renders children", () => {
        render(
            <Scroller>
                <span>content</span>
            </Scroller>
        );
        expect(screen.getByText("content")).toBeInTheDocument();
    });

    it("applies scrollerTestId", () => {
        render(
            <Scroller scrollerTestId="sc">
                <span>x</span>
            </Scroller>
        );
        expect(screen.getByTestId("sc")).toBeInTheDocument();
    });

    it("applies thin and vertical classes", () => {
        const { container } = render(
            <Scroller thin vertical>
                <span>x</span>
            </Scroller>
        );
        expect(container.querySelector(".scroller")).toHaveClass("thin", "vertical");
    });

    it("does not apply vertical/horizontal when both or neither", () => {
        const { container: both } = render(
            <Scroller horizontal vertical>
                <span>x</span>
            </Scroller>
        );
        expect(both.querySelector(".scroller")).not.toHaveClass("vertical");
        expect(both.querySelector(".scroller")).not.toHaveClass("horizontal");
    });
});
