// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { sanitizeRichHtml, sanitizeTipTapHtml } from "app/utils/safeHtml";

/** Parse sanitized markup back into DOM nodes so assertions inspect structure, not strings. */
function render(html: string) {
    const container = document.createElement("div");
    container.innerHTML = html;
    return container;
}

function attributeNames(container: HTMLElement) {
    const names: string[] = [];
    container.querySelectorAll("*").forEach(element => {
        names.push(...element.getAttributeNames());
    });
    return names;
}

describe("sanitizeRichHtml", () => {
    it("keeps the formatting announcements and changelogs rely on", () => {
        const container = render(
            sanitizeRichHtml(
                "<p>Shipped <strong>this</strong> <em>week</em></p>" +
                    "<ul><li>one</li></ul><h2>Notes</h2><br/>" +
                    '<a href="https://getstacksapp.com/changelog">changelog</a>'
            )
        );

        for (const selector of ["p", "strong", "em", "ul", "li", "h2", "br"]) {
            expect(container.querySelectorAll(selector)).toHaveLength(1);
        }
        expect(container.querySelector("a")?.getAttribute("href")).toEqual(
            "https://getstacksapp.com/changelog"
        );
    });

    it("drops executable, embedded and layout elements", () => {
        const container = render(
            sanitizeRichHtml(
                "<script>alert(1)</script>" +
                    "<style>body{color:red}</style>" +
                    '<iframe src="https://getstacksapp.com"></iframe>' +
                    "<svg><circle/></svg>" +
                    "<form><input type='text'/></form>" +
                    "<video><source src=x/></video>"
            )
        );

        for (const selector of ["script", "style", "iframe", "svg", "form", "input", "video"]) {
            expect(container.querySelectorAll(selector)).toHaveLength(0);
        }
    });

    it("removes event handlers, style attributes and identifier attributes", () => {
        const container = render(
            sanitizeRichHtml(
                '<div class="padded" style="color:red" onclick="alert(1)" id="x" data-x="1">' +
                    '<span style="font-weight:900">kept text</span></div>'
            )
        );

        expect(container.textContent).toEqual("kept text");
        expect(attributeNames(container)).toEqual([]);
    });

    it("rejects executable URL schemes including mixed case and encoded variants", () => {
        const container = render(
            sanitizeRichHtml(
                '<a href="javascript:window.__securityProbe=1()">run</a>' +
                    '<a href="JaVaScRiPt:alert(1)">run</a>' +
                    '<a href="&#106;avascript:alert(1)">run</a>' +
                    '<a href="data:text/html,<b>hi</b>">run</a>' +
                    '<a href="vbscript:MsgBox(1)">run</a>' +
                    '<img src="javascript:alert(1)"/>'
            )
        );

        expect(Array.from(container.querySelectorAll("a")).map(link => link.getAttribute("href"))).toEqual(
            new Array(5).fill(null)
        );
        expect(container.querySelectorAll("img")).toHaveLength(0);
    });

    it("permits relative, fragment and protocol links", () => {
        const container = render(
            sanitizeRichHtml(
                '<a href="/app/settings">rel</a><a href="#top">frag</a><a href="./notes">rel</a>' +
                    '<a href="mailto:team@example.com">mail</a><a href="tel:+123">tel</a>' +
                    '<a href="http://getstacksapp.com">plain</a>'
            )
        );

        expect(Array.from(container.querySelectorAll("a")).map(link => link.getAttribute("href"))).toEqual([
            "/app/settings",
            "#top",
            "./notes",
            "mailto:team@example.com",
            "tel:+123",
            "http://getstacksapp.com",
        ]);
    });

    it("marks external links as unopener-safe", () => {
        const container = render(
            sanitizeRichHtml('<a href="https://getstacksapp.com/dev-program/">open</a>')
        );

        expect(container.querySelector("a")?.getAttribute("rel")).toEqual("noopener noreferrer");
    });

    it("keeps image text inert and drops the event handler", () => {
        const container = render(sanitizeRichHtml('<img src=x onerror="window.__securityProbe=1">'));

        expect(container.querySelectorAll("img")).toHaveLength(1);
        expect(container.querySelector("img")?.getAttributeNames()).toEqual(["src"]);
    });

    it("survives malformed and attribute-breaking input", () => {
        const container = render(sanitizeRichHtml(`<p>unclosed <em>bold <a href='a"onmouseover="x'>t</a>`));

        expect(container.textContent).toContain("unclosed");
        expect(attributeNames(container).filter(name => name.startsWith("on"))).toEqual([]);
    });
});

describe("sanitizeTipTapHtml", () => {
    it("keeps the TipTap custom nodes HTMLRenderer maps to components", () => {
        const container = render(
            sanitizeTipTapHtml(
                '<person id="p1"></person><document id="d1" type="task"></document>' +
                    '<attachment size="10" id="a1" file="report.pdf"></attachment>' +
                    '<confidential text="***"></confidential>' +
                    '<div data-callout="true" data-intent="info" class="callout info">note</div>'
            )
        );

        expect(container.querySelectorAll("person")).toHaveLength(1);
        expect(container.querySelector("person")?.getAttribute("id")).toEqual("p1");
        expect(container.querySelector("document")?.getAttribute("type")).toEqual("task");
        expect(container.querySelectorAll("attachment")).toHaveLength(1);
        expect(container.querySelectorAll("confidential")).toHaveLength(1);
        expect(container.querySelector("div")?.getAttribute("data-intent")).toEqual("info");
    });

    it("keeps http(s) embeds and image sizing attributes", () => {
        const container = render(
            sanitizeTipTapHtml(
                '<iframe src="https://example.com/embed" height="200"></iframe>' +
                    '<img src="https://example.com/a.png" align="left" width="300" alt="a">'
            )
        );

        expect(container.querySelector("iframe")?.getAttribute("src")).toEqual("https://example.com/embed");
        const image = container.querySelector("img");
        expect(image?.getAttribute("align")).toEqual("left");
        expect(image?.getAttribute("width")).toEqual("300");
    });

    it("drops embeds and images with hostile sources", () => {
        const container = render(
            sanitizeTipTapHtml(
                '<iframe src="javascript:alert(1)"></iframe>' +
                    '<iframe src="data:text/html,<script>alert(1)</script>"></iframe>' +
                    '<img src="javascript:alert(1)">' +
                    '<img src="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=">'
            )
        );

        expect(container.querySelectorAll("iframe")).toHaveLength(0);
        expect(container.querySelectorAll("img")).toHaveLength(0);
    });

    it("drops scripts, event handlers, and non-allowlisted attributes on TipTap nodes", () => {
        const container = render(
            sanitizeTipTapHtml(
                "<script>window.__securityProbe=1</script>" +
                    '<person id="p1" onclick="alert(1)" data-x="y"></person>' +
                    '<p onmouseover="alert(1)">text</p>'
            )
        );

        expect(container.querySelectorAll("script")).toHaveLength(0);
        expect(container.querySelector("person")?.getAttributeNames()).toEqual(["id"]);
        expect(container.querySelector("p")?.getAttributeNames()).toEqual([]);
    });

    it("round-trips a representative editor document without loss", () => {
        // Markup shaped exactly like TipTap renderHTML output for the configured
        // extensions: table + colgroup geometry, uploaded-image preview URL,
        // mentions, callout, task list, and formatting styles.
        const editorOutput =
            '<h2 style="text-align: center">Sprint plan</h2>' +
            '<p>Review with <person id="user-1"></person> and ' +
            '<document id="doc-9" type="task"></document></p>' +
            '<p><span style="color: #ff0000">report</span> and ' +
            '<mark data-color="#ffcc00" style="background-color: #ffcc00; color: inherit">slides</mark></p>' +
            '<div data-callout="true" data-intent="warning" class="callout warning"><p>Careful</p></div>' +
            '<ul data-type="taskList"><li data-type="taskItem" data-checked="true">' +
            '<label><input type="checkbox" checked><span></span></label><div><p>Draft agenda</p></div></li>' +
            '<li data-type="taskItem" data-checked="false">' +
            '<label><input type="checkbox"><span></span></label><div><p>Send notes</p></div></li></ul>' +
            '<img id="img-1" src="/api/files/preview/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01?size=large" alt="board" width="300">' +
            '<table style="width: 400px"><colgroup><col style="width: 200px"><col style="min-width: 200px"></colgroup>' +
            '<tbody><tr><th style="text-align: center">Item</th><th>Owner</th></tr>' +
            '<tr><td style="text-align: right" colspan="2">Budget</td></tr></tbody></table>' +
            '<pre><code class="language-js">const x = 1;</code></pre>';

        const container = render(sanitizeTipTapHtml(editorOutput));

        // Tables keep their structure, geometry, alignment, and spans.
        const table = container.querySelector("table");
        expect(table).not.toBeNull();
        expect(table?.getAttribute("style")).toContain("width: 400px");
        expect(container.querySelectorAll("colgroup col")).toHaveLength(2);
        expect(container.querySelector("col")?.getAttribute("style")).toContain("width: 200px");
        expect(container.querySelectorAll("colgroup col")[1]?.getAttribute("style")).toContain(
            "min-width: 200px"
        );
        expect(container.querySelector("th")?.getAttribute("style")).toContain("text-align: center");
        expect(container.querySelector("td")?.getAttribute("colspan")).toEqual("2");

        // Uploaded images keep their same-origin preview URL and delete-flow id.
        const image = container.querySelector("img");
        expect(image?.getAttribute("src")).toEqual(
            "/api/files/preview/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01?size=large"
        );
        expect(image?.getAttribute("id")).toEqual("img-1");
        expect(image?.getAttribute("width")).toEqual("300");

        // Mentions, callouts, and highlight marks survive.
        expect(container.querySelector("person")?.getAttribute("id")).toEqual("user-1");
        expect(container.querySelector("document")?.getAttribute("type")).toEqual("task");
        expect(container.querySelector(".callout")?.getAttribute("data-intent")).toEqual("warning");
        expect(container.querySelector("mark")?.getAttribute("data-color")).toEqual("#ffcc00");
        expect(container.querySelector("mark")?.getAttribute("style")).toContain("background-color");

        // Checklists keep their checkbox structure and state.
        expect(container.querySelector('ul[data-type="taskList"]')).not.toBeNull();
        const items = container.querySelectorAll('li[data-type="taskItem"]');
        expect(items).toHaveLength(2);
        expect(items[0]?.getAttribute("data-checked")).toEqual("true");
        expect(items[1]?.getAttribute("data-checked")).toEqual("false");
        expect(container.querySelectorAll("label")).toHaveLength(2);
        const checkboxes = container.querySelectorAll('input[type="checkbox"]');
        expect(checkboxes).toHaveLength(2);
        expect((checkboxes[0] as HTMLInputElement).checked).toBe(true);
        expect((checkboxes[1] as HTMLInputElement).checked).toBe(false);

        // Formatting styles survive the restrictive property filter.
        expect(container.querySelector("h2")?.getAttribute("style")).toContain("text-align: center");
        expect(container.querySelector("span")?.getAttribute("style")).toContain("color: #ff0000");
        expect(container.querySelector("code")?.getAttribute("class")).toEqual("language-js");
    });

    it("filters hostile CSS values and non-checkbox inputs", () => {
        const container = render(
            sanitizeTipTapHtml(
                '<p style="text-align: center; position: fixed">a</p>' +
                    '<span style="color: #f00; background: url(https://evil.example/?leak)">b</span>' +
                    '<p style="width: expression(alert(1))">c</p>' +
                    '<input type="text" name="hack"><input type="image" src="https://evil.example/x">' +
                    '<input type="checkbox" checked>'
            )
        );

        expect(container.querySelector("p")?.getAttribute("style")).toEqual("text-align: center");
        expect(container.querySelector("span")?.getAttribute("style")).toEqual("color: #f00");
        expect(container.innerHTML).not.toContain("evil.example");
        expect(container.innerHTML).not.toContain("expression");
        expect(container.querySelectorAll("input")).toHaveLength(1);
        expect(container.querySelector("input")?.getAttribute("type")).toEqual("checkbox");
    });
});
