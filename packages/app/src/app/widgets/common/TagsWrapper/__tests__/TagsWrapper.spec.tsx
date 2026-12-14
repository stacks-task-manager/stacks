// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { TagsWrapper } from "app/widgets/common/TagsWrapper/TagsWrapper";
import { resetStores } from "testUtils/resetStores";

describe("TagsWrapper", () => {
    beforeEach(() => resetStores());

    it("renders children", () => {
        render(
            <TagsWrapper>
                <span>tag-1</span>
                <span>tag-2</span>
            </TagsWrapper>
        );
        expect(screen.getByText("tag-1")).toBeInTheDocument();
        expect(screen.getByText("tag-2")).toBeInTheDocument();
    });

    it("applies nowrap/vertical classes", () => {
        const { container } = render(
            <TagsWrapper nowrap vertical>
                <span>x</span>
            </TagsWrapper>
        );
        const wrapper = container.querySelector(".tags-wrapper");
        expect(wrapper?.className).toContain("nowrap");
        expect(wrapper?.className).toContain("vertical");
    });
});
