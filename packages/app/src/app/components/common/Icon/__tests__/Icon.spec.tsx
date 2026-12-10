// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";

import { Icon } from "app/components/common/Icon/Icon";

describe("Icon", () => {
    it("renders null without icon", () => {
        const { container } = render(<Icon />);
        expect(container.firstChild).toBeNull();
    });

    it("renders icon span with class and size", () => {
        const { container } = render(<Icon icon="check" size={20} />);
        const span = container.querySelector("span.icon-check");
        expect(span).toBeInTheDocument();
        const svg = span?.querySelector("svg");
        expect(svg).toHaveAttribute("width", "20");
        expect(svg).toHaveAttribute("height", "20");
    });

    it("applies spin and interactive classes", () => {
        const { container } = render(<Icon icon="refresh" spin interactive />);
        expect(container.querySelector("span")).toHaveClass("spin", "interactive");
    });

    it("renders sprite <use> referencing the icon name", () => {
        const { container } = render(<Icon icon="check" />);
        expect(container.querySelector("use")).toHaveAttribute("href", expect.stringContaining("#check"));
    });

    it("applies cursor and color styles", () => {
        const { container } = render(<Icon icon="check" color="red" cursor="pointer" />);
        expect(container.querySelector("span")).toHaveStyle({ color: "rgb(255, 0, 0)", cursor: "pointer" });
    });
});
