// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { Freeze } from "app/components/common/Freeze/Freeze";

describe("Freeze", () => {
    it("renders children when not frozen", () => {
        render(
            <Freeze freeze={false}>
                <span>child</span>
            </Freeze>
        );
        expect(screen.getByText("child")).toBeInTheDocument();
    });

    it("shows placeholder and never child when frozen", () => {
        render(
            <Freeze freeze placeholder={<span>loading</span>}>
                <span>child</span>
            </Freeze>
        );
        expect(screen.queryByText("child")).not.toBeInTheDocument();
        expect(screen.getByText("loading")).toBeInTheDocument();
    });
});
