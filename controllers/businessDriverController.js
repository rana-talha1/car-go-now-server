import BusinessDriver from "../models/BusinessDriver.js";
import Business from "../models/Business.js";
import Attachment from "../models/Attachment.js";
import imagekit from "../configs/imageKit.js";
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

export const addBusinessDriver = async (req, res) => {
    try {
        const { _id } = req.user;
        const { name, phone, licenseNumber } = req.body;

        if (!name || !phone || !licenseNumber) {
            return res.json({
                success: false,
                message: "Fill all driver fields"
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({
                success: false,
                message: "Business not found. Register a business first."
            });
        }

        if (business.status === "blocked") {
            return res.json({
                success: false,
                message: "Your business account is blocked"
            });
        }

        const driver = await BusinessDriver.create({
            business: business._id,
            user: null,
            name,
            phone,
            licenseNumber,
            status: "active",
            verification_status: "pending",
            isOwnerSelf: false
        });

        const licenseDocuments = [];
        const files = req.files || [];

        for (const file of files) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/business-drivers/licenses"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: ikResponse.thumbnailUrl || null,
                type: "document",
                category: "driver_license",
                entityType: "business_driver",
                entityId: driver._id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            licenseDocuments.push(attachment);
        }

        res.json({
            success: true,
            message: "Driver added successfully. Awaiting admin approval.",
            driver,
            licenseDocuments
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const addOwnerAsDriver = async (req, res) => {
    try {
        const { _id, name } = req.user;
        const { phone, licenseNumber } = req.body;

        if (!phone || !licenseNumber) {
            return res.json({
                success: false,
                message: "Fill all driver fields"
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({
                success: false,
                message: "Business not found"
            });
        }

        const existingOwnerDriver = await BusinessDriver.findOne({
            business: business._id,
            isOwnerSelf: true
        });

        if (existingOwnerDriver) {
            return res.json({
                success: false,
                message: "You are already registered as a driver"
            });
        }

        const driver = await BusinessDriver.create({
            business: business._id,
            user: _id,
            name,
            phone,
            licenseNumber,
            status: "active",
            verification_status: "pending",
            isOwnerSelf: true
        });

        const licenseDocuments = [];
        const files = req.files || [];

        for (const file of files) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/business-drivers/licenses"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: ikResponse.thumbnailUrl || null,
                type: "document",
                category: "driver_license",
                entityType: "business_driver",
                entityId: driver._id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            licenseDocuments.push(attachment);
        }

        res.json({
            success: true,
            message: "You are registered as a driver. Awaiting admin approval.",
            driver,
            licenseDocuments
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getBusinessDrivers = async (req, res) => {
    try {
        const { _id } = req.user;

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({
                success: false,
                message: "Business not found"
            });
        }

        const drivers = await BusinessDriver.find({ business: business._id })
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        const driverIds = drivers.map(d => d._id.toString());
        const attachments = await Attachment.find({
            entityType: "business_driver",
            entityId: { $in: driverIds },
            category: "driver_license"
        });

        const licenseMap = {};
        for (const att of attachments) {
            if (!licenseMap[att.entityId]) licenseMap[att.entityId] = [];
            licenseMap[att.entityId].push(att);
        }

        const driversWithLicenses = drivers.map(driver => ({
            ...driver.toObject(),
            licenseDocuments: licenseMap[driver._id.toString()] || []
        }));

        res.json({ success: true, drivers: driversWithLicenses });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateBusinessDriver = async (req, res) => {
    try {
        const { _id } = req.user;
        const { driverId, name, phone, licenseNumber } = req.body;

        if (!driverId) {
            return res.json({
                success: false,
                message: "Driver ID is required"
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({
                success: false,
                message: "Business not found"
            });
        }

        const driver = await BusinessDriver.findOne({
            _id: driverId,
            business: business._id
        });

        if (!driver) {
            return res.json({
                success: false,
                message: "Driver not found or unauthorized"
            });
        }

        if (driver.isOwnerSelf) {
            return res.json({
                success: false,
                message: "Cannot update owner driver profile from here"
            });
        }

        if (name) driver.name = name;
        if (phone) driver.phone = phone;
        if (licenseNumber) driver.licenseNumber = licenseNumber;

        await driver.save();

        res.json({
            success: true,
            message: "Driver updated successfully",
            driver
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const toggleDriverStatus = async (req, res) => {
    try {
        const { _id } = req.user;
        const { driverId } = req.body;

        if (!driverId) {
            return res.json({
                success: false,
                message: "Driver ID is required"
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({
                success: false,
                message: "Business not found"
            });
        }

        const driver = await BusinessDriver.findOne({
            _id: driverId,
            business: business._id
        });

        if (!driver) {
            return res.json({
                success: false,
                message: "Driver not found or unauthorized"
            });
        }

        driver.status = driver.status === "active" ? "inactive" : "active";
        await driver.save();

        res.json({
            success: true,
            message: `Driver ${driver.status === "active" ? "activated" : "deactivated"}`,
            driver
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const deleteBusinessDriver = async (req, res) => {
    try {
        const { _id } = req.user;
        const { driverId } = req.body;

        if (!driverId) {
            return res.json({
                success: false,
                message: "Driver ID is required"
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({
                success: false,
                message: "Business not found"
            });
        }

        const driver = await BusinessDriver.findOne({
            _id: driverId,
            business: business._id
        });

        if (!driver) {
            return res.json({
                success: false,
                message: "Driver not found or unauthorized"
            });
        }

        if (driver.isOwnerSelf) {
            return res.json({
                success: false,
                message: "Cannot delete owner driver profile"
            });
        }

        const attachments = await Attachment.find({
            entityType: "business_driver",
            entityId: driverId
        });

        for (const att of attachments) {
            await imagekit.deleteFile(att.fileId);
        }
        await Attachment.deleteMany({ entityType: "business_driver", entityId: driverId });

        await BusinessDriver.findByIdAndDelete(driverId);

        res.json({
            success: true,
            message: "Driver deleted successfully"
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const deleteDriverLicense = async (req, res) => {
    try {
        const { _id } = req.user;
        const { driverId, attachmentId } = req.body;

        if (!driverId || !attachmentId) {
            return res.json({ success: false, message: "driverId and attachmentId are required" });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const driver = await BusinessDriver.findOne({ _id: driverId, business: business._id });
        if (!driver) {
            return res.json({ success: false, message: "Driver not found or unauthorized" });
        }

        const attachment = await Attachment.findOne({
            _id: attachmentId,
            entityType: "business_driver",
            entityId: driverId,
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
