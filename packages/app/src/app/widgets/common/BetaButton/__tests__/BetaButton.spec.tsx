// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { BetaButton } from "app/widgets/common/BetaButton/BetaButton";
import { resetStores } from "testUtils/resetStores";

describe("BetaButton", () => {
    beforeEach(() => resetStores());

    it("renders the Beta label", () => {
        render(<BetaButton />);
        expect(screen.getByText("BETA")).toBeInTheDocument();
    });

    it("applies ml/mr classes", () => {
        const { container } = render(<BetaButton ml mr />);
        const span = container.querySelector(".beta-button");
        expect(span?.className).toContain("ml");
        expect(span?.className).toContain("mr");
    });
});
