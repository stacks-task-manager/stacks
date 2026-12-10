// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { Toolbar } from "app/components/Toolbar/Toolbar";
import { ToolbarButton } from "app/components/Toolbar/ToolbarButton";
import ToolbarSearch from "app/components/Toolbar/ToolbarSearch";
import { ToolbarSeparator } from "app/components/Toolbar/ToolbarSeparator";
import { ToolbarSpacer } from "app/components/Toolbar/ToolbarSpacer";
import { ToolbarSpring } from "app/components/Toolbar/ToolbarSpring";
import { ToolbarTitle } from "app/components/Toolbar/ToolbarTitle";

describe("Toolbar", () => {
    it("renders children with default type", () => {
        render(
            <Toolbar>
                <span>child</span>
            </Toolbar>
        );
        const el = document.getElementById("toolbar");
        expect(el).toHaveClass("default");
        expect(el).not.toHaveClass("main");
        expect(screen.getByText("child")).toBeInTheDocument();
    });

    it("applies type and main classes", () => {
        render(
            <Toolbar type="clear" main>
                <span>x</span>
            </Toolbar>
        );
        expect(document.getElementById("toolbar")).toHaveClass("clear", "main");
    });
});

describe("ToolbarButton", () => {
    it("renders a button inside toolbar-item", () => {
        render(<ToolbarButton data-testid="btn">Go</ToolbarButton>);
        expect(screen.getByTestId("btn")).toBeInTheDocument();
    });
});

describe("ToolbarSearch", () => {
    it("renders a search input with placeholder", () => {
        render(<ToolbarSearch />);
        expect(screen.getByTestId("toolbar-search")).toBeInTheDocument();
    });
});

describe("Toolbar spacers", () => {
    it("render separator, spacer and spring with their classes", () => {
        const { container } = render(
            <div>
                <ToolbarSeparator />
                <ToolbarSpacer />
                <ToolbarSpring />
            </div>
        );
        expect(container.querySelector(".toolbar-separator")).toBeInTheDocument();
        expect(container.querySelector(".toolbar-spacer")).toBeInTheDocument();
        expect(container.querySelector(".toolbar-spring")).toBeInTheDocument();
    });
});

describe("ToolbarTitle", () => {
    it("renders title and optional subtitle", () => {
        render(<ToolbarTitle title="My Title" subtitle="sub" />);
        expect(screen.getByText("My Title")).toBeInTheDocument();
        expect(screen.getByText("sub")).toBeInTheDocument();
    });

    it("renders without subtitle", () => {
        const { container } = render(<ToolbarTitle title="T" />);
        expect(screen.getByText("T")).toBeInTheDocument();
        expect(container.querySelector(".subtitle")).toBeNull();
    });

    it("renders icon node inside title", () => {
        render(<ToolbarTitle title="T" icon={<span data-testid="icon">I</span>} />);
        expect(screen.getByTestId("icon")).toBeInTheDocument();
    });
});
