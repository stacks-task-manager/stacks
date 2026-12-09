// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { DropZone } from "app/components/common/DropZone/DropZone";

describe("DropZone", () => {
    it("renders drop zone", () => {
        const { container } = render(<DropZone />);
        expect(container.querySelector(".drop-zone")).toBeInTheDocument();
        expect(screen.getByText(/Drag and drop files here/i)).toBeInTheDocument();
    });

    it("applies narrow class", () => {
        const { container } = render(<DropZone narrow />);
        expect(container.querySelector(".drop-zone")).toHaveClass("narrow");
    });

    it("does not apply narrow class by default", () => {
        const { container } = render(<DropZone />);
        expect(container.querySelector(".drop-zone")).not.toHaveClass("narrow");
    });
});
