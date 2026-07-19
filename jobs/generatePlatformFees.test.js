import test from "node:test";
import assert from "node:assert/strict";
import { buildClosedPeriodChunks } from "./generatePlatformFees.js";

test("monthly fee generation excludes the current partial month", () => {
    const chunks = buildClosedPeriodChunks(
        new Date(2026, 4, 15),
        new Date(2026, 6, 19),
        "monthly"
    );

    assert.deepEqual(chunks.map(chunk => chunk.periodLabel), ["2026-05", "2026-06"]);
    assert.equal(chunks.at(-1).periodEnd < new Date(2026, 6, 1), true);
});

test("weekly fee generation uses closed Monday-to-Sunday periods", () => {
    const chunks = buildClosedPeriodChunks(
        new Date(2026, 5, 30),
        new Date(2026, 6, 19),
        "weekly"
    );

    assert.deepEqual(chunks.map(chunk => chunk.periodLabel), ["2026-W27", "2026-W28"]);
    assert.equal(chunks.at(-1).periodEnd < new Date(2026, 6, 13), true);
});
