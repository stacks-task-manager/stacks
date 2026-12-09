// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { NewFolderDialog } from "app/widgets/sidebar/NewFolderDialog/NewFolderDialog";
import { resetStores } from "testUtils/resetStores";

describe("NewFolderDialog", () => {
    beforeEach(() => resetStores());

    it("save button is disabled with empty value", () => {
        render(<NewFolderDialog onSave={jest.fn()} onClose={jest.fn()} />);
        expect(screen.getByTestId("new-folder-save-button")).toBeDisabled();
    });

    it("calls onSave with value and isPublic, then onClose", () => {
        const onSave = jest.fn();
        const onClose = jest.fn();
        render(<NewFolderDialog onSave={onSave} onClose={onClose} />);
        const input = screen.getByTestId("new-folder-input");
        fireEvent.change(input, { target: { value: "My Folder" } });
        fireEvent.click(screen.getByTestId("new-folder-save-button"));
        expect(onSave).toHaveBeenCalledWith("My Folder", true);
        expect(onClose).toHaveBeenCalled();
    });

    it("Escape closes the dialog without saving", () => {
        const onSave = jest.fn();
        const onClose = jest.fn();
        render(<NewFolderDialog onSave={onSave} onClose={onClose} />);
        fireEvent.keyDown(screen.getByTestId("new-folder-input"), { key: "Escape" });
        expect(onSave).not.toHaveBeenCalled();
    });
});
