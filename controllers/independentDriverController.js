import IndependentDriver from "../models/IndependentDriver.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const generateToken = (userId) => {
    const payload = userId;
    return jwt.sign(payload, process.env.JWT_SECRET);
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

export const getAvailableDrivers = async (req, res) => {
    try {
        const { city } = req.query;

        const query = {
            verification_status: "approved",
            isActive: true,
            status: "active"
        };

        if (city) {
            query.city = city;
        }

        const drivers = await IndependentDriver.find(query)
            .populate("user", "name email image")
            .sort({ pricePerDay: 1 });

        res.json({ success: true, drivers });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
