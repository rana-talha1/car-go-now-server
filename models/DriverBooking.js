import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const driverBookingSchema = new mongoose.Schema({
    independentDriver: { 
        type: ObjectId, 
        ref: 'IndependentDriver', 
        required: true 
    },
    user: { 
        type: ObjectId, 
        ref: 'User', 
        required: true 
    },
    startDate: { 
        type: Date, 
        required: true 
    },
    endDate: { 
        type: Date, 
        required: true 
    },
    status: { 
        type: String, 
        enum: ["awaiting_payment_proof", "pending", "confirmed", "rejected", "completed", "cancelled"], 
        default: "pending" 
    },
    price: { 
        type: Number, 
        required: true 
    },
    description: { 
        type: String, 
        default: '' 
    },
    rejectionReason: {
        type: String,
        default: ""
    },
    paymentMethod: { 
        type: String, 
        enum: ["cash", "prepaid"], 
        required: true 
    },
    paymentStatus: { 
        type: String, 
        enum: ["unpaid", "awaiting_proof", "pending_verification", "paid"], 
        default: "unpaid" 
    },
    payment_proof: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Attachment', 
        default: null 
    },
    paymentProofExpiresAt: {
        type: Date,
        default: null
    },
    confirmedAt: { 
        type: Date, 
        default: null 
    },
    completedAt: { 
        type: Date, 
        default: null 
    }
}, { timestamps: true });

// Index for faster queries
driverBookingSchema.index({ independentDriver: 1 });
driverBookingSchema.index({ user: 1 });
driverBookingSchema.index({ status: 1 });
driverBookingSchema.index({ startDate: 1, endDate: 1 });
driverBookingSchema.index({ status: 1, paymentProofExpiresAt: 1 });

const DriverBooking = mongoose.model('DriverBooking', driverBookingSchema);

export default DriverBooking;
