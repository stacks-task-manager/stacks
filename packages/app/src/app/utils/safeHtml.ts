// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
import DOMPurify from "dompurify";

/** One parser-backed allowlist shared by every rich-HTML sink in the app. */
const ALLOWED_TAGS = [
    "p",
    "br",
    "hr",
    "span",
    "div",
    "a",
    "strong",
    "b",
    "i",
    "em",
    "u",
    "s",
    "del",
    "ins",
    "mark",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "sup",
    "sub",
    "small",
    "img",
];
const ALLOWED_ATTR = [
    "href",
    "src",
    "alt",
    "title",
    "colspan",
    "rowspan",
    "start",
    "width",
    "height",
    "target",
    "rel",
];

/** https/http/mailto/tel and scheme-less or relative values; every other scheme is rejected. */
const ALLOWED_URI = /^(?:https?:|mailto:|tel:|[#./]|(?![a-z][a-z0-9+.-]*:)[\s\S]*$)/i;

/** data: is only usable as raster pixels - svg+xml can run script inside an <img>. */
const SAFE_DATA_URI = /^data:image\/(?:png|jpe?g|gif|webp)[;,]/i;

/**
 * Inline styles stored TipTap content legitimately uses (formatting tools and
 * table geometry). Mirrors the server write-boundary filter: DOMPurify does not
 * validate CSS values, so declarations survive only when both the property and
 * the value pass these checks; url()/expression()/@-imports never survive.
 */
const STYLE_PROPERTIES = new Set([
    "color",
    "background-color",
    "font-size",
    "font-family",
    "text-align",
    "width",
    "min-width",
]);

function isSafeStyleValue(value: string): boolean {
    if (/url\(|expression|javascript|@|\/\*|\\|[<>]/i.test(value)) return false;
    return /^[a-z0-9#%.,()\s'"_-]+$/i.test(value);
}

/** Keeps only allowlisted declarations with safe values; returns "" when nothing survives. */
function filterStyleAttributes(style: string): string {
    const kept: string[] = [];
    for (const declaration of style.split(";")) {
        const separator = declaration.indexOf(":");
        if (separator < 0) continue;
        const property = declaration.slice(0, separator).trim().toLowerCase();
        const value = declaration.slice(separator + 1).trim();
        if (!STYLE_PROPERTIES.has(property) || !isSafeStyleValue(value)) continue;
        kept.push(`${property}: ${value}`);
    }
    return kept.join("; ");
}

DOMPurify.addHook("afterSanitizeAttributes", currentNode => {
    const tagName = currentNode.tagName;

    const style = currentNode.getAttribute("style");
    if (style !== null) {
        const filtered = filterStyleAttributes(style);
        if (filtered) currentNode.setAttribute("style", filtered);
        else currentNode.removeAttribute("style");
    }

    if (tagName === "A") {
        const href = currentNode.getAttribute("href");
        if (href && /^https?:/i.test(href)) currentNode.setAttribute("rel", "noopener noreferrer");
        return;
    }

    if (tagName === "IFRAME") {
        const src = currentNode.getAttribute("src");
        if (!src || !/^(?:https?:\/\/|\/(?!\/))/i.test(src)) currentNode.remove();
        return;
    }

    if (tagName === "INPUT") {
        // Task lists are the only legitimate input source; drop anything else.
        if (currentNode.getAttribute("type") !== "checkbox") currentNode.remove();
        return;
    }

    if (tagName !== "IMG") return;

    const src = currentNode.getAttribute("src");
    if (src && /^data:/i.test(src) && !SAFE_DATA_URI.test(src)) currentNode.removeAttribute("src");
    const parent = currentNode.parentNode;
    if (!currentNode.getAttribute("src") && parent) parent.removeChild(currentNode);
});

const SANITIZE_CONFIG = {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP: ALLOWED_URI,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
};

/** Sanitize stored rich HTML (announcements, changelogs, markdown) before it reaches the DOM. */
export function sanitizeRichHtml(html: string) {
    return DOMPurify.sanitize(html, SANITIZE_CONFIG);
}

/**
 * TipTap node vocabulary that stored rich text legitimately contains. DOMPurify
 * drops unknown tags/attributes by default, so the editor's custom nodes must be
 * re-allowed here; HTMLRenderer maps them to React components or embeds. The
 * table and task-list vocabulary mirrors the server write-boundary allowlist so
 * editor output survives storage and rendering unchanged.
 */
const TIPTAP_ADD_TAGS = [
    "person",
    "document",
    "attachment",
    "confidential",
    "iframe",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "td",
    "th",
    "colgroup",
    "col",
    "label",
    "input",
];
const TIPTAP_ADD_ATTR = [
    "id",
    "type",
    "size",
    "file",
    "text",
    "src",
    "height",
    "width",
    "align",
    "class",
    "checked",
    "style",
    "data-callout",
    "data-intent",
    "data-color",
    "data-type",
    "data-checked",
];

const TIPTAP_SANITIZE_CONFIG = {
    ...SANITIZE_CONFIG,
    ADD_TAGS: TIPTAP_ADD_TAGS,
    ADD_ATTR: TIPTAP_ADD_ATTR,
};

/**
 * Sanitize stored TipTap rich text before rendering. Keeps the editor's custom
 * nodes (mentions, attachments, callouts, embeds) while dropping scripts,
 * event handlers, and non-http(s) embed/link sources.
 */
export function sanitizeTipTapHtml(html: string) {
    return DOMPurify.sanitize(html, TIPTAP_SANITIZE_CONFIG);
}
