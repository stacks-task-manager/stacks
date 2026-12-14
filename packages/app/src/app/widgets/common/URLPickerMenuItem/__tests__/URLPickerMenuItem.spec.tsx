// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { URLPickerMenuItem, FromUrlMenuItem } from "app/widgets/common/URLPickerMenuItem/URLPickerMenuItem";

describe("URLPickerMenuItem", () => {
    it("disables Add until a valid URL is typed, then calls onAdd", () => {
        const onAdd = jest.fn();
        render(<URLPickerMenuItem onAdd={onAdd} />);
        const input = screen.getByPlaceholderText("https://");
        const add = screen.getByText("ADD").closest("button") as HTMLButtonElement;
        expect(add).toBeDisabled();
        fireEvent.change(input, { target: { value: "not a url" } });
        expect(add).toBeDisabled();
        fireEvent.change(input, { target: { value: "https://example.com" } });
        expect(add).not.toBeDisabled();
        fireEvent.click(add);
        expect(onAdd).toHaveBeenCalledWith("https://example.com");
    });

    it("submits on Enter and reports focus loss on Escape", () => {
        const onAdd = jest.fn();
        const onFocus = jest.fn();
        render(<URLPickerMenuItem onAdd={onAdd} onFocus={onFocus} />);
        const input = screen.getByPlaceholderText("https://");
        fireEvent.change(input, { target: { value: "https://example.com" } });
        fireEvent.keyDown(input, { key: "Enter" });
        expect(onAdd).toHaveBeenCalledWith("https://example.com");
        fireEvent.keyDown(input, { key: "Escape" });
        expect(onFocus).toHaveBeenCalledWith(undefined);
    });

    it("renders the From URL menu item", () => {
        render(<FromUrlMenuItem onUrlAdd={jest.fn()} />);
        expect(screen.getByText("From URL")).toBeInTheDocument();
    });
});
