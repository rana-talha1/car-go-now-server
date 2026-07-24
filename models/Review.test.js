import test from "node:test";
import assert from "node:assert/strict";
import Review from "./Review.js";

test("reviews are unique per booking, type, and customer", () => {
    const uniqueIndex = Review.schema.indexes().find(
        ([fields, options]) =>
            fields.booking === 1 &&
            fields.bookingType === 1 &&
            fields.user === 1 &&
            options.unique
    );

    assert.ok(uniqueIndex);
});
