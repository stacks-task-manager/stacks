// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { TAGSECTION, TAGTYPE } from "@stacks/types";
import { ProjectStatus } from "app/widgets/project/ProjectStatus/ProjectStatus";
import { RecordsStore } from "app/store/records";
import { resetStores } from "testUtils/resetStores";

describe("ProjectStatus", () => {
    beforeEach(() => resetStores());

    it("renders nothing when there is no status", () => {
        const { container } = render(<ProjectStatus status={null} />);
        expect(container.textContent).toBe("");
    });

    it("renders nothing when the status id is unknown", () => {
        const { container } = render(<ProjectStatus status="nope" />);
        expect(container.textContent).toBe("");
    });

    it("renders the status tag from the store", () => {
        act(() => {
            RecordsStore.set({
                ...RecordsStore.get(),
                tags: [
                    {
                        id: "s1",
                        title: "Blocked",
                        color: "#ff0000",
                        section: TAGSECTION.PROJECTS,
                        type: TAGTYPE.STATUS,
                    } as any,
                ],
            });
        });
        render(<ProjectStatus status="s1" testId="project-status" />);
        expect(screen.getByText("Blocked")).toBeInTheDocument();
    });
});
