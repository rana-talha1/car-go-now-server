import test from "node:test";
import assert from "node:assert/strict";
import {
    PAYMENT_PROOF_TTL_MS,
    expireStalePaymentProofBookings,
    getPaymentProofExpiry
} from "./bookingAvailability.js";

test("prepaid reservations expire after 30 minutes", async () => {
    const now = new Date("2026-07-19T10:00:00.000Z");
    assert.equal(
        getPaymentProofExpiry(now).getTime() - now.getTime(),
        PAYMENT_PROOF_TTL_MS
    );

    let filter;
    await expireStalePaymentProofBookings(
        {
            updateMany: async value => {
                filter = value;
            }
        },
        { car: "car-id" },
        now
    );

    assert.equal(filter.car, "car-id");
    assert.equal(filter.status, "awaiting_payment_proof");
    assert.equal(filter.$nor.length, 2);
});
