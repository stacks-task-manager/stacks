// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { TableBody } from "app/components/common/Table/TableBody/TableBody";

describe("TableBody", () => {
    it("renders children in plain tbody (inside a table)", () => {
        const { container } = render(
            <table>
                <TableBody>
                    <tr>
                        <td>x</td>
                    </tr>
                </TableBody>
            </table>
        );
        expect(container.querySelector("tbody")).toBeTruthy();
        expect(container.querySelector("tbody tr")).toBeTruthy();
    });
});
