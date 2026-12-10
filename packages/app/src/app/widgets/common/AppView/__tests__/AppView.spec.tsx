// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { AppView, AppViewContent } from "app/widgets/common/AppView/AppView";

describe("AppView", () => {
    it("renders prepend, toolbar, children and append in order", () => {
        const { container } = render(
            <AppView
                toolbar={<div data-testid="toolbar">T</div>}
                prepend={<div data-testid="prepend">P</div>}
                append={<div data-testid="append">A</div>}
            >
                <div data-testid="content">C</div>
            </AppView>
        );
        expect(screen.getByTestId("prepend")).toBeInTheDocument();
        expect(screen.getByTestId("toolbar")).toBeInTheDocument();
        expect(screen.getByTestId("content")).toBeInTheDocument();
        expect(screen.getByTestId("append")).toBeInTheDocument();
        expect(container.querySelector(".app-view__wrapper")).toBeInTheDocument();
    });
});

describe("AppViewContent", () => {
    it("applies modifier classes", () => {
        const { container } = render(
            <AppViewContent padded relative>
                content
            </AppViewContent>
        );
        const el = container.querySelector(".app-view__content") as HTMLElement;
        expect(el).toHaveClass("padded");
        expect(el).toHaveClass("relative");
        expect(el).not.toHaveClass("transparent");
    });
});
