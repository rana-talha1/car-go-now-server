import Review from "../models/Review.js";
import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";
import mongoose from "mongoose";

export const reviewCarBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, rating, comment, rateDriver } = req.body;

        if (!bookingId || !rating) {
            return res.json({ success: false, message: "bookingId and rating are required" });
        }

        if (rating < 1 || rating > 5) {
            return res.json({ success: false, message: "Rating must be between 1 and 5" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, user: _id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "completed") {
            return res.json({ success: false, message: "You can only review completed bookings" });
        }

        const existingReview = await Review.findOne({ booking: bookingId, user: _id, bookingType: "car" });
        if (existingReview) {
            return res.json({ success: false, message: "You have already reviewed this booking" });
        }

        const reviewData = {
            booking: bookingId,
            bookingType: "car",
            user: _id,
            car: booking.car,
            rating: Number(rating),
            comment: comment || ""
        };

        if (rateDriver && booking.withDriver && booking.businessDriver) {
            reviewData.businessDriver = booking.businessDriver;
        }

        const review = await Review.create(reviewData);

        res.json({ success: true, message: "Review submitted successfully", review });
    } catch (error) {
        console.log(error.message);
        if (error.code === 11000) {
            return res.json({ success: false, message: "You have already reviewed this booking" });
        }
        res.json({ success: false, message: error.message });
    }
};

export const reviewDriverBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId, rating, comment } = req.body;

        if (!bookingId || !rating) {
            return res.json({ success: false, message: "bookingId and rating are required" });
        }

        if (rating < 1 || rating > 5) {
            return res.json({ success: false, message: "Rating must be between 1 and 5" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, user: _id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "completed") {
            return res.json({ success: false, message: "You can only review completed bookings" });
        }

        const existingReview = await Review.findOne({ booking: bookingId, user: _id, bookingType: "driver" });
        if (existingReview) {
            return res.json({ success: false, message: "You have already reviewed this booking" });
        }

        const review = await Review.create({
            booking: bookingId,
            bookingType: "driver",
            user: _id,
            independentDriver: booking.independentDriver,
            rating: Number(rating),
            comment: comment || ""
        });

        res.json({ success: true, message: "Review submitted successfully", review });
    } catch (error) {
        console.log(error.message);
        if (error.code === 11000) {
            return res.json({ success: false, message: "You have already reviewed this booking" });
        }
        res.json({ success: false, message: error.message });
    }
};

export const getCarReviews = async (req, res) => {
    try {
        const { carId } = req.params;
        const { page = 1, limit = 10 } = req.query;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const filter = { car: carId, bookingType: "car" };

        const [reviews, total] = await Promise.all([
            Review.find(filter)
                .populate("user", "name")
                .populate("businessDriver", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Review.countDocuments(filter)
        ]);

        const avgResult = await Review.aggregate([
            { $match: { car: new mongoose.Types.ObjectId(carId), bookingType: "car" } },
            { $group: { _id: null, avgRating: { $avg: "$rating" } } }
        ]);
        const avgRating = avgResult[0]?.avgRating ? parseFloat(avgResult[0].avgRating.toFixed(1)) : null;

        res.json({
            success: true,
            reviews,
            avgRating,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getDriverReviews = async (req, res) => {
    try {
        const { driverId } = req.params;
        const { page = 1, limit = 10 } = req.query;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const filter = { independentDriver: driverId, bookingType: "driver" };

        const [reviews, total] = await Promise.all([
            Review.find(filter)
                .populate("user", "name")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Review.countDocuments(filter)
        ]);

        const avgResult = await Review.aggregate([
            { $match: { independentDriver: new mongoose.Types.ObjectId(driverId), bookingType: "driver" } },
            { $group: { _id: null, avgRating: { $avg: "$rating" } } }
        ]);
        const avgRating = avgResult[0]?.avgRating ? parseFloat(avgResult[0].avgRating.toFixed(1)) : null;

        res.json({
            success: true,
            reviews,
            avgRating,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
