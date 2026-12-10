// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";

import { ErrorBoundary } from "app/components/common/ErrorBoundary/ErrorBoundary";

const Thrower = () => {
    throw new Error("boom");
};

describe("ErrorBoundary", () => {
    it("renders children normally", () => {
        render(
            <ErrorBoundary>
                <span>ok</span>
            </ErrorBoundary>
        );
        expect(screen.getByText("ok")).toBeInTheDocument();
    });

    it("renders error screen when a child throws", () => {
        const spy = jest.spyOn(console, "error").mockImplementation(() => {});
        render(
            <ErrorBoundary>
                <Thrower />
            </ErrorBoundary>
        );
        expect(screen.getByText(/Application crashed/i)).toBeInTheDocument();
        spy.mockRestore();
    });
});
