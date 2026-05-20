import BusinessDriver from "../models/BusinessDriver.js";
import Business from "../models/Business.js";
import User from "../models/User.js";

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

        res.json({ 
            success: true, 
            message: "Driver added successfully. Awaiting admin approval.",
            driver 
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

        res.json({ 
            success: true, 
            message: "You are registered as a driver. Awaiting admin approval.",
            driver 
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
            .populate("user", "name email image")
            .sort({ createdAt: -1 });

        res.json({ success: true, drivers });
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
