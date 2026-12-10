// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { NewNotepadDialog } from "app/widgets/sidebar/NewNotepadDialog/NewNotepadDialog";
import { resetStores } from "testUtils/resetStores";

describe("NewNotepadDialog", () => {
    beforeEach(() => resetStores());

    it("renders dialog", () => {
        render(<NewNotepadDialog onSave={jest.fn()} onClose={jest.fn()} />);
        expect(screen.getByText("New notepad")).toBeInTheDocument();
    });

    it("calls onSave with value and isPublic", () => {
        const onSave = jest.fn();
        const onClose = jest.fn();
        render(<NewNotepadDialog onSave={onSave} onClose={onClose} />);
        const input = screen.getByTestId("new-notepad-name-input");
        fireEvent.change(input, { target: { value: "My Notepad" } });
        expect(screen.getByTestId("new-notepad-dialog-save-button")).not.toBeDisabled();
        fireEvent.click(screen.getByTestId("new-notepad-dialog-save-button"));
        expect(onSave).toHaveBeenCalledWith("My Notepad", true);
        expect(onClose).toHaveBeenCalled();
    });
});
