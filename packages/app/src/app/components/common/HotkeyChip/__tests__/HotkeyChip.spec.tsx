// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { HotkeyChip } from "app/components/common/HotkeyChip/HotkeyChip";

describe("HotkeyChip", () => {
    it("renders keys", () => {
        render(<HotkeyChip keys={["a", "b"]} />);
        expect(screen.getByText("a")).toBeInTheDocument();
        expect(screen.getByText("b")).toBeInTheDocument();
    });

    it("renders separator between keys", () => {
        render(<HotkeyChip keys={["a", "b"]} separator="|" />);
        expect(screen.getByText("|")).toBeInTheDocument();
    });

    it("maps known keys to glyphs", () => {
        render(<HotkeyChip keys={["ctrl"]} />);
        expect(screen.getByText(/Ctrl|⌃/)).toBeInTheDocument();
    });
});
