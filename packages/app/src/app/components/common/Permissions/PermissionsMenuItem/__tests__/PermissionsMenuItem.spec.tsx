// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { PermissionsMenuItem } from "app/components/common/Permissions/PermissionsMenuItem/PermissionsMenuItem";

describe("PermissionsMenuItem", () => {
    it("renders and calls onClick", () => {
        const onClick = jest.fn();
        render(<PermissionsMenuItem onClick={onClick} />);
        const btn = screen.getByText(/permissions/i);
        fireEvent.click(btn);
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
