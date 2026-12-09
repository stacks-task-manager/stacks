// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { SettingsTabSection } from "app/components/common/Preferences/SettingsTabSection";
import { SettingRow } from "app/components/common/Preferences/SetttingRow";

describe("SettingsTabSection", () => {
    it("renders title and icon", () => {
        render(<SettingsTabSection title="General" icon={<span data-testid="icon">i</span>} />);
        expect(screen.getByText("General")).toBeInTheDocument();
        expect(screen.getByTestId("icon")).toBeInTheDocument();
    });
});

describe("SettingRow", () => {
    it("renders title and description", () => {
        render(<SettingRow title="Title" description="Desc" />);
        expect(screen.getByText("Title")).toBeInTheDocument();
        expect(screen.getByText("Desc")).toBeInTheDocument();
    });

    it("applies testid prefix", () => {
        render(<SettingRow title="t" testId="my-id" />);
        expect(screen.getByTestId("preferences-setting-my-id")).toBeInTheDocument();
    });

    it("clones right element with control testid", () => {
        render(<SettingRow title="t" testId="my-id" rightElement={<button>control</button>} />);
        expect(screen.getByTestId("preferences-setting-my-id-control")).toBeInTheDocument();
    });

    it("applies sectionTitle and last class", () => {
        const { container } = render(
            <SettingRow title="t" sectionTitle="Section" last>
                <span>inner</span>
            </SettingRow>
        );
        expect(screen.getByText("Section")).toBeInTheDocument();
        expect(container.querySelector(".settings-row")).toHaveClass("last");
    });
});
