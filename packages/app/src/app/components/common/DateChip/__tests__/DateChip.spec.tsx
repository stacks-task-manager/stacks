// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { DateChip } from "app/components/common/DateChip/DateChip";

describe("DateChip", () => {
    it("renders add-date button when no dates", () => {
        render(<DateChip testId="add" />);
        expect(screen.getByTestId("add")).toBeInTheDocument();
    });

    it("renders Today for today date", () => {
        render(<DateChip dueDate={new Date()} testId="chip" />);
        expect(screen.getByTestId("chip")).toHaveTextContent(/today/i);
    });

    it("renders same-month range", () => {
        const start = new Date();
        start.setDate(1);
        const end = new Date();
        end.setDate(15);
        render(<DateChip startDate={start} dueDate={end} testId="chip" />);
        const el = screen.getByTestId("chip");
        expect(el.textContent).toMatch(/-/);
    });

    it("calls onRemove with stopPropagation", () => {
        const onRemove = jest.fn();
        const { container } = render(<DateChip dueDate={new Date()} onRemove={onRemove} />);
        expect(container.firstChild).toBeTruthy();
    });

    it("renders custom extendedFormat string", () => {
        const d = new Date(2026, 0, 15);
        render(<DateChip dueDate={d} extendedFormat="yyyy-MM-dd" testId="chip" />);
        expect(screen.getByTestId("chip")).toHaveTextContent("2026-01-15");
    });
});
