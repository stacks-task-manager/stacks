// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { HotkeysDialog } from "app/components/common/help/HotkeysDialog/HotkeysDialog";

describe("HotkeysDialog", () => {
    it("renders hotkeys dialog content", () => {
        render(<HotkeysDialog onClose={() => {}} />);
        expect(screen.getByText("Hotkeys")).toBeInTheDocument();
    });

    it("renders at least one hotkey section", () => {
        render(<HotkeysDialog onClose={() => {}} />);
        expect(document.querySelectorAll("h4").length).toBeGreaterThan(0);
    });
});
