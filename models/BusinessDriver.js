import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const businessDriverSchema = new mongoose.Schema({
    business: { 
        type: ObjectId, 
        ref: 'Business', 
        required: true 
    },
    user: { 
        type: ObjectId, 
        ref: 'User', 
        default: null 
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
    isOwnerSelf: { 
        type: Boolean, 
        default: false 
    }
}, { timestamps: true });

// Index for faster queries
businessDriverSchema.index({ business: 1 });
businessDriverSchema.index({ user: 1 });
businessDriverSchema.index({ verification_status: 1 });
businessDriverSchema.index({ status: 1 });

const BusinessDriver = mongoose.model('BusinessDriver', businessDriverSchema);

export default BusinessDriver;
