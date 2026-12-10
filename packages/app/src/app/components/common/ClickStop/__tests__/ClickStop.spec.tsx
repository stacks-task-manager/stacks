// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";

import { ClickStop } from "app/components/common/ClickStop/ClickStop";

describe("ClickStop", () => {
    it("stops click propagation", () => {
        const parent = jest.fn();
        render(
            <div onClick={parent}>
                <ClickStop>
                    <span>inner</span>
                </ClickStop>
            </div>
        );
        fireEvent.click(screen.getByText("inner"));
        expect(parent).not.toHaveBeenCalled();
    });
});
