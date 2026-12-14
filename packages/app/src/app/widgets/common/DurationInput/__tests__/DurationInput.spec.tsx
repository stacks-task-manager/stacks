// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { DurationInput } from "app/widgets/common/DurationInput/DurationInput";

describe("DurationInput", () => {
    it("formats a value in seconds", () => {
        render(<DurationInput value={24300} testId="duration" />);
        expect(screen.getByTestId("duration")).toHaveValue("6h 45m");
    });

    it("marks invalid input and does not call onChange", () => {
        const onChange = jest.fn();
        render(<DurationInput testId="duration" onChange={onChange} />);
        const input = screen.getByTestId("duration");
        fireEvent.change(input, { target: { value: "garbage" } });
        expect(input).toHaveAttribute("data-valid", "false");
        fireEvent.blur(input);
        expect(onChange).not.toHaveBeenCalled();
    });

    it("parses and submits a valid duration on Enter", () => {
        const onChange = jest.fn();
        render(<DurationInput testId="duration" onChange={onChange} />);
        const input = screen.getByTestId("duration");
        fireEvent.change(input, { target: { value: "1h" } });
        fireEvent.keyDown(input, { key: "Enter" });
        expect(onChange).toHaveBeenCalledWith(3600);
    });
});
