// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { ButtonTooltip } from "app/widgets/common/ButtonTooltip/ButtonTooltip";
import { resetStores } from "testUtils/resetStores";

describe("ButtonTooltip", () => {
    beforeEach(() => resetStores());

    it("renders the wrapped button", () => {
        render(<ButtonTooltip buttonProps={{ text: "My Button" }} tooltipProps={{ content: "tip" }} />);
        expect(screen.getByText("My Button")).toBeInTheDocument();
    });

    it("forwards disabled", () => {
        render(
            <ButtonTooltip disabled buttonProps={{ text: "Disabled" }} tooltipProps={{ content: "tip" }} />
        );
        expect(screen.getByText("Disabled").closest("button, a")).toHaveAttribute("aria-disabled", "true");
    });
});
