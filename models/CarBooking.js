import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const carBookingSchema = new mongoose.Schema({
    car: { 
        type: ObjectId, 
        ref: 'Car', 
        required: true 
    },
    user: { 
        type: ObjectId, 
        ref: 'User', 
        required: true 
    },
    business: { 
        type: ObjectId, 
        ref: 'Business', 
        required: true 
    },
    businessDriver: { 
        type: ObjectId, 
        ref: 'BusinessDriver', 
        default: null 
    },
    withDriver: { 
        type: Boolean, 
        required: true 
    },
    pickupDate: { 
        type: Date, 
        required: true 
    },
    returnDate: { 
        type: Date, 
        required: true 
    },
    pickupTime: { 
        type: String, 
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
    assignedAt: { 
        type: Date, 
        default: null 
    },
    pickedUpAt: { 
        type: Date, 
        default: null 
    },
    completedAt: { 
        type: Date, 
        default: null 
    }
}, { timestamps: true });

// Index for faster queries
carBookingSchema.index({ car: 1 });
carBookingSchema.index({ user: 1 });
carBookingSchema.index({ business: 1 });
carBookingSchema.index({ businessDriver: 1 });
carBookingSchema.index({ status: 1 });
carBookingSchema.index({ pickupDate: 1, returnDate: 1 });
carBookingSchema.index({ status: 1, paymentProofExpiresAt: 1 });

const CarBooking = mongoose.model('CarBooking', carBookingSchema);

export default CarBooking;
