// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ColorButton } from "app/widgets/common/ColorButton/ColorButton";
import { resetStores } from "testUtils/resetStores";

describe("ColorButton", () => {
    beforeEach(() => resetStores());

    it("renders with the color as background", () => {
        render(<ColorButton color="#ff0000" onClick={jest.fn()} />);
        expect(screen.getByTestId("color-button")).toHaveStyle({ backgroundColor: "#ff0000" });
    });

    it("calls onClick with the color when not selected", () => {
        const onClick = jest.fn();
        render(<ColorButton color="#00ff00" onClick={onClick} />);
        fireEvent.click(screen.getByTestId("color-button"));
        expect(onClick).toHaveBeenCalledWith("#00ff00");
    });

    it("calls onClick with undefined when already selected (toggle off)", () => {
        const onClick = jest.fn();
        render(<ColorButton color="#00ff00" isSelected onClick={onClick} />);
        fireEvent.click(screen.getByTestId("color-button"));
        expect(onClick).toHaveBeenCalledWith(undefined);
    });

    it("shows check icon when selected", () => {
        const { container } = render(<ColorButton color="#00ff00" isSelected onClick={jest.fn()} />);
        expect(
            container.querySelector(".color-button svg, .color-button .icon, .color-button use")
        ).toBeTruthy();
    });
});
