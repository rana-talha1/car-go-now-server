import { generatePlatformFees } from "../jobs/generatePlatformFees.js";
import PlatformFees from "../models/PlatformFees.js";
import PlatformSettings from "../models/PlatformSettings.js";
import Business from "../models/Business.js";
import IndependentDriver from "../models/IndependentDriver.js";
import Attachment from "../models/Attachment.js";
import imagekit from "../configs/imageKit.js";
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
