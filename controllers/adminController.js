import { generatePlatformFees } from "../jobs/generatePlatformFees.js";
import PlatformFees from "../models/PlatformFees.js";
import PlatformSettings from "../models/PlatformSettings.js";
import Business from "../models/Business.js";
import BusinessDriver from "../models/BusinessDriver.js";
import IndependentDriver from "../models/IndependentDriver.js";
import Attachment from "../models/Attachment.js";
import User from "../models/User.js";
import Car from "../models/Car.js";
import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";
import imagekit from "../configs/imageKit.js";
import {
    notifyLicenseApproved,
    notifyLicenseRejected,
    notifyPaymentVerified
} from "../utils/notificationHelpers.js";
import fs from "fs";

const uploadToImageKit = async (filePath, fileName, folder) => {
    const fileBuffer = fs.readFileSync(filePath);
    const response = await imagekit.upload({ file: fileBuffer, fileName, folder });
    return response;
};

export const triggerFeeGeneration = async (req, res) => {
    try {
        const result = await generatePlatformFees();

        res.json({
            success: true,
            message: result.message || "Platform fees generated successfully",
            ...result
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getPlatformFees = async (req, res) => {
    try {
        const { payment_status, entity_type, period, page = 1, limit = 20 } = req.query;

        const filter = {};
        if (payment_status) filter.payment_status = payment_status;
        if (entity_type) filter.entity_type = entity_type;
        if (period) filter.period = period;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [fees, total] = await Promise.all([
            PlatformFees.find(filter)
                .populate("business", "name owner")
                .populate("independentDriver", "name user")
                .populate("proof_attachment", "url")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            PlatformFees.countDocuments(filter)
        ]);

        res.json({
            success: true,
            fees,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const verifyFeePayment = async (req, res) => {
    try {
        const { feeId } = req.body;

        if (!feeId) {
            return res.json({ success: false, message: "Fee ID is required" });
        }

        const fee = await PlatformFees.findById(feeId);
        if (!fee) {
            return res.json({ success: false, message: "Fee record not found" });
        }

        if (fee.payment_status !== "pending_verification") {
            return res.json({
                success: false,
                message: `Cannot verify a fee with status: ${fee.payment_status}`
            });
        }

        fee.payment_status = "paid";
        fee.paidAt = new Date();
        await fee.save();

        res.json({ success: true, message: "Fee payment verified", fee });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const blockBusiness = async (req, res) => {
    try {
        const { businessId } = req.body;

        if (!businessId) {
            return res.json({ success: false, message: "Business ID is required" });
        }

        const business = await Business.findByIdAndUpdate(
            businessId,
            { status: "blocked" },
            { new: true }
        );

        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        res.json({ success: true, message: "Business blocked", business });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const unblockBusiness = async (req, res) => {
    try {
        const { businessId } = req.body;

        if (!businessId) {
            return res.json({ success: false, message: "Business ID is required" });
        }

        const business = await Business.findByIdAndUpdate(
            businessId,
            { status: "active" },
            { new: true }
        );

        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        res.json({ success: true, message: "Business unblocked", business });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const blockDriver = async (req, res) => {
    try {
        const { driverId } = req.body;

        if (!driverId) {
            return res.json({ success: false, message: "Driver ID is required" });
        }

        const driver = await IndependentDriver.findByIdAndUpdate(
            driverId,
            { status: "inactive", isActive: false },
            { new: true }
        );

        if (!driver) {
            return res.json({ success: false, message: "Driver not found" });
        }

        res.json({ success: true, message: "Driver blocked", driver });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const unblockDriver = async (req, res) => {
    try {
        const { driverId } = req.body;

        if (!driverId) {
            return res.json({ success: false, message: "Driver ID is required" });
        }

        const driver = await IndependentDriver.findByIdAndUpdate(
            driverId,
            { status: "active", isActive: true },
            { new: true }
        );

        if (!driver) {
            return res.json({ success: false, message: "Driver not found" });
        }

        res.json({ success: true, message: "Driver unblocked", driver });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getPlatformSettings = async (req, res) => {
    try {
        const settings = await PlatformSettings.find().sort({ key: 1 });
        res.json({ success: true, settings });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updatePlatformSetting = async (req, res) => {
    try {
        const { _id } = req.user;
        const { key, value, description } = req.body;

        if (!key || value === undefined) {
            return res.json({ success: false, message: "key and value are required" });
        }

        const setting = await PlatformSettings.findOneAndUpdate(
            { key },
            { value: String(value), updatedBy: _id, ...(description && { description }) },
            { new: true, upsert: true }
        );

        res.json({ success: true, message: "Setting updated", setting });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};


export const verifyBookingPayment = async (req, res) => {
    try {
        const { bookingId, bookingType } = req.body;

        if (!bookingId || !bookingType) {
            return res.json({ success: false, message: "bookingId and bookingType are required" });
        }

        if (!["car", "driver"].includes(bookingType)) {
            return res.json({ success: false, message: "bookingType must be 'car' or 'driver'" });
        }

        const Model = bookingType === "car" ? CarBooking : DriverBooking;
        const booking = await Model.findById(bookingId);

        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.paymentStatus !== "pending_verification") {
            return res.json({
                success: false,
                message: `Cannot verify payment with status: ${booking.paymentStatus}`
            });
        }

        booking.paymentStatus = "paid";
        await booking.save();
        const recipient = bookingType === "car"
            ? (await Business.findById(booking.business).select("owner"))?.owner
            : (await IndependentDriver.findById(booking.independentDriver).select("user"))?.user;
        await notifyPaymentVerified(
            booking.user,
            booking._id,
            bookingType === "car" ? "car_booking" : "driver_booking",
            recipient
        );

        res.json({ success: true, message: "Booking payment verified", booking });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const verifyUserLicense = async (req, res) => {
    try {
        const { userId } = req.body;

        if (!userId) {
            return res.json({ success: false, message: "userId is required" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }

        const licenses = await Attachment.find({ 
            entityType: "user", 
            entityId: userId.toString(),
            category: "driver_license"
        });

        if (licenses.length === 0) {
            return res.json({ success: false, message: "No license found for this user" });
        }

        user.isVerified = true;
        user.verificationStatus = "approved";
        await user.save();
        await notifyLicenseApproved(user._id);

        res.json({ success: true, message: "User license verified", user });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectUserLicense = async (req, res) => {
    try {
        const { userId, reason } = req.body;

        if (!userId || !reason) {
            return res.json({ success: false, message: "userId and reason are required" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }

        user.isVerified = false;
        user.verificationStatus = "rejected";
        await user.save();
        await notifyLicenseRejected(user._id, reason);

        res.json({ success: true, message: "User license rejected", user, reason });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const approveBusiness = async (req, res) => {
    try {
        const { businessId } = req.body;

        if (!businessId) {
            return res.json({ success: false, message: "businessId is required" });
        }

        const business = await Business.findByIdAndUpdate(
            businessId,
            { status: "active" },
            { new: true }
        );

        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        res.json({ success: true, message: "Business approved", business });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectBusiness = async (req, res) => {
    try {
        const { businessId, reason } = req.body;

        if (!businessId || !reason) {
            return res.json({ success: false, message: "businessId and reason are required" });
        }

        const business = await Business.findByIdAndUpdate(
            businessId,
            { status: "blocked" },
            { new: true }
        );

        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        res.json({ success: true, message: "Business rejected", business, reason });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const approveDriver = async (req, res) => {
    try {
        const { driverId } = req.body;

        if (!driverId) {
            return res.json({ success: false, message: "driverId is required" });
        }

        const driver = await IndependentDriver.findByIdAndUpdate(
            driverId,
            { verification_status: "approved", status: "active", isActive: true },
            { new: true }
        );

        if (!driver) {
            return res.json({ success: false, message: "Driver not found" });
        }

        res.json({ success: true, message: "Driver approved", driver });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectDriver = async (req, res) => {
    try {
        const { driverId, reason } = req.body;

        if (!driverId || !reason) {
            return res.json({ success: false, message: "driverId and reason are required" });
        }

        const driver = await IndependentDriver.findByIdAndUpdate(
            driverId,
            { verification_status: "rejected", status: "inactive", isActive: false },
            { new: true }
        );

        if (!driver) {
            return res.json({ success: false, message: "Driver not found" });
        }

        res.json({ success: true, message: "Driver rejected", driver, reason });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const approveBusinessDriver = async (req, res) => {
    try {
        const { driverId } = req.body;

        if (!driverId) {
            return res.json({ success: false, message: "driverId is required" });
        }

        const license = await Attachment.findOne({
            entityType: "business_driver",
            entityId: driverId.toString(),
            category: "driver_license"
        });
        if (!license) {
            return res.json({ success: false, message: "No license found for this driver" });
        }

        const driver = await BusinessDriver.findByIdAndUpdate(
            driverId,
            { verification_status: "approved" },
            { new: true }
        );
        if (!driver) {
            return res.json({ success: false, message: "Business driver not found" });
        }

        const business = await Business.findById(driver.business).select("owner");
        if (business) {
            await notifyLicenseApproved(
                business.owner,
                "business_driver",
                driver._id
            );
        }

        res.json({ success: true, message: "Business driver approved", driver });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectBusinessDriver = async (req, res) => {
    try {
        const { driverId, reason } = req.body;

        if (!driverId || !reason?.trim()) {
            return res.json({ success: false, message: "driverId and reason are required" });
        }

        const driver = await BusinessDriver.findByIdAndUpdate(
            driverId,
            { verification_status: "rejected" },
            { new: true }
        );
        if (!driver) {
            return res.json({ success: false, message: "Business driver not found" });
        }

        const business = await Business.findById(driver.business).select("owner");
        if (business) {
            await notifyLicenseRejected(
                business.owner,
                reason.trim(),
                "business_driver",
                driver._id
            );
        }

        res.json({
            success: true,
            message: "Business driver rejected",
            driver,
            reason: reason.trim()
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getAllBusinessDrivers = async (req, res) => {
    try {
        const { verification_status, status, page = 1, limit = 20 } = req.query;
        const filter = {};
        if (verification_status) filter.verification_status = verification_status;
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [drivers, total] = await Promise.all([
            BusinessDriver.find(filter)
                .populate("business", "name owner")
                .populate("user", "name email")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            BusinessDriver.countDocuments(filter)
        ]);

        const ids = drivers.map(driver => driver._id.toString());
        const licenses = await Attachment.find({
            entityType: "business_driver",
            entityId: { $in: ids },
            category: "driver_license"
        });
        const licensesByDriver = licenses.reduce((groups, license) => {
            (groups[license.entityId] ||= []).push(license);
            return groups;
        }, {});

        res.json({
            success: true,
            drivers: drivers.map(driver => ({
                ...driver.toObject(),
                licenseDocuments: licensesByDriver[driver._id.toString()] || []
            })),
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

export const approveCar = async (req, res) => {
    try {
        const { carId } = req.body;

        if (!carId) {
            return res.json({ success: false, message: "carId is required" });
        }

        const car = await Car.findByIdAndUpdate(
            carId,
            { verification_status: "approved" },
            { new: true }
        );

        if (!car) {
            return res.json({ success: false, message: "Car not found" });
        }

        res.json({ success: true, message: "Car approved", car });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const rejectCar = async (req, res) => {
    try {
        const { carId, reason } = req.body;

        if (!carId || !reason) {
            return res.json({ success: false, message: "carId and reason are required" });
        }

        const car = await Car.findByIdAndUpdate(
            carId,
            { verification_status: "rejected" },
            { new: true }
        );

        if (!car) {
            return res.json({ success: false, message: "Car not found" });
        }

        res.json({ success: true, message: "Car rejected", car, reason });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getPendingApprovals = async (req, res) => {
    try {
        const pendingLicenseUserIds = await Attachment.distinct("entityId", {
            entityType: "user",
            category: "driver_license"
        });
        const [
            pendingBusinesses,
            pendingDrivers,
            pendingBusinessDrivers,
            pendingCars,
            pendingLicenses,
            pendingCarPayments,
            pendingDriverPayments,
            pendingFeePayments
        ] = await Promise.all([
            Promise.resolve(0),
            IndependentDriver.countDocuments({ verification_status: "pending" }),
            BusinessDriver.countDocuments({ verification_status: "pending" }),
            Car.countDocuments({ verification_status: "pending" }),
            User.countDocuments({
                _id: { $in: pendingLicenseUserIds },
                verificationStatus: "pending"
            }),
            CarBooking.countDocuments({ paymentStatus: "pending_verification" }),
            DriverBooking.countDocuments({ paymentStatus: "pending_verification" }),
            PlatformFees.countDocuments({ payment_status: "pending_verification" })
        ]);

        res.json({
            success: true,
            pendingApprovals: {
                businesses: pendingBusinesses,
                drivers: pendingDrivers,
                businessDrivers: pendingBusinessDrivers,
                cars: pendingCars,
                licenses: pendingLicenses,
                bookingPayments: pendingCarPayments + pendingDriverPayments,
                feePayments: pendingFeePayments
            }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getAllBusinesses = async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;

        const filter = {};
        if (status) filter.status = status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [businesses, total] = await Promise.all([
            Business.find(filter)
                .populate("owner", "name email phone")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Business.countDocuments(filter)
        ]);

        res.json({
            success: true,
            businesses,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getAllDrivers = async (req, res) => {
    try {
        const { status, verification_status, page = 1, limit = 20 } = req.query;

        const filter = {};
        if (status) filter.status = status;
        if (verification_status) filter.verification_status = verification_status;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [drivers, total] = await Promise.all([
            IndependentDriver.find(filter)
                .populate("user", "name email phone")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            IndependentDriver.countDocuments(filter)
        ]);

        res.json({
            success: true,
            drivers,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getAllCars = async (req, res) => {
    try {
        const { verification_status, isAvailable, page = 1, limit = 20 } = req.query;

        const filter = {};
        if (verification_status) filter.verification_status = verification_status;
        if (isAvailable !== undefined) filter.isAvailable = isAvailable === "true";

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [cars, total] = await Promise.all([
            Car.find(filter)
                .populate("business", "name owner")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Car.countDocuments(filter)
        ]);

        res.json({
            success: true,
            cars,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        const { isVerified, currentRole, activeRole, page = 1, limit = 20 } = req.query;

        const filter = {};
        if (isVerified !== undefined) filter.isVerified = isVerified === "true";
        if (currentRole || activeRole) filter.currentRole = currentRole || activeRole;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [users, total] = await Promise.all([
            User.find(filter)
                .select("-password")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            User.countDocuments(filter)
        ]);

        res.json({
            success: true,
            users: users.map(user => ({
                ...user.toObject(),
                activeRole: user.currentRole
            })),
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getAllBookings = async (req, res) => {
    try {
        const { bookingType, status, page = 1, limit = 20 } = req.query;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const filter = {};
        if (status) filter.status = status;

        if (bookingType === "car") {
            const [bookings, total] = await Promise.all([
                CarBooking.find(filter)
                    .populate("user", "name email")
                    .populate("car", "brand model year")
                    .populate("business", "name")
                    .populate("payment_proof", "url thumbnailUrl category")
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNum),
                CarBooking.countDocuments(filter)
            ]);

            return res.json({
                success: true,
                bookings,
                bookingType: "car",
                pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
            });
        } else if (bookingType === "driver") {
            const [bookings, total] = await Promise.all([
                DriverBooking.find(filter)
                    .populate("user", "name email")
                    .populate("independentDriver", "name city")
                    .populate("payment_proof", "url thumbnailUrl category")
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNum),
                DriverBooking.countDocuments(filter)
            ]);

            return res.json({
                success: true,
                bookings,
                bookingType: "driver",
                pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
            });
        } else {
            const [carBookings, driverBookings] = await Promise.all([
                CarBooking.find(filter)
                    .populate("user", "name email")
                    .populate("car", "brand model year")
                    .populate("business", "name")
                    .populate("payment_proof", "url thumbnailUrl category")
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNum),
                DriverBooking.find(filter)
                    .populate("user", "name email")
                    .populate("independentDriver", "name city")
                    .populate("payment_proof", "url thumbnailUrl category")
                    .sort({ createdAt: -1 })
                    .skip(skip)
                    .limit(limitNum)
            ]);

            const [carTotal, driverTotal] = await Promise.all([
                CarBooking.countDocuments(filter),
                DriverBooking.countDocuments(filter)
            ]);

            return res.json({
                success: true,
                carBookings,
                driverBookings,
                totals: { car: carTotal, driver: driverTotal }
            });
        }
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getPendingLicenses = async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;
        const userIds = await Attachment.distinct("entityId", {
            entityType: "user",
            category: "driver_license"
        });
        const filter = {
            _id: { $in: userIds },
            verificationStatus: "pending"
        };
        const [users, total] = await Promise.all([
            User.find(filter)
                .select("name email isVerified verificationStatus createdAt")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            User.countDocuments(filter)
        ]);
        const pageUserIds = users.map(user => user._id.toString());
        const licenses = await Attachment.find({
            entityType: "user",
            entityId: { $in: pageUserIds },
            category: "driver_license"
        });
        const licensesByUser = licenses.reduce((groups, license) => {
            (groups[license.entityId] ||= []).push(license);
            return groups;
        }, {});

        res.json({
            success: true,
            users: users.map(user => ({
                ...user.toObject(),
                licenses: licensesByUser[user._id.toString()] || []
            })),
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};


export const getAdminDashboard = async (req, res) => {
    try {
        const currentDate = new Date();
        const currentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const pendingLicenseUserIds = await Attachment.distinct("entityId", {
            entityType: "user",
            category: "driver_license"
        });

        const [
            totalUsers,
            totalBusinesses,
            activeBusinesses,
            totalIndependentDrivers,
            activeDrivers,
            totalCars,
            approvedCars,
            totalCarBookings,
            totalDriverBookings,
            completedCarBookings,
            completedDriverBookings,
            pendingApprovals,
            revenueStats,
            platformFeeStats,
            monthlyCarBookings,
            monthlyDriverBookings,
            thisMonthRevenue,
            lastMonthRevenue,
            recentUsers,
            recentBusinesses,
            recentDrivers,
            recentBookings
        ] = await Promise.all([
            User.countDocuments(),
            Business.countDocuments(),
            Business.countDocuments({ status: "active" }),
            IndependentDriver.countDocuments(),
            IndependentDriver.countDocuments({ verification_status: "approved", isActive: true }),
            Car.countDocuments(),
            Car.countDocuments({ verification_status: "approved" }),
            CarBooking.countDocuments(),
            DriverBooking.countDocuments(),
            CarBooking.countDocuments({ status: "completed" }),
            DriverBooking.countDocuments({ status: "completed" }),
            Promise.all([
                Promise.resolve(0),
                IndependentDriver.countDocuments({ verification_status: "pending" }),
                BusinessDriver.countDocuments({ verification_status: "pending" }),
                Car.countDocuments({ verification_status: "pending" }),
                User.countDocuments({
                    _id: { $in: pendingLicenseUserIds },
                    verificationStatus: "pending"
                }),
                CarBooking.countDocuments({ paymentStatus: "pending_verification" }),
                DriverBooking.countDocuments({ paymentStatus: "pending_verification" }),
                PlatformFees.countDocuments({ payment_status: "pending_verification" })
            ]),
            CarBooking.aggregate([
                { $match: { status: "completed" } },
                { $group: { _id: null, totalRevenue: { $sum: "$price" } } }
            ]),
            PlatformFees.aggregate([
                {
                    $group: {
                        _id: "$payment_status",
                        total: { $sum: "$fee_amount" }
                    }
                }
            ]),
            CarBooking.countDocuments({ createdAt: { $gte: currentMonth } }),
            DriverBooking.countDocuments({ createdAt: { $gte: currentMonth } }),
            CarBooking.aggregate([
                { $match: { status: "completed", completedAt: { $gte: currentMonth } } },
                { $group: { _id: null, total: { $sum: "$price" } } }
            ]),
            CarBooking.aggregate([
                { $match: { status: "completed", completedAt: { $gte: lastMonth, $lt: currentMonth } } },
                { $group: { _id: null, total: { $sum: "$price" } } }
            ]),
            User.find().select("name email currentRole createdAt").sort({ createdAt: -1 }).limit(5),
            Business.find().populate("owner", "name email").sort({ createdAt: -1 }).limit(5),
            IndependentDriver.find().populate("user", "name email").sort({ createdAt: -1 }).limit(5),
            CarBooking.find()
                .populate("user", "name email")
                .populate("car", "brand model year")
                .populate("business", "name")
                .sort({ createdAt: -1 })
                .limit(10)
        ]);

        const [
            pendingBusinesses,
            pendingDrivers,
            pendingBusinessDrivers,
            pendingCars,
            pendingLicenses,
            pendingCarPayments,
            pendingDriverPayments,
            pendingFeePayments
        ] = pendingApprovals;

        const totalRevenue = revenueStats[0]?.totalRevenue || 0;
        
        const feesByStatus = platformFeeStats.reduce((acc, item) => {
            acc[item._id] = item.total;
            return acc;
        }, {});

        const thisMonthRev = thisMonthRevenue[0]?.total || 0;
        const lastMonthRev = lastMonthRevenue[0]?.total || 0;
        const revenueGrowth = lastMonthRev > 0 
            ? (((thisMonthRev - lastMonthRev) / lastMonthRev) * 100).toFixed(2)
            : 0;

        const bookingStatusCounts = await Promise.all([
            CarBooking.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ]),
            DriverBooking.aggregate([
                { $group: { _id: "$status", count: { $sum: 1 } } }
            ])
        ]);

        const carBookingsByStatus = bookingStatusCounts[0].reduce((acc, item) => {
            acc[item._id] = item.count;
            return acc;
        }, {});

        const driverBookingsByStatus = bookingStatusCounts[1].reduce((acc, item) => {
            acc[item._id] = item.count;
            return acc;
        }, {});

        res.json({
            success: true,
            dashboard: {
                overview: {
                    totalUsers,
                    totalBusinesses,
                    activeBusinesses,
                    totalIndependentDrivers,
                    activeDrivers,
                    totalCars,
                    approvedCars,
                    totalBookings: totalCarBookings + totalDriverBookings,
                    completedBookings: completedCarBookings + completedDriverBookings
                },
                pendingApprovals: {
                    businesses: pendingBusinesses,
                    drivers: pendingDrivers,
                    businessDrivers: pendingBusinessDrivers,
                    cars: pendingCars,
                    licenses: pendingLicenses,
                    bookingPayments: pendingCarPayments + pendingDriverPayments,
                    feePayments: pendingFeePayments,
                    total: pendingBusinesses + pendingDrivers + pendingBusinessDrivers + pendingCars + pendingLicenses +
                           pendingCarPayments + pendingDriverPayments + pendingFeePayments
                },
                revenue: {
                    totalPlatformRevenue: totalRevenue,
                    thisMonth: thisMonthRev,
                    lastMonth: lastMonthRev,
                    growth: `${revenueGrowth}%`
                },
                platformFees: {
                    paid: feesByStatus.paid || 0,
                    pending_verification: feesByStatus.pending_verification || 0,
                    unpaid: feesByStatus.unpaid || 0,
                    overdue: feesByStatus.overdue || 0,
                    totalCollected: feesByStatus.paid || 0,
                    totalOutstanding: (feesByStatus.unpaid || 0) + 
                                     (feesByStatus.overdue || 0) + 
                                     (feesByStatus.pending_verification || 0)
                },
                bookings: {
                    car: {
                        total: totalCarBookings,
                        thisMonth: monthlyCarBookings,
                        byStatus: carBookingsByStatus
                    },
                    driver: {
                        total: totalDriverBookings,
                        thisMonth: monthlyDriverBookings,
                        byStatus: driverBookingsByStatus
                    }
                },
                recent: {
                    users: recentUsers.map(user => ({
                        ...user.toObject(),
                        activeRole: user.currentRole
                    })),
                    businesses: recentBusinesses,
                    drivers: recentDrivers,
                    bookings: recentBookings
                }
            }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
