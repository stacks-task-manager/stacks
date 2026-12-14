// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { DateLabel } from "app/components/common/DateLabel/DateLabel";

describe("DateLabel", () => {
    it("renders nothing when date missing", () => {
        const { container } = render(<DateLabel />);
        expect(container.textContent).toBe("");
    });

    it("formats short date", () => {
        render(<DateLabel date={new Date(2026, 0, 15)} />);
        expect(screen.getByText(/15 Jan/)).toBeInTheDocument();
    });

    it("includes year for dates outside current year", () => {
        render(<DateLabel date={new Date(2020, 0, 15)} />);
        expect(screen.getByText(/2020/)).toBeInTheDocument();
    });

    it("shows Tomorrow/Yesterday with proximity", () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        render(<DateLabel date={tomorrow} proximity />);
        expect(screen.getByText(/tomorrow/i)).toBeInTheDocument();
    });

    it("prefixes weekday when weekday set", () => {
        render(<DateLabel date={new Date(2026, 0, 15)} weekday />);
        expect(screen.getByText(/^[A-Z][a-z]{2} /)).toBeInTheDocument();
    });
});
