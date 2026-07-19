import IndependentDriver from "../models/IndependentDriver.js";
import PlatformFees from "../models/PlatformFees.js";
import Attachment from "../models/Attachment.js";
import imagekit from "../configs/imageKit.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import fs from "fs";

const generateToken = (userId) => {
    const payload = userId;
    return jwt.sign(payload, process.env.JWT_SECRET);
};

const uploadToImageKit = async (filePath, fileName, folder) => {
    const fileBuffer = fs.readFileSync(filePath);
    const response = await imagekit.upload({ file: fileBuffer, fileName, folder });
    return response;
};

export const registerIndependentDriver = async (req, res) => {
    try {
        const { 
            userName, 
            email, 
            password, 
            phone, 
            licenseNumber, 
            bio, 
            pricePerDay, 
            city 
        } = req.body;

        if (!userName || !email || !password || password.length < 8) {
            return res.json({ 
                success: false, 
                message: "Fill all user fields and password must be at least 8 characters" 
            });
        }

        if (!phone || !licenseNumber || !pricePerDay || !city) {
            return res.json({ 
                success: false, 
                message: "Fill all driver fields" 
            });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.json({ 
                success: false, 
                message: "User already exists" 
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: userName,
            email,
            password: hashedPassword,
            hasRoles: ["customer", "independent_driver"],
            currentRole: "independent_driver"
        });

        const driver = await IndependentDriver.create({
            user: user._id,
            name: userName,
            phone,
            licenseNumber,
            bio: bio || "",
            pricePerDay,
            city,
            status: "active",
            verification_status: "pending",
            isActive: false
        });

        const token = generateToken(user._id.toString());

        res.json({ 
            success: true, 
            message: "Independent driver registered. Awaiting admin approval.",
            token,
            driver 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const addDriverToExistingUser = async (req, res) => {
    try {
        const { _id, hasRoles, name } = req.user;
        const { phone, licenseNumber, bio, pricePerDay, city } = req.body;

        if (!phone || !licenseNumber || !pricePerDay || !city) {
            return res.json({ 
                success: false, 
                message: "Fill all driver fields" 
            });
        }

        if (hasRoles.includes("business_owner")) {
            return res.json({ 
                success: false, 
                message: "Business owners cannot register as independent drivers" 
            });
        }

        const existingDriver = await IndependentDriver.findOne({ user: _id });
        if (existingDriver) {
            return res.json({ 
                success: false, 
                message: "You are already registered as an independent driver" 
            });
        }

        const driver = await IndependentDriver.create({
            user: _id,
            name,
            phone,
            licenseNumber,
            bio: bio || "",
            pricePerDay,
            city,
            status: "active",
            verification_status: "pending",
            isActive: false
        });

        if (!hasRoles.includes("independent_driver")) {
            await User.findByIdAndUpdate(_id, {
                $push: { hasRoles: "independent_driver" },
                currentRole: "independent_driver"
            });
        }

        res.json({ 
            success: true, 
            message: "Independent driver registered. Awaiting admin approval.",
            driver 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getDriverProfile = async (req, res) => {
    try {
        const { _id } = req.user;

        const driver = await IndependentDriver.findOne({ user: _id }).populate("user", "-password");

        if (!driver) {
            return res.json({ 
                success: false, 
                message: "Driver profile not found" 
            });
        }

        res.json({ success: true, driver });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateDriverProfile = async (req, res) => {
    try {
        const { _id } = req.user;
        const { phone, bio, pricePerDay, city } = req.body;

        const driver = await IndependentDriver.findOne({ user: _id });

        if (!driver) {
            return res.json({ 
                success: false, 
                message: "Driver profile not found" 
            });
        }

        if (phone) driver.phone = phone;
        if (bio !== undefined) driver.bio = bio;
        if (pricePerDay) driver.pricePerDay = pricePerDay;
        if (city) driver.city = city;

        await driver.save();

        res.json({ 
            success: true, 
            message: "Driver profile updated",
            driver 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateBankDetails = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bank_name, account_number, account_name } = req.body;

        if (![bank_name, account_number, account_name].every(value => value?.trim())) {
            return res.json({ success: false, message: "Fill all bank detail fields" });
        }

        const driver = await IndependentDriver.findOneAndUpdate(
            { user: _id },
            {
                bank_name: bank_name.trim(),
                account_number: account_number.trim(),
                account_name: account_name.trim()
            },
            { new: true }
        );
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        res.json({
            success: true,
            message: "Bank details updated successfully",
            driver
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getDriverListings = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            city,
            name,
            minPrice,
            maxPrice,
            sortBy = "createdAt",
            sortOrder = "desc"
        } = req.query;

        const filter = {
            verification_status: "approved",
            isActive: true,
            status: "active"
        };

        if (city) filter.city = { $regex: city, $options: "i" };
        if (name) filter.name = { $regex: name, $options: "i" };

        if (minPrice || maxPrice) {
            filter.pricePerDay = {};
            if (minPrice) filter.pricePerDay.$gte = Number(minPrice);
            if (maxPrice) filter.pricePerDay.$lte = Number(maxPrice);
        }

        const allowedSortFields = ["pricePerDay", "createdAt"];
        const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
        const sortDir = sortOrder === "asc" ? 1 : -1;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [drivers, total] = await Promise.all([
            IndependentDriver.find(filter)
                .populate("user", "name email")
                .sort({ [sortField]: sortDir })
                .skip(skip)
                .limit(limitNum),
            IndependentDriver.countDocuments(filter)
        ]);

        const driverIds = drivers.map(d => d._id.toString());
        const attachments = await Attachment.find({
            entityType: "independent_driver",
            entityId: { $in: driverIds },
            category: "avatar"
        });

        const avatarMap = {};
        for (const att of attachments) {
            avatarMap[att.entityId] = att;
        }

        const driversWithAvatar = drivers.map(driver => ({
            ...driver.toObject(),
            avatar: avatarMap[driver._id.toString()] || null
        }));

        res.json({
            success: true,
            drivers: driversWithAvatar,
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

export const uploadFeePaymentProof = async (req, res) => {
    try {
        const { _id } = req.user;
        const { feeId } = req.body;

        if (!feeId) {
            return res.json({ success: false, message: "Fee ID is required" });
        }

        if (!req.file) {
            return res.json({ success: false, message: "Payment screenshot is required" });
        }

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const fee = await PlatformFees.findOne({ _id: feeId, independentDriver: driver._id });
        if (!fee) {
            return res.json({ success: false, message: "Fee record not found" });
        }

        if (fee.payment_status === "paid") {
            return res.json({ success: false, message: "This fee has already been paid" });
        }

        if (fee.proof_attachment) {
            const existing = await Attachment.findById(fee.proof_attachment);
            if (existing) {
                await imagekit.deleteFile(existing.fileId);
                await Attachment.findByIdAndDelete(existing._id);
            }
        }

        const ikResponse = await uploadToImageKit(
            req.file.path,
            req.file.originalname,
            "/fees/proofs"
        );

        const attachment = await Attachment.create({
            fileId: ikResponse.fileId,
            url: ikResponse.url,
            thumbnailUrl: ikResponse.thumbnailUrl || null,
            type: "image",
            category: "fee_payment_proof",
            entityType: "platform_fee",
            entityId: fee._id.toString(),
            size: ikResponse.size || null,
            format: ikResponse.fileType || null
        });

        fee.proof_attachment = attachment._id;
        fee.payment_status = "pending_verification";
        await fee.save();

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

export const getDriverFees = async (req, res) => {
    try {
        const { _id } = req.user;

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const fees = await PlatformFees.find({ independentDriver: driver._id })
            .populate("proof_attachment", "url")
            .sort({ createdAt: -1 });

        res.json({ success: true, fees });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
