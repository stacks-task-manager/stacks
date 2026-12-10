// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, act } from "@testing-library/react";
import { Status } from "app/widgets/common/Status/Status";
import { RecordsStore } from "app/store/records";
import { TAGSECTION, TAGTYPE } from "@stacks/types";
import { resetStores } from "testUtils/resetStores";

describe("Status", () => {
    beforeEach(() => resetStores());

    it("renders nothing when the status id is unknown", () => {
        const { container } = render(<Status status="nope" section={TAGSECTION.PROJECTS} />);
        expect(container.textContent).toBe("");
    });

    it("renders the status tag from the store", () => {
        act(() => {
            RecordsStore.set({
                ...RecordsStore.get(),
                tags: [
                    {
                        id: "s1",
                        title: "In progress",
                        color: "#ffa500",
                        section: TAGSECTION.PROJECTS,
                        type: TAGTYPE.STATUS,
                    } as any,
                ],
            });
        });
        render(<Status status="s1" section={TAGSECTION.PROJECTS} />);
        expect(screen.getByText("In progress")).toBeInTheDocument();
    });
});
