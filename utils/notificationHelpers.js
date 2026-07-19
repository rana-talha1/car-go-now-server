import { createNotification } from "../controllers/notificationController.js";

export const notifyBookingConfirmed = async (booking, entityType, carOrDriver) => {
    const entityName = entityType === "car_booking" 
        ? `${carOrDriver.brand} ${carOrDriver.model}`
        : carOrDriver.name;

    await createNotification({
        userId: booking.user?._id || booking.user,
        title: "Booking Confirmed",
        body: `Your booking for ${entityName} has been confirmed`,
        type: "booking_confirmed",
        entityType,
        entityId: booking._id.toString()
    });
};

export const notifyBookingRejected = async (booking, entityType, carOrDriver, reason) => {
    const entityName = entityType === "car_booking" 
        ? `${carOrDriver.brand} ${carOrDriver.model}`
        : carOrDriver.name;

    await createNotification({
        userId: booking.user?._id || booking.user,
        title: "Booking Rejected",
        body: `Your booking for ${entityName} was rejected. Reason: ${reason}`,
        type: "booking_rejected",
        entityType,
        entityId: booking._id.toString()
    });
};

export const notifyBookingRequestReceived = async (ownerId, bookingId, entityType, customerName, carOrDriver) => {
    const entityName = entityType === "car_booking" 
        ? `${carOrDriver.brand} ${carOrDriver.model}`
        : "your services";

    await createNotification({
        userId: ownerId,
        title: "New Booking Request",
        body: `${customerName} has requested to book ${entityName}`,
        type: "booking_request_received",
        entityType,
        entityId: bookingId.toString()
    });
};

export const notifyPaymentProofReceived = async (ownerId, bookingId, entityType, customerName) => {
    await createNotification({
        userId: ownerId,
        title: "Payment Proof Uploaded",
        body: `${customerName} has uploaded payment proof for their booking`,
        type: "payment_proof_received",
        entityType,
        entityId: bookingId.toString()
    });
};

export const notifyPaymentVerified = async (customerId, bookingId, entityType, recipientId = null) => {
    await createNotification({
        userId: customerId,
        title: "Payment Verified",
        body: "Your payment has been verified by admin",
        type: "payment_verified",
        entityType,
        entityId: bookingId.toString()
    });

    if (recipientId) {
        await createNotification({
            userId: recipientId,
            title: "Booking Payment Verified",
            body: "The customer's prepaid booking payment has been verified",
            type: "payment_verified",
            entityType,
            entityId: bookingId.toString()
        });
    }
};

export const notifyDriverAssigned = async (customerId, bookingId, driverName) => {
    await createNotification({
        userId: customerId,
        title: "Driver Assigned",
        body: `${driverName} has been assigned to your booking`,
        type: "driver_assigned",
        entityType: "car_booking",
        entityId: bookingId.toString()
    });
};

export const notifyAccountApproved = async (userId, accountType) => {
    await createNotification({
        userId,
        title: "Account Approved",
        body: `Your ${accountType} account has been approved and is now active`,
        type: "account_approved",
        entityType: accountType === "business" ? "business" : "independent_driver",
        entityId: userId.toString()
    });
};

export const notifyAccountRejected = async (userId, accountType, reason) => {
    await createNotification({
        userId,
        title: "Account Rejected",
        body: `Your ${accountType} account was rejected. Reason: ${reason}`,
        type: "account_rejected",
        entityType: accountType === "business" ? "business" : "independent_driver",
        entityId: userId.toString()
    });
};

export const notifyAccountBlocked = async (userId, accountType) => {
    await createNotification({
        userId,
        title: "Account Blocked",
        body: `Your ${accountType} account has been blocked by admin`,
        type: "account_blocked",
        entityType: accountType === "business" ? "business" : "independent_driver",
        entityId: userId.toString()
    });
};

export const notifyAccountUnblocked = async (userId, accountType) => {
    await createNotification({
        userId,
        title: "Account Unblocked",
        body: `Your ${accountType} account has been unblocked`,
        type: "account_unblocked",
        entityType: accountType === "business" ? "business" : "independent_driver",
        entityId: userId.toString()
    });
};

export const notifyLicenseApproved = async (userId, entityType = "user", entityId = userId) => {
    await createNotification({
        userId,
        title: "License Approved",
        body: "Your driving license has been verified and approved",
        type: "license_approved",
        entityType,
        entityId: entityId.toString()
    });
};

export const notifyLicenseRejected = async (userId, reason, entityType = "user", entityId = userId) => {
    await createNotification({
        userId,
        title: "License Rejected",
        body: `Your driving license was rejected. Reason: ${reason}`,
        type: "license_rejected",
        entityType,
        entityId: entityId.toString()
    });
};

export const notifyCarApproved = async (ownerId, carId, carName) => {
    await createNotification({
        userId: ownerId,
        title: "Car Approved",
        body: `Your car listing for ${carName} has been approved`,
        type: "car_approved",
        entityType: "car",
        entityId: carId.toString()
    });
};

export const notifyCarRejected = async (ownerId, carId, carName, reason) => {
    await createNotification({
        userId: ownerId,
        title: "Car Rejected",
        body: `Your car listing for ${carName} was rejected. Reason: ${reason}`,
        type: "car_rejected",
        entityType: "car",
        entityId: carId.toString()
    });
};

export const notifyFeeDue = async (userId, feeId, amount, period, entityType) => {
    await createNotification({
        userId,
        title: "Platform Fee Due",
        body: `Your platform fee of $${amount} for ${period} is now due`,
        type: "fee_due",
        entityType: "platform_fee",
        entityId: feeId.toString()
    });
};

export const notifyFeeVerified = async (userId, feeId, amount, period) => {
    await createNotification({
        userId,
        title: "Fee Payment Verified",
        body: `Your platform fee payment of $${amount} for ${period} has been verified`,
        type: "fee_verified",
        entityType: "platform_fee",
        entityId: feeId.toString()
    });
};
