// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import { describe, expect, it } from "vitest";
import { sanitizeStoredRichHtml } from "./sanitizeRichText";
import { NewTaskSchema, TaskUpdateSchema } from "../routes/schema/task";
import { EventSchema, EventUpdateSchema } from "../routes/schema/event";
import { NewActivitySchema, CommentMutationSchema } from "../routes/schema/activities";

describe("sanitizeStoredRichHtml", () => {
    it("returns an empty string for non-string input", () => {
        expect(sanitizeStoredRichHtml(undefined)).toBe("");
        expect(sanitizeStoredRichHtml(null)).toBe("");
        expect(sanitizeStoredRichHtml(42)).toBe("");
    });

    it("drops script elements, style blocks, and event-handler attributes", () => {
        const output = sanitizeStoredRichHtml(
            '<p onclick="alert(1)">hello</p><script>alert(2)</script><style>body{}</style>'
        );
        expect(output).not.toContain("script");
        expect(output).not.toContain("style");
        expect(output).not.toContain("onclick");
        expect(output).toContain("<p>hello</p>");
    });

    it("removes javascript: and data: URLs from links", () => {
        const output = sanitizeStoredRichHtml(
            '<a href="javascript:alert(1)">x</a><a href="https://example.com">ok</a>'
        );
        expect(output).not.toContain("javascript:");
        expect(output).toContain('href="https://example.com"');
    });

    it("adds rel=noopener noreferrer to http(s) links", () => {
        const output = sanitizeStoredRichHtml('<a href="https://example.com">x</a>');
        expect(output).toContain('rel="noopener noreferrer"');
    });

    it("removes iframe embeds whose src is not http(s) or same-origin relative", () => {
        const hostile = sanitizeStoredRichHtml('<iframe src="javascript:alert(1)"></iframe>');
        expect(hostile).not.toContain("iframe");
        expect(hostile).not.toContain("javascript:");

        const dataEmbed = sanitizeStoredRichHtml(
            '<iframe src="data:text/html,<script>alert(1)</script>"></iframe>'
        );
        expect(dataEmbed).not.toContain("iframe");

        const kept = sanitizeStoredRichHtml('<iframe src="https://example.com/embed"></iframe>');
        expect(kept).toContain("<iframe");
        expect(kept).toContain('src="https://example.com/embed"');
    });

    it("keeps TipTap custom nodes needed by the renderer", () => {
        const output = sanitizeStoredRichHtml(
            '<person id="123"></person><document id="456" type="task"></document>' +
                '<attachment size="10" id="789" file="report.pdf"></attachment>' +
                '<confidential text="***"></confidential>' +
                '<div data-callout="true" data-intent="info" class="callout info">note</div>'
        );
        expect(output).toContain('<person id="123"');
        expect(output).toContain('<document id="456"');
        expect(output).toContain("<attachment");
        expect(output).toContain("<confidential");
        expect(output).toContain("data-callout");
        expect(output).toContain("data-intent");
    });

    it("strips attributes outside the per-tag allowlist", () => {
        const output = sanitizeStoredRichHtml('<person id="1" onclick="alert(1)" data-x="y"></person>');
        expect(output).toContain('id="1"');
        expect(output).not.toContain("onclick");
        expect(output).not.toContain("data-x");
    });

    it("allows raster data: images but drops svg data: images", () => {
        const png =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
        expect(sanitizeStoredRichHtml(`<img src="${png}">`)).toContain("<img");
        expect(
            sanitizeStoredRichHtml('<img src="data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=">')
        ).not.toContain("src");
    });

    it("keeps ordinary formatting markup intact", () => {
        const output = sanitizeStoredRichHtml(
            "<p><strong>bold</strong> <em>italic</em> <code>code</code></p><ul><li>item</li></ul>"
        );
        expect(output).toContain("<strong>bold</strong>");
        expect(output).toContain("<em>italic</em>");
        expect(output).toContain("<code>code</code>");
        expect(output).toContain("<li>item</li>");
    });

    it("keeps editor-uploaded images using the real preview thumbnail URL", () => {
        // The editor stores uploads via thumbnailUrl: /api/files/preview/<id>?size=large.
        const output = sanitizeStoredRichHtml(
            '<img id="img-1" src="/api/files/preview/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01?size=large" alt="board">'
        );
        expect(output).toContain('src="/api/files/preview/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01?size=large"');
        expect(output).toContain('id="img-1"');
        expect(output).not.toContain("<img>");
    });

    it("keeps file download URLs and raster data: images but drops other img sources", () => {
        expect(
            sanitizeStoredRichHtml('<img src="/api/files/download/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01">')
        ).toContain("/api/files/download/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01");
        expect(sanitizeStoredRichHtml('<img src="/etc/passwd">')).not.toContain("src");
    });

    it("round-trips a representative editor document without loss", () => {
        // Markup shaped exactly like TipTap renderHTML output for the configured
        // extensions: headings/paragraph alignment, marks, callout, task list,
        // uploaded image, resizable table, and a lowlight code block.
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

        const output = sanitizeStoredRichHtml(editorOutput);

        expect(output).toContain('style="text-align:center"');
        expect(output).toContain('<person id="user-1"');
        expect(output).toContain('<document id="doc-9"');
        expect(output).toContain('data-color="#ffcc00"');
        expect(output).toContain("background-color:#ffcc00");
        expect(output).toContain('data-callout="true"');
        expect(output).toContain('data-type="taskList"');
        expect(output).toContain('data-type="taskItem"');
        expect(output).toContain('data-checked="true"');
        expect(output).toContain('data-checked="false"');
        expect(output).toContain('<input type="checkbox" checked');
        expect(output).toContain("<label>");
        expect(output).toContain('src="/api/files/preview/3f1a7c2e-9b4d-4e8a-a1c2-0f6d5b7e9a01?size=large"');
        expect(output).toContain('id="img-1"');
        expect(output).toContain("<colgroup>");
        expect(output).toContain('style="width:200px"');
        expect(output).toContain('style="min-width:200px"');
        expect(output).toContain('colspan="2"');
        expect(output).toContain('class="language-js"');
        // Idempotent: re-sanitizing stored output must not degrade it further.
        expect(sanitizeStoredRichHtml(output)).toBe(output);
    });

    it("filters style attributes to allowlisted properties with safe values", () => {
        const output = sanitizeStoredRichHtml(
            '<p style="text-align: center; position: fixed">a</p>' +
                '<span style="color: #f00; background: url(https://evil.example/?leak)">b</span>' +
                '<p style="width: expression(alert(1))">c</p>' +
                '<p style="@import evil">d</p>'
        );
        expect(output).toContain('style="text-align:center"');
        expect(output).not.toContain("position");
        expect(output).toContain('style="color:#f00"');
        expect(output).not.toContain("evil.example");
        expect(output).not.toContain("expression");
        expect(output).not.toContain("@import");
    });

    it("keeps task-list checkboxes but drops non-checkbox input elements", () => {
        const output = sanitizeStoredRichHtml(
            '<input type="text" name="hack"><input type="image" src="https://evil.example/x">' +
                '<ul data-type="taskList"><li data-type="taskItem">' +
                '<label><input type="checkbox"><span></span></label><div><p>t</p></div></li></ul>'
        );
        expect(output).not.toContain('type="text"');
        expect(output).not.toContain('name="hack"');
        expect(output).not.toContain('type="image"');
        expect(output).toContain("<label>");
        expect(output).toContain('<input type="checkbox"');
    });
});

describe("rich-text write-boundary schemas", () => {
    it("sanitizes task descriptions on create and update", () => {
        const hostile = '<p onclick="alert(1)">hi</p><script>alert(2)</script>';
        const created = NewTaskSchema.parse({
            task: {
                title: "t",
                description: hostile,
                project: "11111111-1111-4111-8111-111111111111",
                stack: "22222222-2222-4222-8222-222222222222",
            },
        });
        expect(created.task.description).not.toContain("script");
        expect(created.task.description).not.toContain("onclick");

        const updated = TaskUpdateSchema.parse({ description: hostile });
        expect(updated.description).not.toContain("script");
        expect(updated.description).not.toContain("onclick");
    });

    it("sanitizes event descriptions on create and update, preserving null", () => {
        const start = "2026-01-01T10:00:00.000Z";
        const end = "2026-01-01T11:00:00.000Z";
        const created = EventSchema.parse({
            title: "e",
            description: '<img src="x" onerror="alert(1)">',
            start,
            end,
        });
        expect(created.description).not.toContain("onerror");

        const updated = EventUpdateSchema.parse({ description: null });
        expect(updated.description).toBeNull();
    });

    it("sanitizes activity/comment content", () => {
        const created = NewActivitySchema.parse({
            resourceId: "11111111-1111-4111-8111-111111111111",
            resourceType: "task",
            type: "message",
            content: '<a href="javascript:alert(1)">x</a>',
        });
        expect(created.content).not.toContain("javascript:");

        const updated = CommentMutationSchema.parse({
            resourceId: "11111111-1111-4111-8111-111111111111",
            content: "<script>alert(1)</script>ok",
        });
        expect(updated.content).not.toContain("script");
        expect(updated.content).toContain("ok");
    });
});
