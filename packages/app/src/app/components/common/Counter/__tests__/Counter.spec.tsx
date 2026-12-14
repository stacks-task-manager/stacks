// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { Counter } from "app/components/common/Counter/Counter";

describe("Counter", () => {
    it("renders only provided non-zero segments", () => {
        render(<Counter total={5} success={2} />);
        expect(screen.getByText("5")).toBeInTheDocument();
        expect(screen.getByText("2")).toBeInTheDocument();
        expect(screen.queryByText("0")).not.toBeInTheDocument();
    });

    it("hides zero segments", () => {
        const { container } = render(<Counter total={0} success={0} />);
        expect(container.querySelectorAll(".counter span")).toHaveLength(0);
    });

    it("renders danger/warning segments with distinct classes", () => {
        const { container } = render(<Counter danger={3} warning={2} successTooltip="ok" success={1} />);
        expect(container.querySelector(".danger")).toBeInTheDocument();
        expect(container.querySelector(".warning")).toBeInTheDocument();
        expect(container.querySelector(".success")).toBeInTheDocument();
    });

    it("renders nothing when all segments are undefined", () => {
        const { container } = render(<Counter />);
        expect(container.querySelector(".counter")?.childNodes).toHaveLength(0);
    });
});
