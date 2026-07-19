import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const independentDriverSchema = new mongoose.Schema({
    user: { 
        type: ObjectId, 
        ref: 'User', 
        required: true 
    },
    name: { 
        type: String, 
        required: true 
    },
    phone: { 
        type: String, 
        required: true 
    },
    licenseNumber: { 
        type: String, 
        required: true 
    },
    bio: { 
        type: String, 
        default: '' 
    },
    pricePerDay: { 
        type: Number, 
        required: true 
    },
    city: { 
        type: String, 
        required: true 
    },
    status: { 
        type: String, 
        enum: ["active", "inactive"], 
        default: "active" 
    },
    verification_status: { 
        type: String, 
        enum: ["pending", "approved", "rejected"], 
        default: "pending" 
    },
    isActive: { 
        type: Boolean, 
        default: false 
    },
    bank_name: { 
        type: String, 
        default: null 
    },
    account_number: { 
        type: String, 
        default: null 
    },
    account_name: { 
        type: String, 
        default: null 
    },
    bookingLock: {
        type: {
            token: String,
            expiresAt: Date
        },
        default: null,
        select: false
    }
}, { timestamps: true });

// Index for faster queries
independentDriverSchema.index({ user: 1 });
independentDriverSchema.index({ city: 1 });
independentDriverSchema.index({ verification_status: 1 });
independentDriverSchema.index({ isActive: 1 });
independentDriverSchema.index({ pricePerDay: 1 });

const IndependentDriver = mongoose.model('IndependentDriver', independentDriverSchema);

export default IndependentDriver;
