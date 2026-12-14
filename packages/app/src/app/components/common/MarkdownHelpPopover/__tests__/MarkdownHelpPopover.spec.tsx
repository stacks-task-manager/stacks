// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { MarkdownHelpPopover } from "app/components/common/MarkdownHelpPopover/MarkdownHelpPopover";

describe("MarkdownHelpPopover", () => {
    it("renders children", () => {
        render(
            <MarkdownHelpPopover>
                <button>target</button>
            </MarkdownHelpPopover>
        );
        expect(screen.getByText("target")).toBeInTheDocument();
    });
});
