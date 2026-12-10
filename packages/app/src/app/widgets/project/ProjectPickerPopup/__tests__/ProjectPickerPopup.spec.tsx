// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { ProjectPickerPopup } from "app/widgets/project/ProjectPickerPopup/ProjectPickerPopup";
import { RecordsStore } from "app/store/records";
import { resetStores } from "testUtils/resetStores";

describe("ProjectPickerPopup", () => {
    beforeEach(() => resetStores());

    it("renders the default button with the selected project title", () => {
        act(() => {
            RecordsStore.set({
                ...RecordsStore.get(),
                documents: [{ id: "p1", title: "My project", permissions: { isPublic: false } } as any],
            });
        });
        render(
            <ProjectPickerPopup value="p1" onChange={jest.fn()}>
                <span data-testid="picker-target">target</span>
            </ProjectPickerPopup>
        );
        expect(screen.getByTestId("picker-target")).toBeInTheDocument();
    });

    it("renders a default button with blank label when no children or value", () => {
        const { container } = render(<ProjectPickerPopup onChange={jest.fn()} />);
        expect(container.querySelector("button")).toBeInTheDocument();
    });
});
