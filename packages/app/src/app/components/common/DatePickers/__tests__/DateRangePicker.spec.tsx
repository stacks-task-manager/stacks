// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { DateRangeComponent } from "app/components/common/DatePickers/DateRangePicker";

jest.mock("app/hooks", () => ({
    usePreferences: () => ({ dateLocale: undefined }),
}));

describe("DateRangeComponent", () => {
    it("renders date range picker", () => {
        render(<DateRangeComponent start={null} end={null} onChange={() => {}} />);
        expect(screen.getByTestId("date-range-picker")).toBeInTheDocument();
    });
});
