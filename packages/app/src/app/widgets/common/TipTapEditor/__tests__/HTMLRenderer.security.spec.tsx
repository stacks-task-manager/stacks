// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import React from "react";
import { render } from "@testing-library/react";

import { HTMLRenderer } from "app/widgets/common/TipTapEditor/HTMLRenderer";

/**
 * Rendering-safety regression for S-1: stored rich text reaches the DOM through
 * HTMLRenderer, so hostile markup must be neutralized before html-react-parser
 * sees it.
 */
describe("HTMLRenderer rendering safety", () => {
    it("renders benign formatted text", () => {
        const { container } = render(<HTMLRenderer html="<p>hello <strong>world</strong></p>" />);

        expect(container.textContent).toContain("hello world");
        expect(container.querySelector("strong")).not.toBeNull();
    });

    it("never emits script elements from stored html", () => {
        const { container } = render(
            <HTMLRenderer html="<p>ok</p><script>window.__securityProbe=1</script>" />
        );

        expect(container.querySelectorAll("script")).toHaveLength(0);
    });

    it("neutralizes javascript: and data: link targets", () => {
        const { container } = render(
            <HTMLRenderer html='<a href="javascript:window.__securityProbe=1">run</a><a href="data:text/html,&lt;b&gt;hi&lt;/b&gt;">run</a>' />
        );

        const hrefs = Array.from(container.querySelectorAll("a")).map(link => link.getAttribute("href"));
        // Sanitization removes hostile hrefs entirely; whatever survives must be inert.
        expect(hrefs.filter(href => href !== null && /javascript:|^data:/i.test(href))).toEqual([]);
    });

    it("drops hostile iframe embeds but keeps http(s) ones", () => {
        const { container } = render(
            <HTMLRenderer html='<iframe src="javascript:alert(1)"></iframe><iframe src="https://example.com/embed"></iframe>' />
        );

        // HTMLRenderer replaces surviving iframes with the Electron-style webview element.
        const webviews = Array.from(container.querySelectorAll("webview"));
        expect(webviews).toHaveLength(1);
        expect(webviews[0].getAttribute("src")).toEqual("https://example.com/embed");
    });

    it("strips event-handler attributes from rendered elements", () => {
        const { container } = render(
            <HTMLRenderer html='<p onclick="window.__securityProbe=1" onmouseover="alert(1)">text</p>' />
        );

        const paragraph = container.querySelector("p");
        expect(paragraph).not.toBeNull();
        expect(paragraph?.getAttributeNames()).toEqual([]);
    });
});
