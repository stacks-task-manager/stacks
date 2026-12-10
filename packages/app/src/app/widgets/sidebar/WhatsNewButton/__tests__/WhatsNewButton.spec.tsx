// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { WhatsNewButton } from "app/widgets/sidebar/WhatsNewButton/WhatsNewButton";
import { APP_PACKAGE_VERSION } from "appPackageVersion";
import { resetStores } from "testUtils/resetStores";

describe("WhatsNewButton", () => {
    beforeEach(() => resetStores());

    it("renders the gift button when version mismatches", () => {
        render(<WhatsNewButton />);
        expect(document.querySelector(".workspace-button")).toBeInTheDocument();
    });

    it("renders nothing when storage matches current version", () => {
        window.localStorage.setItem("last-version", APP_PACKAGE_VERSION);
        render(<WhatsNewButton />);
        expect(document.querySelector(".workspace-button")).not.toBeInTheDocument();
    });
});
