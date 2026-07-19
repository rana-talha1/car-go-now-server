import User from "../models/User.js";
import Attachment from "../models/Attachment.js";
import imagekit from "../configs/imageKit.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import fs from "fs";

const generateToken = (userId) => {
    const payload = userId;
    return jwt.sign(payload, process.env.JWT_SECRET);
};

const uploadToImageKit = async (filePath, fileName, folder) => {
    const fileBuffer = fs.readFileSync(filePath);
    const response = await imagekit.upload({
        file: fileBuffer,
        fileName,
        folder
    });
    return response;
};

export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password || password.length < 8) {
            return res.json({ success: false, message: "Fill all the fields" });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.json({ success: false, message: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ 
            name, 
            email, 
            password: hashedPassword,
            hasRoles: ["customer"],
            currentRole: "customer"
        });
        const token = generateToken(user._id.toString());
        res.json({ success: true, token });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Invalid Credentials" });
        }
        const token = generateToken(user._id.toString());
        res.json({ success: true, token });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getUserData = async (req, res) => {
    try {
        const { user } = req;
        res.json({ success: true, user });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const switchRole = async (req, res) => {
    try {
        const { _id, hasRoles } = req.user;
        const { role } = req.body;

        if (!hasRoles.includes(role)) {
            return res.json({ 
                success: false, 
                message: "You don't have access to this role" 
            });
        }

        await User.findByIdAndUpdate(_id, { currentRole: role });
        res.json({ success: true, message: "Role switched successfully" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const uploadDrivingLicense = async (req, res) => {
    try {
        const { _id } = req.user;

        if (!req.files || req.files.length === 0) {
            return res.json({ success: false, message: "At least one license document is required" });
        }

        const uploadedAttachments = [];
        for (const file of req.files) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/users/licenses"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: ikResponse.thumbnailUrl || null,
                type: "document",
                category: "driver_license",
                entityType: "user",
                entityId: _id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            uploadedAttachments.push(attachment);
        }

        await User.findByIdAndUpdate(_id, {
            isVerified: false,
            verificationStatus: "pending"
        });

        res.json({
            success: true,
            message: "License uploaded successfully. Awaiting admin approval.",
            attachments: uploadedAttachments
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const deleteDrivingLicense = async (req, res) => {
    try {
        const { _id, isVerified } = req.user;
        const { attachmentId } = req.body;

        if (isVerified) {
            return res.json({ success: false, message: "Verified users cannot delete their license documents" });
        }

        if (!attachmentId) {
            return res.json({ success: false, message: "Attachment ID is required" });
        }

        const attachment = await Attachment.findOne({
            _id: attachmentId,
            entityType: "user",
            entityId: _id.toString(),
            category: "driver_license"
        });

        if (!attachment) {
            return res.json({ success: false, message: "Attachment not found" });
        }

        await imagekit.deleteFile(attachment.fileId);
        await Attachment.findByIdAndDelete(attachmentId);

        res.json({ success: true, message: "License document deleted successfully" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getMyLicenses = async (req, res) => {
    try {
        const { _id } = req.user;

        const attachments = await Attachment.find({
            entityType: "user",
            entityId: _id.toString(),
            category: "driver_license"
        }).sort({ createdAt: -1 });

        res.json({ success: true, attachments });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
