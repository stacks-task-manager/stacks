// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { AccessGate } from "app/components/common/AccessGate/AccessGate";
import { useCanAccess } from "app/hooks";

jest.mock("app/hooks", () => ({
    useCanAccess: jest.fn(),
}));

const mockUseCanAccess = jest.mocked(useCanAccess);

describe("AccessGate", () => {
    beforeEach(() => {
        mockUseCanAccess.mockReset();
    });

    it("renders children when read allowed", () => {
        mockUseCanAccess.mockReturnValue({ read: true, write: false });
        render(
            <AccessGate section={"tasks" as never}>
                <span>allowed</span>
            </AccessGate>
        );
        expect(screen.getByText("allowed")).toBeInTheDocument();
    });

    it("renders default fallback when not readable", () => {
        mockUseCanAccess.mockReturnValue({ read: false, write: false });
        render(
            <AccessGate section={"tasks" as never}>
                <span>allowed</span>
            </AccessGate>
        );
        expect(screen.queryByText("allowed")).not.toBeInTheDocument();
        expect(screen.getByText("Access denied")).toBeInTheDocument();
    });

    it("renders nothing when fallback={false}", () => {
        mockUseCanAccess.mockReturnValue({ read: false, write: false });
        const { container } = render(
            <AccessGate section={"tasks" as never} fallback={false}>
                <span>allowed</span>
            </AccessGate>
        );
        expect(container.firstChild).toBeNull();
    });
});
