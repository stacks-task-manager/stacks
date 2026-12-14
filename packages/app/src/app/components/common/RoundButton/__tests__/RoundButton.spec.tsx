// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { RoundButton } from "app/components/common/RoundButton/RoundButton";

describe("RoundButton", () => {
    it("renders default testId derived from title", () => {
        render(<RoundButton title="Add" />);
        expect(screen.getByTestId("round-button-Add")).toBeInTheDocument();
    });

    it("prefers explicit testId", () => {
        render(<RoundButton title="Add" testId="custom" />);
        expect(screen.getByTestId("custom")).toBeInTheDocument();
    });

    it("renders count instead of icon when count provided", () => {
        render(<RoundButton title="t" count={7} />);
        expect(screen.getByText("7")).toBeInTheDocument();
    });

    it("calls onClick when enabled", () => {
        const onClick = jest.fn();
        render(<RoundButton title="t" onClick={onClick} />);
        fireEvent.click(screen.getByTestId("round-button-t"));
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("does not fire onClick when disabled", () => {
        const onClick = jest.fn();
        render(<RoundButton title="t" disabled onClick={onClick} />);
        const btn = screen.getByTestId("round-button-t");
        expect(btn).toBeDisabled();
        fireEvent.click(btn);
        expect(onClick).not.toHaveBeenCalled();
    });

    it("applies active class", () => {
        render(<RoundButton title="t" active />);
        expect(screen.getByTestId("round-button-t")).toHaveClass("active");
    });
});
