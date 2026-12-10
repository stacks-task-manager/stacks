// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { DocumentsAdder } from "app/widgets/sidebar/DocumentsAdder/DocumentsAdder";
import { resetStores } from "testUtils/resetStores";

describe("DocumentsAdder", () => {
    beforeEach(() => resetStores());

    it("renders without crashing", () => {
        const { container } = render(<DocumentsAdder />);
        expect(container.firstChild).toBeInTheDocument();
    });
});
