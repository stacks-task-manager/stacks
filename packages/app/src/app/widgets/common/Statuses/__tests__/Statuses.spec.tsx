// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { Statuses } from "app/widgets/common/Statuses/Statuses";
import { resetStores } from "testUtils/resetStores";

const tags = [
    { id: "1", title: "Open", color: "#00ff00" } as any,
    { id: "2", title: "Done", color: "#0000ff" } as any,
];

describe("Statuses", () => {
    beforeEach(() => resetStores());

    it("renders each status as a TagChip", () => {
        const { container } = render(<Statuses statuses={tags} />);
        expect(container.textContent).toContain("Open");
        expect(container.textContent).toContain("Done");
    });
});
