// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { FilesActions } from "app/store/actions";
import { FileMenu } from "app/widgets/common/FileMenu/FileMenu";

describe("FileMenu", () => {
    let downloadSpy: jest.SpyInstance;
    let previewSpy: jest.SpyInstance;

    beforeEach(() => {
        downloadSpy = jest.spyOn(FilesActions, "download").mockImplementation(jest.fn());
        previewSpy = jest.spyOn(FilesActions, "preview").mockImplementation(jest.fn());
    });

    afterEach(() => jest.restoreAllMocks());

    it("renders download, preview and delete items", () => {
        render(<FileMenu attachmentId="f1" />);
        expect(screen.getByTestId("file-menu-download")).toBeInTheDocument();
        expect(screen.getByTestId("file-menu-preview")).toBeInTheDocument();
        expect(screen.getByTestId("file-menu-delete")).toBeInTheDocument();
    });

    it("hides delete when canDelete is set", () => {
        render(<FileMenu attachmentId="f1" canDelete />);
        expect(screen.queryByTestId("file-menu-delete")).not.toBeInTheDocument();
    });

    it("dispatches download and preview with the attachment id", () => {
        render(<FileMenu attachmentId="f1" />);
        fireEvent.click(screen.getByTestId("file-menu-download"));
        expect(downloadSpy).toHaveBeenCalledWith("f1");
        fireEvent.click(screen.getByTestId("file-menu-preview"));
        expect(previewSpy).toHaveBeenCalledWith("f1");
    });
});
