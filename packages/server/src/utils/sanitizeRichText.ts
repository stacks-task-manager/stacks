// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Write-boundary sanitizer for stored rich text (task descriptions, comments,
 * calendar event descriptions).
 *
 * The TipTap editor is the primary writer, but any client (API, mobile, AI
 * tools, imports) can store markup that other users' browsers later render.
 * This allowlist mirrors the TipTap node vocabulary plus the shared formatting
 * tags, so legitimate editor output survives while scripts, hostile embeds,
 * and unsafe URL schemes are stripped before persistence.
 */
import sanitizeHtml from "sanitize-html";

const ALLOWED_TAGS = [
    "a",
    "attachment",
    "blockquote",
    "br",
    "code",
    "col",
    "colgroup",
    "confidential",
    "del",
    "div",
    "document",
    "em",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "hr",
    "i",
    "iframe",
    "img",
    "input",
    "ins",
    "label",
    "li",
    "mark",
    "ol",
    "p",
    "person",
    "pre",
    "s",
    "small",
    "span",
    "strong",
    "sub",
    "sup",
    "table",
    "tbody",
    "td",
    "tfoot",
    "th",
    "thead",
    "tr",
    "u",
    "ul",
];

/** http(s), mailto, tel, fragment, and same-origin relative values; `//host` is rejected. */
function safeLink(value: string): boolean {
    return /^(?:https?:|mailto:|tel:|#|\/(?!\/))/i.test(value.trim());
}

/**
 * http(s), Stacks file preview/download URLs (the editor's image upload stores
 * `/api/files/preview/<id>` thumbnails), app-relative asset paths, or raster
 * data: pixels (svg+xml can run script inside <img>).
 */
function safeImage(value: string): boolean {
    const src = value.trim();
    return (
        /^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(src) ||
        /^(?:https?:\/\/|\/api\/files\/(?:preview|download)\/|\/(?:static|assets|export)\/|assets\/)/i.test(
            src
        )
    );
}

/** Embeds are only acceptable over http(s) or a same-origin relative path. */
function safeEmbed(value: string): boolean {
    return /^(?:https?:\/\/|\/(?!\/))/i.test(value.trim());
}

function boundedSpan(value: string | undefined): string {
    return String(Math.min(20, Math.max(1, Number.parseInt(value ?? "", 10) || 1)));
}

/**
 * Inline styles the editor's formatting tools and tables legitimately emit
 * (text color/highlight, font style, alignment, table geometry). sanitize-html
 * does not parse CSS, so declarations are kept only when both the property and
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

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
    a: ["href", "title", "rel"],
    img: ["src", "alt", "title", "align", "width", "id"],
    iframe: ["src", "height"],
    person: ["id"],
    document: ["id", "type"],
    attachment: ["size", "id", "file"],
    confidential: ["text"],
    div: ["data-callout", "data-intent", "class"],
    ul: ["data-type"],
    li: ["data-type", "data-checked"],
    input: ["type", "checked"],
    label: [],
    code: ["class"],
    mark: ["data-color", "style"],
    table: ["style"],
    col: ["style"],
    td: ["colspan", "rowspan", "style"],
    th: ["colspan", "rowspan", "style"],
    span: ["style"],
    p: ["style"],
    h1: ["style"],
    h2: ["style"],
    h3: ["style"],
    h4: ["style"],
    h5: ["style"],
    h6: ["style"],
};

/**
 * Sanitizes stored rich HTML at the write boundary. Non-string input yields an
 * empty string; callers schema-type the field before persistence.
 */
export function sanitizeStoredRichHtml(input: unknown): string {
    if (typeof input !== "string") return "";
    return sanitizeHtml(input, {
        allowedTags: ALLOWED_TAGS,
        allowedAttributes: ALLOWED_ATTRIBUTES,
        disallowedTagsMode: "discard",
        allowedSchemes: ["http", "https", "mailto", "tel"],
        transformTags: {
            "*": (tagName, attributes) => {
                if (typeof attributes.style === "string") {
                    const style = filterStyleAttributes(attributes.style);
                    if (style) attributes.style = style;
                    else delete attributes.style;
                }
                return { tagName, attribs: attributes };
            },
            a: (_tagName, attributes) => {
                if (!safeLink(attributes.href ?? "")) delete attributes.href;
                if (/^https?:/i.test(attributes.href ?? "")) attributes.rel = "noopener noreferrer";
                return { tagName: "a", attribs: attributes };
            },
            img: (_tagName, attributes) => {
                if (!safeImage(attributes.src ?? "")) delete attributes.src;
                return { tagName: "img", attribs: attributes };
            },
            iframe: (_tagName, attributes) => {
                if (!safeEmbed(attributes.src ?? "")) return { tagName: "span", attribs: {} };
                return { tagName: "iframe", attribs: attributes };
            },
            input: (_tagName, attributes) => {
                // Task lists are the only legitimate input source; drop anything else.
                if (String(attributes.type ?? "").toLowerCase() !== "checkbox") {
                    return { tagName: "", attribs: {} };
                }
                return {
                    tagName: "input",
                    attribs: {
                        type: "checkbox",
                        ...(attributes.checked !== undefined ? { checked: "" } : {}),
                    },
                };
            },
            code: (_tagName, attributes) => {
                // CodeBlockLowlight only emits language-* highlight classes.
                const language = typeof attributes.class === "string" ? attributes.class.trim() : "";
                const attribs: { [key: string]: string } = {};
                if (/^language-[a-z0-9_+-]+$/i.test(language)) attribs.class = language;
                return { tagName: "code", attribs };
            },
            td: (_tagName, attributes) => ({
                tagName: "td",
                attribs: {
                    ...(attributes.colspan ? { colspan: boundedSpan(attributes.colspan) } : {}),
                    ...(attributes.rowspan ? { rowspan: boundedSpan(attributes.rowspan) } : {}),
                    ...(attributes.style ? { style: attributes.style } : {}),
                },
            }),
            th: (_tagName, attributes) => ({
                tagName: "th",
                attribs: {
                    ...(attributes.colspan ? { colspan: boundedSpan(attributes.colspan) } : {}),
                    ...(attributes.rowspan ? { rowspan: boundedSpan(attributes.rowspan) } : {}),
                    ...(attributes.style ? { style: attributes.style } : {}),
                },
            }),
        },
    });
}
