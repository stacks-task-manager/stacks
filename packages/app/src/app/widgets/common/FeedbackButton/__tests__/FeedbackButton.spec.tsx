// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, fireEvent } from "@testing-library/react";
import { FeedbackButton } from "app/widgets/common/FeedbackButton/FeedbackButton";
import { resetStores } from "testUtils/resetStores";

jest.mock("app/components/common", () => {
    const actual = jest.requireActual("app/components/common");
    return { ...actual, Feedback: { openFeedback: jest.fn() } };
});
import { Feedback } from "app/components/common";

describe("FeedbackButton", () => {
    beforeEach(() => resetStores());

    it("opens the feedback dialog on click", () => {
        const { container } = render(<FeedbackButton />);
        fireEvent.click(container.querySelector(".workspace-button") as HTMLElement);
        expect(Feedback.openFeedback).toHaveBeenCalledTimes(1);
    });
});
