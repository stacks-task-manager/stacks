// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { SidebarButton } from "app/widgets/sidebar/SidebarButton/SidebarButton";
import { resetStores } from "testUtils/resetStores";

describe("SidebarButton", () => {
    beforeEach(() => resetStores());

    it("renders the translated title", () => {
        render(<SidebarButton title="My Title" icon="star" />);
        expect(screen.getByText("My Title")).toBeInTheDocument();
    });

    it("uses translatedTitle over title when provided", () => {
        render(<SidebarButton title="English" translatedTitle="Français" icon="star" />);
        expect(screen.getByText("Français")).toBeInTheDocument();
        expect(screen.queryByText("English")).not.toBeInTheDocument();
    });

    it("fires onClick from the title wrapper, not the outer wrapper", () => {
        const onClick = jest.fn();
        const { container } = render(<SidebarButton title="Click me" icon="star" onClick={onClick} />);
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("applies active and selected classes", () => {
        const { container } = render(<SidebarButton title="T" icon="star" isActive isSelected />);
        const wrapper = container.querySelector(".sidebar-button-wrapper");
        expect(wrapper?.className).toContain("active");
        expect(wrapper?.className).toContain("selected");
    });

    it("does not fire onClick when disabled", () => {
        const onClick = jest.fn();
        const { container } = render(<SidebarButton title="T" icon="star" disabled onClick={onClick} />);
        fireEvent.click(container.querySelector(".sidebar-button-title-wrapper") as HTMLElement);
        expect(onClick).not.toHaveBeenCalled();
    });

    it("renders children in the accessory slot", () => {
        render(
            <SidebarButton title="T" icon="star">
                <span>accessory-slot</span>
            </SidebarButton>
        );
        expect(screen.getByText("accessory-slot")).toBeInTheDocument();
    });

    it("renders inline input when editing and calls onChange on blur", () => {
        const onChange = jest.fn();
        const { container } = render(<SidebarButton title="OLD" icon="star" isEditing onChange={onChange} />);
        const input = container.querySelector("input") as HTMLInputElement;
        expect(input).toHaveValue("OLD");
        fireEvent.change(input, { target: { value: "NEW" } });
        fireEvent.blur(input);
        expect(onChange).toHaveBeenCalledWith("NEW", "OLD");
    });
});
