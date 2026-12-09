// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { CountryPicker } from "app/widgets/common/CountryPicker/CountryPicker";
import { resetStores } from "testUtils/resetStores";

describe("CountryPicker", () => {
    beforeEach(() => resetStores());

    it("renders the placeholder", () => {
        render(<CountryPicker onChange={jest.fn()} />);
        expect(screen.getByText("Choose country")).toBeInTheDocument();
    });

    it("calls onChange when a country is picked", () => {
        const onChange = jest.fn();
        render(<CountryPicker onChange={onChange} />);
        fireEvent.change(screen.getByRole("combobox"), { target: { value: "France" } });
        expect(onChange).toHaveBeenCalledWith("France");
    });
});
