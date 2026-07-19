import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: true 
    },
    email: { 
        type: String, 
        required: true, 
        unique: true 
    },
    password: { 
        type: String, 
        required: true 
    },
    hasRoles: { 
        type: [String], 
        enum: ["customer", "business_owner", "independent_driver", "super_admin"], 
        default: ["customer"] 
    },
    currentRole: { 
        type: String, 
        enum: ["customer", "business_owner", "independent_driver", "super_admin"], 
        default: "customer" 
    },
    isVerified: { 
        type: Boolean, 
        default: false 
    },
    verificationStatus: { 
        type: String, 
        enum: ["pending", "approved", "rejected"], 
        default: "pending" 
    },
    image: {
        type: String,
        default: ''
    },
    passwordResetToken: {
        type: String,
        select: false
    },
    passwordResetExpires: {
        type: Date,
        select: false
    }
}, { timestamps: true });

// Index for faster queries
userSchema.index({ hasRoles: 1 });
userSchema.index({ currentRole: 1 });
userSchema.index({ verificationStatus: 1 });

const User = mongoose.model('User', userSchema);

export default User;
