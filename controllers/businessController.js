import Business from "../models/Business.js";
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

export const registerBusinessOwner = async (req, res) => {
    try {
        const { 
            userName, 
            email, 
            password, 
            businessName, 
            phone, 
            address, 
            city, 
            country 
        } = req.body;

        if (!userName || !email || !password || password.length < 8) {
            return res.json({ 
                success: false, 
                message: "Fill all user fields and password must be at least 8 characters" 
            });
        }

        if (!businessName || !phone || !address || !city || !country) {
            return res.json({ 
                success: false, 
                message: "Fill all business fields" 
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
            hasRoles: ["customer", "business_owner"],
            currentRole: "business_owner"
        });

        const business = await Business.create({
            owner: user._id,
            name: businessName,
            phone,
            address,
            city,
            country,
            status: "active"
        });

        const token = generateToken(user._id.toString());

        res.json({ 
            success: true, 
            message: "Business owner registered successfully",
            token,
            business 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const addBusinessToExistingUser = async (req, res) => {
    try {
        const { _id, hasRoles } = req.user;
        const { name, phone, address, city, country } = req.body;

        if (!name || !phone || !address || !city || !country) {
            return res.json({ 
                success: false, 
                message: "Fill all the fields" 
            });
        }

        const existingBusiness = await Business.findOne({ owner: _id });
        if (existingBusiness) {
            return res.json({ 
                success: false, 
                message: "You already have a business registered" 
            });
        }

        const business = await Business.create({
            owner: _id,
            name,
            phone,
            address,
            city,
            country,
            status: "active"
        });

        if (!hasRoles.includes("business_owner")) {
            await User.findByIdAndUpdate(_id, {
                $push: { hasRoles: "business_owner" },
                currentRole: "business_owner"
            });
        }

        res.json({ 
            success: true, 
            message: "Business registered successfully",
            business 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getBusinessProfile = async (req, res) => {
    try {
        const { _id } = req.user;

        const business = await Business.findOne({ owner: _id }).populate("owner", "-password");

        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found" 
            });
        }

        res.json({ success: true, business });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateBankDetails = async (req, res) => {
    try {
        const { _id } = req.user;
        const { bank_name, account_number, account_name } = req.body;

        if (!bank_name || !account_number || !account_name) {
            return res.json({ success: false, message: "Fill all bank detail fields" });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        business.bank_name = bank_name;
        business.account_number = account_number;
        business.account_name = account_name;
        await business.save();

        res.json({
            success: true,
            message: "Bank details updated successfully",
            business
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateBusinessProfile = async (req, res) => {
    try {
        const { _id } = req.user;
        const { name, phone, address, city, country } = req.body;

        const business = await Business.findOne({ owner: _id });

        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found" 
            });
        }

        if (name) business.name = name;
        if (phone) business.phone = phone;
        if (address) business.address = address;
        if (city) business.city = city;
        if (country) business.country = country;

        await business.save();

        res.json({ 
            success: true, 
            message: "Business profile updated",
            business 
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

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const fee = await PlatformFees.findOne({ _id: feeId, business: business._id });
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

export const getBusinessFees = async (req, res) => {
    try {
        const { _id } = req.user;

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const fees = await PlatformFees.find({ business: business._id })
            .populate("proof_attachment", "url")
            .sort({ createdAt: -1 });

        res.json({ success: true, fees });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
