// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { TimelineWidget } from "app/widgets/workbook/TimelineWidget/TimelineWidget";

describe("TimelineWidget", () => {
    it("shows a blank slate when there are no tasks", () => {
        render(<TimelineWidget tasks={[]} />);
        expect(screen.getByText("NO DATA")).toBeInTheDocument();
    });

    it("shows a blank slate when tasks have no dates", () => {
        render(<TimelineWidget tasks={[{ id: "t1", title: "Task" } as any]} />);
        expect(screen.getByText("NO DATA")).toBeInTheDocument();
    });

    it("renders the timeline for dated tasks", () => {
        const { container } = render(
            <TimelineWidget
                tasks={[
                    {
                        id: "t1",
                        title: "Dated task",
                        startdate: "2026-01-01",
                        duedate: "2026-01-02",
                    } as any,
                ]}
            />
        );
        expect(container.textContent).not.toContain("NO DATA");
        expect(screen.getByText("Dated task")).toBeInTheDocument();
    });
});
