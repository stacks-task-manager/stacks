// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { Table } from "app/components/common/Table/Table/Table";
import { TableRow } from "app/components/common/Table/TableRow/TableRow";
import { TableHead } from "app/components/common/Table/TableHead/TableHead";
import { TableFooter } from "app/components/common/Table/TableFooter/TableFooter";
import { TableFooterCell } from "app/components/common/Table/TableFooterCell/TableFooterCell";
import { TableLevelIndicator } from "app/components/common/Table/TableLevelIndicator/TableLevelIndicator";
import { TableBodyCell } from "app/components/common/Table/TableBodyCell/TableBodyCell";
import { OverflowTextCell } from "app/components/common/Table/Cells/OverflowTextCell/OverflowTextCell";
import { createTableCellFromRegistry } from "app/components/common/Table/cellRenderRegistry";

describe("Table", () => {
    it("renders children and testid", () => {
        render(
            <Table testId="t">
                <tbody>
                    <tr>
                        <td>x</td>
                    </tr>
                </tbody>
            </Table>
        );
        expect(screen.getByTestId("t")).toBeInTheDocument();
    });

    it("sticky class added when scrolled", () => {
        const { container } = render(
            <Table sticky testId="t">
                <tbody>
                    <tr>
                        <td>x</td>
                    </tr>
                </tbody>
            </Table>
        );
        expect(container.querySelector(".table-wrapper")).toHaveClass("sticky");
    });
});

describe("TableRow / TableHead / TableFooter / TableFooterCell", () => {
    it("TableRow renders className and testId", () => {
        render(
            <TableRow className="row-class" testId="r">
                <td>x</td>
            </TableRow>
        );
        expect(screen.getByTestId("r")).toHaveClass("row-class");
    });

    it("TableHead wraps children in thead", () => {
        render(
            <TableHead>
                <th>h</th>
            </TableHead>
        );
        expect(document.querySelector("thead")).toBeInTheDocument();
    });

    it("TableFooter applies detached class", () => {
        render(
            <TableFooter detached>
                <td>x</td>
            </TableFooter>
        );
        expect(document.querySelector("tfoot")).toHaveClass("detached");
    });

    it("TableFooterCell renders align and colSpan", () => {
        render(
            <TableFooterCell align="right" colSpan={2} secondary>
                <span>x</span>
            </TableFooterCell>
        );
        const td = document.querySelector("td");
        expect(td).toHaveAttribute("colspan", "2");
        expect(td).toHaveClass("secondary");
    });
});

describe("TableLevelIndicator", () => {
    it("renders correct item count", () => {
        render(<TableLevelIndicator level={2} isParent={false} lastAtDepth={[false, true]} testId="li" />);
        expect(screen.getByTestId("li")).toHaveAttribute("data-item-count", "2");
    });
});

describe("TableBodyCell", () => {
    it("renders children", () => {
        render(
            <TableBodyCell>
                <span>content</span>
            </TableBodyCell>
        );
        expect(screen.getByText("content")).toBeInTheDocument();
    });

    it("renders checkbox when hasCheckbox", () => {
        render(
            <TableBodyCell hasCheckbox isChecked checkboxTestId="chk">
                <span>x</span>
            </TableBodyCell>
        );
        expect(screen.getByTestId("chk")).toBeInTheDocument();
    });
});

describe("OverflowTextCell", () => {
    it("renders children and interactive class when onClick", () => {
        const { container } = render(
            <OverflowTextCell onClick={() => {}}>
                <span>x</span>
            </OverflowTextCell>
        );
        expect(container.querySelector(".overflow-text-cell")).toHaveClass("interactive");
    });
});

describe("createTableCellFromRegistry", () => {
    it("uses registry renderer when column present", () => {
        const Custom = ({ row, column }: { row: any; column: string }) => <span>custom-{column}</span>;
        const Cell = createTableCellFromRegistry(
            { foo: Custom },
            ({ row, column }: { row: any; column: string }) => <span>default</span>
        );
        render(<Cell row={{}} column="foo" />);
        expect(screen.getByText("custom-foo")).toBeInTheDocument();
    });

    it("falls back to default for unknown column", () => {
        const Cell = createTableCellFromRegistry({}, ({ row, column }: { row: any; column: string }) => (
            <span>default</span>
        ));
        render(<Cell row={{}} column="unknown" />);
        expect(screen.getByText("default")).toBeInTheDocument();
    });
});
