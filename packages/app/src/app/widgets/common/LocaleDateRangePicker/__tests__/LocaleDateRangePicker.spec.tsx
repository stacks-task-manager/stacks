// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { LocaleDateRangePicker } from "app/widgets/common/LocaleDateRangePicker/LocaleDateRangePicker";
import { resetStores } from "testUtils/resetStores";

describe("LocaleDateRangePicker", () => {
    beforeEach(() => resetStores());

    it("renders without crashing", () => {
        const { container } = render(<LocaleDateRangePicker onChange={jest.fn()} />);
        expect(container.firstChild).toBeInTheDocument();
    });
});
