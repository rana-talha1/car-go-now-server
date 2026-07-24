import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";
import Car from "../models/Car.js";
import Business from "../models/Business.js";
import IndependentDriver from "../models/IndependentDriver.js";
import Attachment from "../models/Attachment.js";
import Review from "../models/Review.js";
import imagekit from "../configs/imageKit.js";
import mongoose from "mongoose";
import {
    PAYMENT_PROOF_TTL_MS,
    acquireBookingLock,
    expireStalePaymentProofBookings,
    getActivePaymentProofFilter,
    getBookingAvailabilityFilter,
    getBookingOverlapFilter,
    getPaymentProofExpiry,
    releaseBookingLock
} from "../utils/bookingAvailability.js";
import {
    notifyBookingRequestReceived,
    notifyPaymentProofReceived
} from "../utils/notificationHelpers.js";
import fs from "fs";

const uploadToImageKit = async (filePath, fileName, folder) => {
    const fileBuffer = fs.readFileSync(filePath);
    const response = await imagekit.upload({
        file: fileBuffer,
        fileName,
        folder
    });
    return response;
};

const hasDateOverlap = async (carId, pickupDate, returnDate, excludeBookingId = null) => {
    const filter = {
        car: carId,
        ...getBookingOverlapFilter({
            startField: "pickupDate",
            endField: "returnDate",
            start: pickupDate,
            end: returnDate
        })
    };
    if (excludeBookingId) filter._id = { $ne: excludeBookingId };
    const conflict = await CarBooking.findOne(filter);
    return !!conflict;
};

const withCustomerBookingState = async (bookings, userId, bookingType) => {
    if (!bookings.length) return [];
    const reviewedIds = await Review.distinct("booking", {
        booking: { $in: bookings.map(booking => booking._id) },
        bookingType,
        user: userId
    });
    const reviewed = new Set(reviewedIds.map(String));

    return bookings.map(document => {
        const booking = document.toObject();
        return {
            ...booking,
            rejectionReason:
                booking.rejectionReason ||
                (booking.status === "rejected" ? booking.description : ""),
            reviewed: reviewed.has(String(booking._id))
        };
    });
};

const getAvailability = async ({
    Model,
    scope,
    startField,
    endField,
    from
}) => {
    const fromDate = from ? new Date(from) : new Date();
    if (Number.isNaN(fromDate.getTime())) {
        return { error: "Invalid from date" };
    }
    fromDate.setUTCHours(0, 0, 0, 0);

    const bookings = await Model.find({
        ...scope,
        ...getBookingAvailabilityFilter({
            startField,
            endField,
            start: fromDate,
            now: new Date()
        })
    })
        .select(`${startField} ${endField}`)
        .sort({ [startField]: 1 });

    return {
        from: fromDate.toISOString().slice(0, 10),
        inclusive: true,
        unavailableRanges: bookings.map(booking => ({
            startDate: booking[startField].toISOString().slice(0, 10),
            endDate: booking[endField].toISOString().slice(0, 10)
        }))
    };
};

export const getCarAvailability = async (req, res) => {
    try {
        const { carId } = req.params;
        if (!mongoose.isValidObjectId(carId)) {
            return res.json({ success: false, message: "Invalid car ID" });
        }

        const car = await Car.findOne({
            _id: carId,
            verification_status: "approved",
            isAvailable: true
        })
            .select("business")
            .populate({ path: "business", match: { status: "active" }, select: "_id" });
        if (!car?.business) {
            return res.json({ success: false, message: "Car not found or unavailable" });
        }

        const availability = await getAvailability({
            Model: CarBooking,
            scope: { car: carId },
            startField: "pickupDate",
            endField: "returnDate",
            from: req.query.from
        });
        if (availability.error) {
            return res.json({ success: false, message: availability.error });
        }
        res.json({ success: true, ...availability });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getDriverAvailability = async (req, res) => {
    try {
        const { driverId } = req.params;
        if (!mongoose.isValidObjectId(driverId)) {
            return res.json({ success: false, message: "Invalid driver ID" });
        }

        const driver = await IndependentDriver.exists({
            _id: driverId,
            verification_status: "approved",
            status: "active",
            isActive: true
        });
        if (!driver) {
            return res.json({ success: false, message: "Driver not found or unavailable" });
        }

        const availability = await getAvailability({
            Model: DriverBooking,
            scope: { independentDriver: driverId },
            startField: "startDate",
            endField: "endDate",
            from: req.query.from
        });
        if (availability.error) {
            return res.json({ success: false, message: availability.error });
        }
        res.json({ success: true, ...availability });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const createCarBooking = async (req, res) => {
    try {
        const { _id, isVerified } = req.user;
        const {
            carId,
            withDriver,
            pickupDate,
            returnDate,
            pickupTime,
            paymentMethod,
            description
        } = req.body;

        if (!carId || withDriver === undefined || !pickupDate || !returnDate || !pickupTime || !paymentMethod) {
            return res.json({ success: false, message: "Fill all required fields" });
        }

        if (!["cash", "prepaid"].includes(paymentMethod)) {
            return res.json({ success: false, message: "Invalid payment method" });
        }

        const pickup = new Date(pickupDate);
        const returnD = new Date(returnDate);

        if (isNaN(pickup) || isNaN(returnD)) {
            return res.json({ success: false, message: "Invalid dates" });
        }

        if (pickup >= returnD) {
            return res.json({ success: false, message: "Return date must be after pickup date" });
        }

        if (pickup < new Date()) {
            return res.json({ success: false, message: "Pickup date cannot be in the past" });
        }

        const car = await Car.findById(carId);
        if (!car) {
            return res.json({ success: false, message: "Car not found" });
        }

        if (car.verification_status !== "approved" || !car.isAvailable) {
            return res.json({ success: false, message: "This car is not available for booking" });
        }

        if (!withDriver && !isVerified) {
            return res.json({
                success: false,
                message: "You must have an approved driving license to book without a driver. Please upload your license first."
            });
        }

        const business = await Business.findById(car.business);
        if (!business || business.status === "blocked") {
            return res.json({ success: false, message: "This car is not available for booking" });
        }

        if (paymentMethod === "prepaid" && (!business.bank_name || !business.account_number || !business.account_name)) {
            return res.json({
                success: false,
                message: "Prepaid payment is not available for this car. Please choose cash."
            });
        }

        const lock = await acquireBookingLock(Car, carId);
        if (!lock) {
            return res.json({ success: false, message: "Another booking is being processed for this car. Please try again." });
        }

        try {
            await expireStalePaymentProofBookings(CarBooking, { car: carId });

            const overlap = await hasDateOverlap(carId, pickupDate, returnDate);
            if (overlap) {
                return res.json({ success: false, message: "Car is already booked for the selected dates" });
            }

            const days = Math.ceil((returnD - pickup) / (1000 * 60 * 60 * 24));
            const price = car.pricePerDay * days;
            const isPrepaid = paymentMethod === "prepaid";

            const booking = await CarBooking.create({
                car: car._id,
                user: _id,
                business: business._id,
                withDriver: Boolean(withDriver),
                pickupDate: pickup,
                returnDate: returnD,
                pickupTime,
                status: isPrepaid ? "awaiting_payment_proof" : "pending",
                price,
                description: description || "",
                paymentMethod,
                paymentStatus: isPrepaid ? "awaiting_proof" : "unpaid",
                paymentProofExpiresAt: isPrepaid ? getPaymentProofExpiry() : null
            });

            await notifyBookingRequestReceived(
                business.owner,
                booking._id,
                "car_booking",
                req.user.name,
                car
            );

            const response = {
                success: true,
                message: isPrepaid
                    ? "Booking created. Please transfer the amount and upload your payment screenshot."
                    : "Booking created. Awaiting owner confirmation.",
                booking
            };

            if (isPrepaid) {
                response.paymentDetails = {
                    amount: price,
                    bank_name: business.bank_name,
                    account_number: business.account_number,
                    account_name: business.account_name
                };
            }

            return res.json(response);
        } finally {
            await releaseBookingLock(Car, carId, lock.token);
        }
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const uploadPaymentProof = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        if (!req.file) {
            return res.json({ success: false, message: "Payment screenshot is required" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, user: _id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "awaiting_payment_proof") {
            return res.json({
                success: false,
                message: "Payment proof is not required for this booking"
            });
        }

        const now = new Date();
        const expiresAt = booking.paymentProofExpiresAt ||
            new Date(booking.createdAt.getTime() + PAYMENT_PROOF_TTL_MS);
        if (expiresAt <= now) {
            booking.status = "cancelled";
            await booking.save();
            return res.json({ success: false, message: "Payment proof upload window expired. Please create a new booking." });
        }

        const ikResponse = await uploadToImageKit(
            req.file.path,
            req.file.originalname,
            "/bookings/payment-proofs"
        );

        const attachment = await Attachment.create({
            fileId: ikResponse.fileId,
            url: ikResponse.url,
            thumbnailUrl: ikResponse.thumbnailUrl || null,
            type: "image",
            category: "booking_payment_proof",
            entityType: "car_booking",
            entityId: booking._id.toString(),
            size: ikResponse.size || null,
            format: ikResponse.fileType || null
        });

        const updatedBooking = await CarBooking.findOneAndUpdate(
            {
                _id: booking._id,
                user: _id,
                status: "awaiting_payment_proof",
                ...getActivePaymentProofFilter()
            },
            {
                $set: {
                    payment_proof: attachment._id,
                    status: "pending",
                    paymentStatus: "pending_verification",
                    paymentProofExpiresAt: null
                }
            },
            { new: true }
        );

        if (!updatedBooking) {
            await imagekit.deleteFile(attachment.fileId);
            await Attachment.findByIdAndDelete(attachment._id);
            return res.json({ success: false, message: "Payment proof upload window expired. Please create a new booking." });
        }

        const business = await Business.findById(updatedBooking.business).select("owner");
        if (business) {
            await notifyPaymentProofReceived(
                business.owner,
                updatedBooking._id,
                "car_booking",
                req.user.name
            );
        }

        res.json({
            success: true,
            message: "Payment proof uploaded. Awaiting admin verification.",
            attachment
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getUserBookings = async (req, res) => {
    try {
        const { _id } = req.user;
        const { status, page = 1, limit = 20 } = req.query;

        const filter = { user: _id };
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [bookings, total] = await Promise.all([
            CarBooking.find(filter)
                .populate("car", "brand model year category location pricePerDay")
                .populate("business", "name phone city")
                .populate("businessDriver", "name phone isOwnerSelf")
                .populate("payment_proof", "url")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            CarBooking.countDocuments(filter)
        ]);
        const customerBookings = await withCustomerBookingState(bookings, _id, "car");

        res.json({
            success: true,
            bookings: customerBookings,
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

export const cancelBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const booking = await CarBooking.findOne({ _id: bookingId, user: _id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        const cancellableStatuses = ["awaiting_payment_proof", "pending", "confirmed"];
        if (!cancellableStatuses.includes(booking.status)) {
            return res.json({
                success: false,
                message: `Cannot cancel a booking with status: ${booking.status}`
            });
        }

        booking.status = "cancelled";
        await booking.save();

        res.json({ success: true, message: "Booking cancelled successfully", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const createDriverBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { driverId, startDate, endDate, paymentMethod, description } = req.body;

        if (!driverId || !startDate || !endDate || !paymentMethod) {
            return res.json({ success: false, message: "Fill all required fields" });
        }

        if (!["cash", "prepaid"].includes(paymentMethod)) {
            return res.json({ success: false, message: "Invalid payment method" });
        }

        const start = new Date(startDate);
        const end = new Date(endDate);

        if (isNaN(start) || isNaN(end)) {
            return res.json({ success: false, message: "Invalid dates" });
        }

        if (start >= end) {
            return res.json({ success: false, message: "End date must be after start date" });
        }

        if (start < new Date()) {
            return res.json({ success: false, message: "Start date cannot be in the past" });
        }

        const driver = await IndependentDriver.findById(driverId);
        if (!driver) {
            return res.json({ success: false, message: "Driver not found" });
        }

        if (driver.verification_status !== "approved" || !driver.isActive || driver.status !== "active") {
            return res.json({ success: false, message: "This driver is not available for booking" });
        }

        if (paymentMethod === "prepaid" && (!driver.bank_name || !driver.account_number || !driver.account_name)) {
            return res.json({
                success: false,
                message: "Prepaid payment is not available for this driver. Please choose cash."
            });
        }

        const lock = await acquireBookingLock(IndependentDriver, driverId);
        if (!lock) {
            return res.json({ success: false, message: "Another booking is being processed for this driver. Please try again." });
        }

        try {
            await expireStalePaymentProofBookings(DriverBooking, { independentDriver: driverId });

            const overlap = await DriverBooking.findOne({
                independentDriver: driverId,
                ...getBookingOverlapFilter({
                    startField: "startDate",
                    endField: "endDate",
                    start,
                    end
                })
            });

            if (overlap) {
                return res.json({ success: false, message: "Driver is already booked for the selected dates" });
            }

            const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
            const price = driver.pricePerDay * days;
            const isPrepaid = paymentMethod === "prepaid";

            const booking = await DriverBooking.create({
                independentDriver: driver._id,
                user: _id,
                startDate: start,
                endDate: end,
                status: isPrepaid ? "awaiting_payment_proof" : "pending",
                price,
                description: description || "",
                paymentMethod,
                paymentStatus: isPrepaid ? "awaiting_proof" : "unpaid",
                paymentProofExpiresAt: isPrepaid ? getPaymentProofExpiry() : null
            });

            await notifyBookingRequestReceived(
                driver.user,
                booking._id,
                "driver_booking",
                req.user.name,
                driver
            );

            const response = {
                success: true,
                message: isPrepaid
                    ? "Booking created. Please transfer the amount and upload your payment screenshot."
                    : "Booking created. Awaiting driver confirmation.",
                booking
            };

            if (isPrepaid) {
                response.paymentDetails = {
                    amount: price,
                    bank_name: driver.bank_name,
                    account_number: driver.account_number,
                    account_name: driver.account_name
                };
            }

            return res.json(response);
        } finally {
            await releaseBookingLock(IndependentDriver, driverId, lock.token);
        }
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const uploadDriverBookingPaymentProof = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        if (!req.file) {
            return res.json({ success: false, message: "Payment screenshot is required" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, user: _id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.status !== "awaiting_payment_proof") {
            return res.json({ success: false, message: "Payment proof is not required for this booking" });
        }

        const now = new Date();
        const expiresAt = booking.paymentProofExpiresAt ||
            new Date(booking.createdAt.getTime() + PAYMENT_PROOF_TTL_MS);
        if (expiresAt <= now) {
            booking.status = "cancelled";
            await booking.save();
            return res.json({ success: false, message: "Payment proof upload window expired. Please create a new booking." });
        }

        const ikResponse = await uploadToImageKit(
            req.file.path,
            req.file.originalname,
            "/bookings/payment-proofs"
        );

        const attachment = await Attachment.create({
            fileId: ikResponse.fileId,
            url: ikResponse.url,
            thumbnailUrl: ikResponse.thumbnailUrl || null,
            type: "image",
            category: "booking_payment_proof",
            entityType: "driver_booking",
            entityId: booking._id.toString(),
            size: ikResponse.size || null,
            format: ikResponse.fileType || null
        });

        const updatedBooking = await DriverBooking.findOneAndUpdate(
            {
                _id: booking._id,
                user: _id,
                status: "awaiting_payment_proof",
                ...getActivePaymentProofFilter()
            },
            {
                $set: {
                    payment_proof: attachment._id,
                    status: "pending",
                    paymentStatus: "pending_verification",
                    paymentProofExpiresAt: null
                }
            },
            { new: true }
        );

        if (!updatedBooking) {
            await imagekit.deleteFile(attachment.fileId);
            await Attachment.findByIdAndDelete(attachment._id);
            return res.json({ success: false, message: "Payment proof upload window expired. Please create a new booking." });
        }

        const independentDriver = await IndependentDriver.findById(updatedBooking.independentDriver).select("user");
        if (independentDriver) {
            await notifyPaymentProofReceived(
                independentDriver.user,
                updatedBooking._id,
                "driver_booking",
                req.user.name
            );
        }

        res.json({
            success: true,
            message: "Payment proof uploaded. Awaiting admin verification.",
            attachment
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getUserDriverBookings = async (req, res) => {
    try {
        const { _id } = req.user;
        const { status, page = 1, limit = 20 } = req.query;

        const filter = { user: _id };
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [bookings, total] = await Promise.all([
            DriverBooking.find(filter)
                .populate("independentDriver", "name phone city pricePerDay")
                .populate("payment_proof", "url")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            DriverBooking.countDocuments(filter)
        ]);
        const customerBookings = await withCustomerBookingState(bookings, _id, "driver");

        res.json({
            success: true,
            bookings: customerBookings,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const cancelDriverBooking = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.body;

        if (!bookingId) {
            return res.json({ success: false, message: "Booking ID is required" });
        }

        const booking = await DriverBooking.findOne({ _id: bookingId, user: _id });
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        const cancellableStatuses = ["awaiting_payment_proof", "pending", "confirmed"];
        if (!cancellableStatuses.includes(booking.status)) {
            return res.json({
                success: false,
                message: `Cannot cancel a booking with status: ${booking.status}`
            });
        }

        booking.status = "cancelled";
        await booking.save();

        res.json({ success: true, message: "Booking cancelled successfully", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getCarBookingById = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.params;

        const booking = await CarBooking.findOne({ _id: bookingId, user: _id })
            .populate("car", "brand model year category location pricePerDay")
            .populate("business", "name phone city")
            .populate("businessDriver", "name phone isOwnerSelf")
            .populate("payment_proof", "url");

        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        const [customerBooking] = await withCustomerBookingState([booking], _id, "car");
        res.json({ success: true, booking: customerBooking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getDriverBookingById = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bookingId } = req.params;

        const booking = await DriverBooking.findOne({ _id: bookingId, user: _id })
            .populate("independentDriver", "name phone city pricePerDay")
            .populate("payment_proof", "url");

        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        const [customerBooking] = await withCustomerBookingState([booking], _id, "driver");
        res.json({ success: true, booking: customerBooking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
