// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { StatusPicker } from "app/widgets/status/StatusPicker/StatusPicker";

describe("StatusPicker", () => {
    it("renders its children inside the picker target", () => {
        const { container } = render(
            <StatusPicker onChange={jest.fn()}>
                <span data-testid="picker-child">pick</span>
            </StatusPicker>
        );
        expect(container.textContent).toContain("pick");
    });
});
