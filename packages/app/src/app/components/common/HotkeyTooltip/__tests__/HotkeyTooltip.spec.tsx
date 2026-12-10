// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { HotkeyTooltip } from "app/components/common/HotkeyTooltip/HotkeyTooltip";

describe("HotkeyTooltip", () => {
    it("renders children inside tooltip", () => {
        render(
            <HotkeyTooltip title="My title">
                <button>target</button>
            </HotkeyTooltip>
        );
        expect(screen.getByText("target")).toBeInTheDocument();
    });

    it("applies className via classnames", () => {
        render(
            <HotkeyTooltip title="t" className="my-class">
                <button>x</button>
            </HotkeyTooltip>
        );
        expect(screen.getByText("x")).toBeInTheDocument();
    });

    it("renders keys via HotkeyChip", () => {
        render(
            <HotkeyTooltip title="t" keys={["ctrl", "k"]}>
                <button>x</button>
            </HotkeyTooltip>
        );
        expect(screen.getByText("x")).toBeInTheDocument();
    });
});
