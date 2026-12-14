// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { PopupDeleteWidget } from "app/widgets/common/PopupDeleteWidget/PopupDeleteWidget";

describe("PopupDeleteWidget", () => {
    it("renders a trash button", () => {
        render(<PopupDeleteWidget onDelete={jest.fn()} />);
        expect(document.querySelector(".delete-widget-button")).toBeInTheDocument();
    });

    it("asks for confirmation and calls onDelete after confirming", () => {
        const onDelete = jest.fn();
        render(<PopupDeleteWidget onDelete={onDelete} />);
        fireEvent.click(document.querySelector(".delete-widget-button button") as HTMLElement);
        const confirm = screen.getByText("YES");
        fireEvent.click(confirm);
        expect(onDelete).toHaveBeenCalledTimes(1);
    });
});
