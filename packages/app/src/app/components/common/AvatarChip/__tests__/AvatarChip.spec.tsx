// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { IPerson } from "@stacks/types";

import { AvatarChip } from "app/components/common/AvatarChip/AvatarChip";

const person: IPerson = { id: "p1", firstName: "Ada", lastName: "Lovelace" } as IPerson;

describe("AvatarChip", () => {
    it("renders the person name", () => {
        render(<AvatarChip person={person} />);
        expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    });

    it("fires onRemove when remove button clicked", () => {
        const onRemove = jest.fn();
        render(<AvatarChip person={person} onRemove={onRemove} />);
        fireEvent.click(screen.getByRole("button"));
        expect(onRemove).toHaveBeenCalledTimes(1);
    });
});
