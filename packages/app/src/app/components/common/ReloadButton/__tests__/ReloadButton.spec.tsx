// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";

import { ReloadButton } from "app/components/common/ReloadButton/ReloadButton";

describe("ReloadButton", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it("is disabled while loading", () => {
        render(<ReloadButton tooltip="t" onClick={() => {}} data-testid="reload" />);
        expect(screen.getByTestId("reload")).toHaveAttribute("aria-disabled", "true");
    });

    it("enables after timeout and fires onClick", () => {
        const onClick = jest.fn();
        render(<ReloadButton tooltip="t" onClick={onClick} data-testid="reload" />);
        act(() => {
            jest.advanceTimersByTime(3000);
        });
        const btn = screen.getByTestId("reload");
        expect(btn).not.toBeDisabled();
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
