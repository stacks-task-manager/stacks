// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { getSingleDateShortcuts } from "app/components/common/DatePickers/utils";
import { FormattedDateTag } from "app/components/common/DatePickers/utils";
import React from "react";
import { render, screen } from "@testing-library/react";

describe("getSingleDateShortcuts", () => {
    it("returns 5 shortcuts in stable order", () => {
        const now = new Date(2026, 5, 10);
        const shortcuts = getSingleDateShortcuts(now);
        expect(shortcuts).toHaveLength(5);
        expect(shortcuts.map(s => s.title).slice(0, 3)).toEqual(["TODAY", "TOMORROW", "1 WEEK"]);
    });
});

describe("FormattedDateTag", () => {
    it("renders 'No date' when empty", () => {
        render(<FormattedDateTag date={null} />);
        expect(screen.getByText("No date")).toBeInTheDocument();
    });

    it("renders string date when provided", () => {
        render(<FormattedDateTag date="15 Jan" />);
        expect(screen.getByText("15 Jan")).toBeInTheDocument();
    });
});
