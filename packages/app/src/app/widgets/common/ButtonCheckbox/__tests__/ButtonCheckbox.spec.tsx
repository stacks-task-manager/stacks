// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { ButtonCheckbox } from "app/widgets/common/ButtonCheckbox/ButtonCheckbox";
import { resetStores } from "testUtils/resetStores";

describe("ButtonCheckbox", () => {
    beforeEach(() => resetStores());

    it("renders a button and fires onClick", () => {
        const onClick = jest.fn();
        const { container } = render(<ButtonCheckbox icon="star" onClick={onClick} />);
        fireEvent.click(container.querySelector("button") as HTMLElement);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("is active when checked", () => {
        const { container } = render(<ButtonCheckbox icon="star" checked onClick={jest.fn()} />);
        expect(container.querySelector("button")?.className).toContain("bp6-minimal");
        expect(container.querySelector("button")?.className).toContain("bp6-active");
    });
});
