// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";

import { IconPill } from "app/components/common/IconPill/IconPill";

describe("IconPill", () => {
    it("renders default medium pill with default background", () => {
        const { container } = render(<IconPill icon="star" />);
        const pill = container.querySelector(".icon-pill");
        expect(pill).toHaveClass("icon-pill--medium");
        expect(pill).toHaveAttribute("style", expect.stringContaining("background-color: aquamarine"));
    });

    it("applies size and color", () => {
        const { container } = render(<IconPill icon="star" size="large" color="#ff0000" />);
        const pill = container.querySelector(".icon-pill");
        expect(pill).toHaveClass("icon-pill--large");
        expect(pill).toHaveStyle({ backgroundColor: "#ff0000" });
    });
});
