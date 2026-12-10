// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { HelpButton } from "app/components/common/help/HelpButton/HelpButton";

jest.mock("app/hooks", () => ({
    useMousetrap: jest.fn(),
    useCanAccess: () => ({ read: true }),
}));

describe("HelpButton", () => {
    it("renders help button", () => {
        render(<HelpButton />);
        expect(screen.getByTestId("help-button")).toBeInTheDocument();
    });
});
