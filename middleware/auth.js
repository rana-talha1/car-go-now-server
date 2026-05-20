import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
    const token = req.headers.authorization;
    if (!token) {
        return res.json({ success: false, message: "not authorized" });
    }
    try {
        const userId = jwt.verify(token, process.env.JWT_SECRET);

        if (!userId) {
            return res.json({ success: false, message: "not authorized" });
        }
        req.user = await User.findById(userId).select("-password");
        next();
    } catch (error) {
        return res.json({ success: false, message: "not authorized" });
    }
};

export const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.json({ success: false, message: "not authorized" });
        }

        const hasRole = allowedRoles.some(role => req.user.hasRoles.includes(role));
        
        if (!hasRole) {
            return res.json({ 
                success: false, 
                message: "insufficient permissions" 
            });
        }

        next();
    };
};

export const requireCurrentRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.json({ success: false, message: "not authorized" });
        }

        if (!allowedRoles.includes(req.user.currentRole)) {
            return res.json({ 
                success: false, 
                message: `access denied. required role: ${allowedRoles.join(' or ')}` 
            });
        }

        next();
    };
};