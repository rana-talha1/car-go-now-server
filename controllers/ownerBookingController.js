import CarBooking from "../models/CarBooking.js";
import Business from "../models/Business.js";
import BusinessDriver from "../models/BusinessDriver.js";
import {
    notifyBookingConfirmed,
    notifyBookingRejected,
    notifyDriverAssigned
} from "../utils/notificationHelpers.js";

export const getBusinessBookings = async (req, res) => {
    try {
        const { _id } = req.user;
        const { status, page = 1, limit = 20 } = req.query;

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const filter = { business: business._id };
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [bookings, total] = await Promise.all([
            CarBooking.find(filter)
                .populate("car", "brand model year category pricePerDay location")
                .populate("user", "name email")
                .populate("businessDriver", "name phone licenseNumber status verification_status isOwnerSelf")
                .populate("payment_proof", "url category")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            CarBooking.countDocuments(filter)
        ]);

        res.json({
            success: true,
            bookings,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(total / limitNum)
            }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getBookingById = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.params;

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, business: business._id })
            .populate("car", "brand model year category pricePerDay location")
            .populate("user", "name email")
            .populate("businessDriver", "name phone licenseNumber status verification_status isOwnerSelf")
            .populate("payment_proof", "url category");

        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        res.json({ success: true, booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const confirmBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, driverId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, business: business._id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "pending") {
            return res.json({
                success: false,
                message: `Cannot confirm a booking with status: ${booking.status}`
            });
        }

        if (booking.paymentMethod === "prepaid" && booking.paymentStatus !== "paid") {
            return res.json({
                success: false,
                message: "Cannot confirm booking — payment has not been verified yet"
            });
        }

        if (booking.withDriver) {
            if (!driverId) {
                return res.json({
                    success: false,
                    message: "A driver must be assigned for bookings with driver"
                });
            }

            const driver = await BusinessDriver.findOne({
                _id: driverId,
                business: business._id,
                status: "active",
                verification_status: "approved"
            });

            if (!driver) {
                return res.json({
                    success: false,
                    message: "Driver not found, inactive, or not yet approved"
                });
            }

            booking.businessDriver = driver._id;
            booking.assignedAt = new Date();
        }

        booking.status = "confirmed";
        booking.confirmedAt = new Date();
        await booking.save();

        const populated = await booking.populate([
            { path: "car", select: "brand model year location" },
            { path: "user", select: "name email" },
            { path: "businessDriver", select: "name phone isOwnerSelf" }
        ]);

        await notifyBookingConfirmed(populated, "car_booking", populated.car);
        if (populated.businessDriver) {
            await notifyDriverAssigned(
                populated.user._id,
                populated._id,
                populated.businessDriver.name
            );
        }

        res.json({
            success: true,
            message: "Booking confirmed successfully",
            booking: populated
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, reason } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        if (!reason || !reason.trim()) {
            return res.json({ success: false, message: "Rejection reason is required" });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, business: business._id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "pending") {
            return res.json({
                success: false,
                message: `Cannot reject a booking with status: ${booking.status}`
            });
        }

        booking.status = "rejected";
        booking.rejectionReason = reason.trim();
        await booking.save();
        await booking.populate("car", "brand model");
        await notifyBookingRejected(booking, "car_booking", booking.car, reason.trim());

        res.json({
            success: true,
            message: "Booking rejected",
            booking
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const markPickedUp = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, business: business._id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "confirmed") {
            return res.json({
                success: false,
                message: `Cannot mark as picked up — booking status is: ${booking.status}`
            });
        }

        booking.pickedUpAt = new Date();
        await booking.save();

        res.json({ success: true, message: "Booking marked as picked up", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const markCompleted = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, business: business._id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "confirmed") {
            return res.json({
                success: false,
                message: `Cannot mark as completed — booking status is: ${booking.status}`
            });
        }

        booking.status = "completed";
        booking.completedAt = new Date();
        await booking.save();

        res.json({ success: true, message: "Booking marked as completed", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
