// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { TableColumnPicker } from "app/components/common/Table/TableColumnPicker/TableColumnPicker";

interface Row {
    id: string;
    title: string;
}

const columns = {
    title: { title: "Title", isSortable: true, width: 200, minWidth: 100 },
} as any;

describe("TableColumnPicker", () => {
    it("renders settings button", () => {
        render(
            <TableColumnPicker
                columns={columns}
                visibleColumns={["title"]}
                order={["title"]}
                onChange={() => {}}
            />
        );
        expect(document.querySelector(".table-menu-button")).toBeTruthy();
    });
});
