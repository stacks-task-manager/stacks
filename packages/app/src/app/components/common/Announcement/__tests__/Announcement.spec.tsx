// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";
import { Announcement } from "app/components/common/Announcement/Announcement";

jest.mock("app/hooks", () => ({
    usePreferences: () => ({ showAnnouncements: true }),
}));

jest.mock("app/api", () => ({
    WebsiteAPI: { loadAnnouncements: jest.fn().mockResolvedValue([]) },
}));

describe("Announcement", () => {
    it("renders nothing initially", () => {
        window.localStorage.clear();
        const { container } = render(<Announcement />);
        expect(container.firstChild).toBeNull();
    });
});
