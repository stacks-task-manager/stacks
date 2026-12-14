// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { Feedback, Survey } from "app/components/common/Feedback/Feedback";

describe("Feedback", () => {
    beforeEach(() => {
        window.localStorage.clear();
        window.toaster = { show: jest.fn(), dismiss: jest.fn() } as any;
    });

    it("sets key to now + TWO_DAYS when storage empty", () => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 5, 10));
        Feedback.appFeedback();
        expect(window.localStorage.getItem("appFeedback")).toBeTruthy();
        jest.useRealTimers();
    });

    it("opens feedback when stored timestamp is in past", () => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 5, 10));
        window.localStorage.setItem("appFeedback", String(Date.now() - 1000));
        Feedback.appFeedback();
        expect(window.toaster.show).toHaveBeenCalled();
        jest.useRealTimers();
    });
});

describe("Survey", () => {
    beforeEach(() => {
        window.localStorage.clear();
        window.toaster = { show: jest.fn(), dismiss: jest.fn() } as any;
    });

    it("opens survey when stored timestamp is in past", () => {
        jest.useFakeTimers().setSystemTime(new Date(2026, 5, 10));
        window.localStorage.setItem("appSurvey", String(Date.now() - 1000));
        Survey.appSurvay();
        expect(window.toaster.show).toHaveBeenCalled();
        jest.useRealTimers();
    });
});
