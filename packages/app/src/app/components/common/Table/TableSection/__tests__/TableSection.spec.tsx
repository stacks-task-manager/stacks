// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { TableSection, TableSectionCell } from "app/components/common/Table/TableSection/TableSection";

describe("TableSection", () => {
    it("renders title when no children", () => {
        render(<TableSection title="Tasks" span={3} />);
        expect(screen.getByText("Tasks")).toBeInTheDocument();
    });

    it("renders children instead of title when children provided", () => {
        render(
            <TableSection title="Tasks" span={3}>
                <span>body</span>
            </TableSection>
        );
        expect(screen.getByText("body")).toBeInTheDocument();
        expect(screen.queryByText("Tasks")).not.toBeInTheDocument();
    });

    it("renders checkbox when onCheck provided", () => {
        render(<TableSection title="S" span={2} onCheck={() => {}} isChecked={false} />);
        expect(document.querySelector("input[type='checkbox']")).toBeTruthy();
    });

    it("fires onToggle when toggle button clicked", () => {
        const onToggle = jest.fn();
        render(<TableSection title="S" span={2} isOpen={true} onToggle={onToggle} />);
        fireEvent.click(document.querySelector("h4") as HTMLElement);
        expect(onToggle).toHaveBeenCalledTimes(1);
    });

    it("applies closed class when isOpen false", () => {
        const { container } = render(<TableSection title="S" span={2} isOpen={false} />);
        expect(container.querySelector("tbody")).toHaveClass("closed");
    });
});

describe("TableSectionCell", () => {
    it("renders children and applies colspan", () => {
        render(
            <TableSectionCell span={2}>
                <span>x</span>
            </TableSectionCell>
        );
        expect(document.querySelector("td")).toHaveAttribute("colspan", "2");
    });
});
