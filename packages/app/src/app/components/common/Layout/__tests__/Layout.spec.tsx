// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render, screen } from "@testing-library/react";
import { Row, Col, Grid } from "app/components/common/Layout";

describe("Layout Row", () => {
    it("renders children with layout-row class", () => {
        render(
            <Row>
                <span>content</span>
            </Row>
        );
        expect(screen.getByText("content")).toBeInTheDocument();
    });

    it("applies style based on props", () => {
        const { container } = render(
            <Row gutter={8} padding={12} justify="between" align="center">
                <span>c</span>
            </Row>
        );
        const el = container.firstChild as HTMLElement;
        expect(el).toHaveClass("layout-row");
        expect(el.style.gap).toBe("8px");
        expect(el.style.padding).toMatch(/0px 12px/);
        expect(el.style.justifyContent).toBe("space-between");
        expect(el.style.alignItems).toBe("center");
    });

    it("omits gap when wrap is true", () => {
        const { container } = render(
            <Row gutter={8} wrap>
                <span>c</span>
            </Row>
        );
        expect((container.firstChild as HTMLElement).style.gap).toBe("");
    });
});

describe("Layout Col", () => {
    it("renders children with layout-col class", () => {
        render(
            <Col>
                <span>content</span>
            </Col>
        );
        expect(screen.getByText("content")).toBeInTheDocument();
    });

    it("applies styles from props", () => {
        const { container } = render(
            <Col vertical gap={6} align="center" justify="between" wrap>
                <span>c</span>
            </Col>
        );
        const el = container.firstChild as HTMLElement;
        expect(el.style.flexDirection).toBe("column");
        expect(el.style.gap).toBe("6px");
        expect(el.style.alignItems).toBe("center");
        expect(el.style.justifyContent).toBe("space-between");
    });

    it("fill sets width 100%", () => {
        const { container } = render(
            <Col fill>
                <span>c</span>
            </Col>
        );
        expect((container.firstChild as HTMLElement).style.width).toBe("100%");
    });

    it("width != auto sets flexShrink 0", () => {
        const { container } = render(
            <Col width={200}>
                <span>c</span>
            </Col>
        );
        expect((container.firstChild as HTMLElement).style.flexShrink).toBe("0");
    });
});

describe("Layout Grid", () => {
    it("renders children and gap", () => {
        const { container } = render(
            <Grid gap={10}>
                <span>c</span>
            </Grid>
        );
        expect(screen.getByText("c")).toBeInTheDocument();
        expect((container.firstChild as HTMLElement).style.gap).toBe("10px");
    });

    it("applies padding array", () => {
        const { container } = render(
            <Grid padding={[5, 10]}>
                <span>c</span>
            </Grid>
        );
        const el = container.firstChild as HTMLElement;
        expect(el.style.paddingTop).toBe("5px");
        expect(el.style.paddingLeft).toBe("10px");
    });

    it("applies vertical class", () => {
        const { container } = render(
            <Grid vertical>
                <span>c</span>
            </Grid>
        );
        expect(container.firstChild as HTMLElement).toHaveClass("vertical");
    });
});
