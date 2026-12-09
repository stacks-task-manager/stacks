// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { DateComponent, DatePickerButton } from "app/components/common/DatePickers/DatePicker";

jest.mock("app/hooks", () => ({
    usePreferences: () => ({ dateLocale: undefined }),
}));

describe("DateComponent", () => {
    it("renders menu with shortcuts", () => {
        render(<DateComponent value={new Date()} onChange={() => {}} />);
        expect(screen.getByTestId("date-picker")).toBeInTheDocument();
        expect(screen.getByTestId("date-picker-menu")).toBeInTheDocument();
    });

    it("calls onChange with null on Clear", () => {
        const onChange = jest.fn();
        render(<DateComponent value={new Date()} onChange={onChange} />);
        fireEvent.click(screen.getByTestId("date-picker-clear"));
        expect(onChange).toHaveBeenCalledWith(null);
    });

    it("calls onChange with selected date on Apply", () => {
        const onChange = jest.fn();
        const date = new Date(2026, 0, 15);
        render(<DateComponent value={date} onChange={onChange} />);
        fireEvent.click(screen.getByTestId("date-picker-apply"));
        expect(onChange).toHaveBeenCalledWith(date);
    });
});

describe("DatePickerButton", () => {
    it("renders a date chip target", () => {
        render(<DatePickerButton value={new Date()} onChange={() => {}} />);
        expect(document.querySelector(".bp6-popover-target")).toBeTruthy();
    });
});
