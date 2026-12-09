// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ColoredCheckbox } from "app/widgets/common/ColoredCheckbox/ColoredCheckbox";
import { resetStores } from "testUtils/resetStores";

describe("ColoredCheckbox", () => {
    beforeEach(() => resetStores());

    it("renders the text label", () => {
        render(<ColoredCheckbox text="My Option" onChange={jest.fn()} />);
        expect(screen.getByText("My Option")).toBeInTheDocument();
    });

    it("calls onChange when toggled", () => {
        const onChange = jest.fn();
        render(<ColoredCheckbox text="X" onChange={onChange} />);
        fireEvent.click(screen.getByRole("checkbox"));
        expect(onChange).toHaveBeenCalled();
    });

    it("is disabled when disabled prop is set", () => {
        render(<ColoredCheckbox text="X" disabled onChange={jest.fn()} />);
        expect(screen.getByRole("checkbox")).toBeDisabled();
    });
});
