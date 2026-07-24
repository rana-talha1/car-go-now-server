import test from "node:test";
import assert from "node:assert/strict";
import {
    PAYMENT_PROOF_TTL_MS,
    expireStalePaymentProofBookings,
    getBookingAvailabilityFilter,
    getBookingOverlapFilter,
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

test("booking overlap includes both boundary dates", () => {
    const filter = getBookingOverlapFilter({
        startField: "pickupDate",
        endField: "returnDate",
        start: "2026-08-10",
        end: "2026-08-12"
    });

    assert.deepEqual(filter.status.$nin, ["rejected", "cancelled"]);
    assert.equal(filter.pickupDate.$lte.toISOString(), "2026-08-12T00:00:00.000Z");
    assert.equal(filter.returnDate.$gte.toISOString(), "2026-08-10T00:00:00.000Z");
});

test("availability filter can return every future range", () => {
    const now = new Date("2026-08-01T12:00:00.000Z");
    const filter = getBookingAvailabilityFilter({
        startField: "startDate",
        endField: "endDate",
        start: "2026-08-10",
        now
    });

    assert.equal(filter.startDate, undefined);
    assert.equal(filter.endDate.$gte.toISOString(), "2026-08-10T00:00:00.000Z");
    assert.equal(filter.$or[0].status.$ne, "awaiting_payment_proof");
    assert.equal(filter.$or[1].status, "awaiting_payment_proof");
    assert.equal(filter.$or[1].$or[0].paymentProofExpiresAt.$gt, now);
});
