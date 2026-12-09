// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { Footer } from "app/components/Footer/Footer";

describe("Footer", () => {
    it("renders children inside a footer container", () => {
        const { container } = render(
            <Footer>
                <span>bottom</span>
            </Footer>
        );
        expect(container.querySelector(".footer")).toBeInTheDocument();
        expect(screen.getByText("bottom")).toBeInTheDocument();
    });
});
