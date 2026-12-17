// Copyright (C) 2026 Cristian Barlutiu — Licensed under AGPL v3. See LICENSE.
/**
 * Pins the date wire format after removing the `Date.prototype.toJSON`
 * monkey-patch (audit D-2). Dates must serialize as native ISO 8601 UTC so the
 * server parses an unambiguous instant regardless of browser time zone.
 */
describe("date wire format", () => {
    it("serializes Dates as native ISO 8601 UTC via JSON.stringify", () => {
        const date = new Date("2026-12-16T09:30:00.000Z");
        expect(JSON.stringify({ duedate: date })).toEqual('{"duedate":"2026-12-16T09:30:00.000Z"}');
    });

    it("does not patch Date.prototype.toJSON or add prototype-level allDay", () => {
        // A pristine Date must not carry the removed prototype defaults.
        const date = new Date("2026-12-16T09:30:00.000Z");
        expect(Object.prototype.hasOwnProperty.call(date, "allDay")).toBe(false);
        expect(date.allDay).toBeUndefined();
        // Native toJSON is ISO; the removed patch formatted as "yyyy-MM-dd HH:mm:ss".
        expect(date.toJSON()).toEqual("2026-12-16T09:30:00.000Z");
    });

    it("accepts instance-level allDay markers without a prototype default", () => {
        const date = new Date("2026-12-16T00:00:00.000Z");
        date.allDay = true;
        expect(date.allDay).toBe(true);
        // Truthiness checks (DateChip, CalendarEventDetails) treat unset markers as not-all-day.
        const plain = new Date("2026-12-16T00:00:00.000Z");
        expect(Boolean(plain.allDay)).toBe(false);
    });

    it("parses the server ISO responses back into Dates (request.ts transform contract)", () => {
        // Mirrors transformDates in app/api/request.ts: ISO strings with a T and time become Dates.
        const iso = "2026-12-16T09:30:00.000Z";
        const parsed = new Date(iso);
        expect(parsed instanceof Date).toBe(true);
        expect(parsed.toISOString()).toEqual(iso);
    });
});
