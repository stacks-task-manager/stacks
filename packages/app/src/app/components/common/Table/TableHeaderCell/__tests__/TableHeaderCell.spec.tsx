// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { TableHeaderCell } from "app/components/common/Table/TableHeaderCell/TableHeaderCell";

describe("TableHeaderCell", () => {
    it("renders title when provided", () => {
        render(<TableHeaderCell name="title" title="My Title" />);
        expect(screen.getByText("My Title")).toBeInTheDocument();
    });

    it("renders no title when missing", () => {
        render(<TableHeaderCell name="title" />);
        expect(screen.queryByText("title")).not.toBeInTheDocument();
    });
});
