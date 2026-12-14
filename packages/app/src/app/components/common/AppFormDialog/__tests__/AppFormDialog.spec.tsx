// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { AppFormDialog } from "app/components/common/AppFormDialog/AppFormDialog";

describe("AppFormDialog", () => {
    it("renders children inside body wrapper", () => {
        render(
            <AppFormDialog dialogProps={{ title: "T", isOpen: true }}>
                <span>form-body</span>
            </AppFormDialog>
        );
        expect(screen.getByText("form-body")).toBeInTheDocument();
    });

    it("renders footer when provided", () => {
        render(
            <AppFormDialog dialogProps={{ title: "T", isOpen: true }} footer={<button>save</button>}>
                <span>body</span>
            </AppFormDialog>
        );
        expect(screen.getByText("save")).toBeInTheDocument();
    });

    it("accepts bodyClassName override", () => {
        render(
            <AppFormDialog dialogProps={{ title: "T", isOpen: true }} bodyClassName="custom-body">
                <span>body</span>
            </AppFormDialog>
        );
        expect(document.querySelector(".custom-body")).toBeTruthy();
    });
});
