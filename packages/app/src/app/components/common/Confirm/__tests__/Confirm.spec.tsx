// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { screen, fireEvent, waitFor } from "@testing-library/react";

import { Confirm } from "app/components/common/Confirm/Confirm";

describe("Confirm", () => {
    it("resolves answer=true after confirm", async () => {
        const promise = Confirm({ title: "Delete?", description: "Sure?" });
        await waitFor(() => expect(screen.getByTestId("confirm-dialog-confirm-button")).toBeInTheDocument());
        fireEvent.click(screen.getByTestId("confirm-dialog-confirm-button"));
        const { answer, checked } = await promise;
        expect(answer).toBe(true);
        expect(checked).toBe(false);
    });

    it("resolves answer=false after cancel", async () => {
        const promise = Confirm({ title: "Delete?", description: "Sure?" });
        await waitFor(() => expect(screen.getByTestId("confirm-dialog-cancel-button")).toBeInTheDocument());
        fireEvent.click(screen.getByTestId("confirm-dialog-cancel-button"));
        const { answer } = await promise;
        expect(answer).toBe(false);
    });

    it("resolves checked=true when checkbox toggled", async () => {
        const promise = Confirm({ title: "T", description: "D", checkboxLabel: "Don't ask again" });
        await waitFor(() => expect(screen.getByTestId("confirm-dialog-checkbox")).toBeInTheDocument());
        fireEvent.click(screen.getByTestId("confirm-dialog-checkbox-input"));
        fireEvent.click(screen.getByTestId("confirm-dialog-confirm-button"));
        const { answer, checked } = await promise;
        expect(answer).toBe(true);
        expect(checked).toBe(true);
    });
});
