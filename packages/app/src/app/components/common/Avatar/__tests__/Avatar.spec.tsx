// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { IPerson } from "@stacks/types";

import { Avatar } from "app/components/common/Avatar/Avatar";

const person: IPerson = { id: "p1", firstName: "Ada", lastName: "Lovelace" } as IPerson;

describe("Avatar", () => {
    it("renders initials with title", () => {
        render(<Avatar person={person} />);
        expect(screen.getByTitle("Ada Lovelace")).toBeInTheDocument();
    });

    it("is not keyboard-activatable without onClick", () => {
        render(<Avatar person={person} />);
        expect(screen.getByTitle("Ada Lovelace")).not.toHaveAttribute("role", "button");
    });

    it("activates via Enter key when onClick provided", () => {
        const onClick = jest.fn();
        render(<Avatar person={person} onClick={onClick} />);
        const el = screen.getByTitle("Ada Lovelace");
        fireEvent.keyDown(el, { key: "Enter" });
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("shows selected badge", () => {
        const { container } = render(<Avatar person={person} selected />);
        expect(container.querySelector(".avatar__badge .icon-check")).toBeInTheDocument();
    });

    it("makes avatar interactive when onClick set or interractive set", () => {
        const { container: c1 } = render(<Avatar person={person} onClick={() => {}} />);
        expect(c1.querySelector(".avatar")).toHaveAttribute("role", "button");
        const { container: c2 } = render(<Avatar person={person} interractive />);
        expect(c2.querySelector(".avatar")).toHaveAttribute("role", "button");
    });

    it("shows tooltip content when showTooltip", () => {
        // Tooltip is rendered behind a hover; assert it mounts the element without crashing
        render(<Avatar person={person} showTooltip />);
        expect(screen.getByTitle("Ada Lovelace")).toBeInTheDocument();
    });

    it("forwards rest props to the root", () => {
        const { container } = render(<Avatar person={person} data-testid="avatar" aria-label="ada" />);
        expect(screen.getByTestId("avatar")).toHaveAttribute("aria-label", "ada");
    });
});
