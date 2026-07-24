import DriverBooking from "../models/DriverBooking.js";
import IndependentDriver from "../models/IndependentDriver.js";
import {
    notifyBookingConfirmed,
    notifyBookingRejected
} from "../utils/notificationHelpers.js";

export const getDriverBookings = async (req, res) => {
    try {
        const { _id } = req.user;
        const { status, page = 1, limit = 20 } = req.query;

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const filter = { independentDriver: driver._id };
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [bookings, total] = await Promise.all([
            DriverBooking.find(filter)
                .populate("user", "name email")
                .populate("payment_proof", "url")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            DriverBooking.countDocuments(filter)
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

export const getDriverBookingById = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.params;

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, independentDriver: driver._id })
            .populate("user", "name email")
            .populate("payment_proof", "url");

        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        res.json({ success: true, booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const confirmDriverBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, independentDriver: driver._id });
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

        booking.status = "confirmed";
        booking.confirmedAt = new Date();
        await booking.save();
        await notifyBookingConfirmed(booking, "driver_booking", driver);

        res.json({ success: true, message: "Booking confirmed", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectDriverBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, reason } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        if (!reason || !reason.trim()) {
            return res.json({ success: false, message: "Rejection reason is required" });
        }

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, independentDriver: driver._id });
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
        await notifyBookingRejected(booking, "driver_booking", driver, reason.trim());

        res.json({ success: true, message: "Booking rejected", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const markDriverBookingCompleted = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, independentDriver: driver._id });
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
