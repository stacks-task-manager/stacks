// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import API from "app/api";
import { AttachmentRow } from "app/widgets/files/AttachmentRow/AttachmentRow";

jest.mock("app/api", () => ({
    __esModule: true,
    default: jest.fn(),
}));

describe("AttachmentRow", () => {
    beforeEach(() => jest.clearAllMocks());

    const file = {
        id: "f1",
        originalName: "report.pdf",
        extension: "pdf",
        size: 2048,
        created: "2026-01-01",
        thumbnailUrl: "",
    } as any;

    it("renders the file name and extension", () => {
        render(<AttachmentRow file={file} taskId="t1" />);
        expect(screen.getByText("report.pdf")).toBeInTheDocument();
        expect(screen.getByText("pdf")).toBeInTheDocument();
    });

    it("opens the file via the API when the title is clicked", () => {
        render(<AttachmentRow file={file} taskId="t1" />);
        fireEvent.click(screen.getByText("report.pdf"));
        expect(API).toHaveBeenCalledWith("tasks/fileOpen", "t1", "report.pdf");
    });
});
