import { randomUUID } from "crypto";

export const PAYMENT_PROOF_TTL_MS = 30 * 60 * 1000;

export const getPaymentProofExpiry = (now = new Date()) =>
    new Date(now.getTime() + PAYMENT_PROOF_TTL_MS);

export const getActivePaymentProofFilter = (now = new Date()) => ({
    $or: [
        { paymentProofExpiresAt: { $gt: now } },
        {
            paymentProofExpiresAt: null,
            createdAt: { $gt: new Date(now.getTime() - PAYMENT_PROOF_TTL_MS) }
        }
    ]
});

export const expireStalePaymentProofBookings = (Model, scope, now = new Date()) =>
    Model.updateMany(
        {
            ...scope,
            status: "awaiting_payment_proof",
            $nor: getActivePaymentProofFilter(now).$or
        },
        { $set: { status: "cancelled" } }
    );

export const getBookingOverlapFilter = ({
    startField,
    endField,
    start,
    end
}) => {
    const filter = {
        status: { $nin: ["rejected", "cancelled"] },
        [endField]: { $gte: new Date(start) }
    };
    if (end) filter[startField] = { $lte: new Date(end) };
    return filter;
};

export const getBookingAvailabilityFilter = options => ({
    ...getBookingOverlapFilter(options),
    $or: [
        { status: { $ne: "awaiting_payment_proof" } },
        {
            status: "awaiting_payment_proof",
            ...getActivePaymentProofFilter(options.now)
        }
    ]
});

export const acquireBookingLock = async (Model, resourceId, now = new Date()) => {
    const token = randomUUID();
    // ponytail: 30-second lease; use unique booking-slot rows if creation can exceed this window.
    const expiresAt = new Date(now.getTime() + 30_000);
    const resource = await Model.findOneAndUpdate(
        {
            _id: resourceId,
            $or: [
                { bookingLock: null },
                { "bookingLock.expiresAt": { $lte: now } }
            ]
        },
        { $set: { bookingLock: { token, expiresAt } } },
        { new: true }
    );

    return resource ? { resource, token } : null;
};

export const releaseBookingLock = (Model, resourceId, token) =>
    Model.updateOne(
        { _id: resourceId, "bookingLock.token": token },
        { $set: { bookingLock: null } }
    );
