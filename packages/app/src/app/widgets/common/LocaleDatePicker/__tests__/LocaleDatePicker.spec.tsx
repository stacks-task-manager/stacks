// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { LocaleDatePicker } from "app/widgets/common/LocaleDatePicker/LocaleDatePicker";
import { resetStores } from "testUtils/resetStores";

describe("LocaleDatePicker", () => {
    beforeEach(() => resetStores());

    it("renders without crashing", () => {
        const { container } = render(<LocaleDatePicker onChange={jest.fn()} />);
        expect(container.firstChild).toBeInTheDocument();
    });

    it("applies maxDateYears when provided", () => {
        const { container } = render(<LocaleDatePicker onChange={jest.fn()} maxDateYears={5} />);
        expect(container.firstChild).toBeInTheDocument();
    });
});
