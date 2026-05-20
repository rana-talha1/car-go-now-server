import Business from "../models/Business.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const generateToken = (userId) => {
    const payload = userId;
    return jwt.sign(payload, process.env.JWT_SECRET);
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
