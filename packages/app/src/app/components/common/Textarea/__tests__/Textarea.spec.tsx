// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { Textarea } from "app/components/common/Textarea/Textarea";

describe("Textarea", () => {
    it("forwards onChange events", () => {
        const onChange = jest.fn();
        render(<Textarea defaultValue="hi" onChange={onChange} />);
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "bye" } });
        expect(onChange).toHaveBeenCalledTimes(1);
    });

    it("calls onValueChange with the raw value", () => {
        const onValueChange = jest.fn();
        render(<Textarea defaultValue="hi" onValueChange={onValueChange} />);
        fireEvent.change(screen.getByRole("textbox"), { target: { value: "bye" } });
        expect(onValueChange).toHaveBeenCalledWith("bye");
    });
});
