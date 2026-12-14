// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { ProjectsList } from "app/widgets/reports/ProjectsList/ProjectsList";

const LocationProbe = () => <div data-testid="location">{useLocation().pathname}</div>;

describe("ProjectsList", () => {
    it("shows the project count", () => {
        render(
            <MemoryRouter>
                <ProjectsList
                    projects={[
                        { id: "p1", title: "Alpha" },
                        { id: "p2", title: "Beta" },
                    ]}
                />
            </MemoryRouter>
        );
        expect(screen.getByText("2 projects")).toBeInTheDocument();
    });

    it("navigates to the project when a menu item is clicked", () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <Routes>
                    <Route path="/" element={<ProjectsList projects={[{ id: "p1", title: "Alpha" }]} />} />
                    <Route path="/project/:id" element={<LocationProbe />} />
                </Routes>
            </MemoryRouter>
        );
        fireEvent.click(screen.getByText("1 projects"));
        fireEvent.click(screen.getByText("Alpha"));
        expect(screen.getByTestId("location")).toHaveTextContent("/project/p1");
    });

    it("shows an empty message when no projects are assigned", () => {
        render(
            <MemoryRouter>
                <ProjectsList projects={[]} />
            </MemoryRouter>
        );
        fireEvent.click(screen.getByText("0 projects"));
        expect(screen.getByText("This person is not assigned to any project yet")).toBeInTheDocument();
    });
});
