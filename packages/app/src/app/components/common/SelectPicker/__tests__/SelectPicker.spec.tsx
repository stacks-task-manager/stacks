// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { SelectPicker } from "app/components/common/SelectPicker/SelectPicker";

const options = [
    { value: "a", label: "Alpha" },
    { value: "b", label: "Beta", disabled: true },
];

describe("SelectPicker", () => {
    it("renders options", () => {
        render(<SelectPicker options={options} onChange={() => {}} />);
        expect(screen.getByText("Alpha")).toBeInTheDocument();
        expect(screen.getByText("Beta")).toBeInTheDocument();
    });

    it("calls onChange with selected value", () => {
        const onChange = jest.fn();
        render(<SelectPicker options={options} onChange={onChange} />);
        fireEvent.change(screen.getByRole("combobox"), { target: { value: "a" } });
        expect(onChange).toHaveBeenCalledWith("a");
    });

    it("renders disabled placeholder option when placeholder provided", () => {
        render(<SelectPicker options={options} placeholder="Pick" onChange={() => {}} />);
        expect(screen.getByText("Pick")).toBeDisabled();
    });

    it("disables disabled options", () => {
        render(<SelectPicker options={options} onChange={() => {}} />);
        expect(screen.getByText("Beta")).toBeDisabled();
    });

    it("renders the first option as default value when no placeholder", () => {
        render(<SelectPicker options={options} onChange={() => {}} />);
        expect(screen.getByRole("combobox")).toHaveValue("a");
    });

    it("honors defaultValue prop", () => {
        render(<SelectPicker options={options} defaultValue="b" onChange={() => {}} />);
        expect(screen.getByRole("combobox")).toHaveValue("b");
    });
});
