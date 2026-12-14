// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { RECORDTYPE } from "@stacks/types";

import { Link } from "app/components/common/Link/Link";

const LocationProbe = () => {
    const loc = useLocation();
    return <div data-testid="location">{loc.pathname}</div>;
};

describe("Link", () => {
    it("navigates to /TASK/:id on click", () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <Routes>
                    <Route
                        path="*"
                        element={
                            <>
                                <Link type={RECORDTYPE.TASK} id="t1">
                                    Task One
                                </Link>
                                <LocationProbe />
                            </>
                        }
                    />
                    <Route path="task/:id" element={<LocationProbe />} />
                </Routes>
            </MemoryRouter>
        );
        fireEvent.click(screen.getByText("Task One"));
        expect(screen.getByTestId("location")).toHaveTextContent("/task/t1");
    });

    it("renders minimal anchor with className", () => {
        render(
            <MemoryRouter>
                <Link type={RECORDTYPE.URL} url="https://example.com" minimal className="x">
                    ext
                </Link>
            </MemoryRouter>
        );
        expect(screen.getByText("ext").tagName).toBe("A");
        expect(screen.getByText("ext")).toHaveClass("x");
    });

    it("shows link-external icon when showIcon", () => {
        const { container } = render(
            <MemoryRouter>
                <Link type={RECORDTYPE.TASK} id="t1" showIcon>
                    Task
                </Link>
            </MemoryRouter>
        );
        expect(container.querySelector(".icon-link-external-01")).toBeInTheDocument();
    });

    it("navigates to /PROJECT/:id without background state", () => {
        render(
            <MemoryRouter initialEntries={["/"]}>
                <Routes>
                    <Route
                        path="*"
                        element={
                            <>
                                <Link type={RECORDTYPE.PROJECT} id="p1">
                                    Proj
                                </Link>
                                <LocationProbe />
                            </>
                        }
                    />
                    <Route path="project/:id" element={<LocationProbe />} />
                </Routes>
            </MemoryRouter>
        );
        fireEvent.click(screen.getByText("Proj"));
        expect(screen.getByTestId("location")).toHaveTextContent("/project/p1");
    });
});
