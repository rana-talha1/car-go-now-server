import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const carSchema = new mongoose.Schema({
    business: { 
        type: ObjectId, 
        ref: 'Business', 
        required: true 
    },
    brand: { 
        type: String, 
        required: true 
    },
    model: { 
        type: String, 
        required: true 
    },
    year: { 
        type: Number, 
        required: true 
    },
    category: { 
        type: String, 
        required: true 
    },
    seating_capacity: { 
        type: Number, 
        required: true 
    },
    fuel_type: { 
        type: String, 
        required: true 
    },
    transmission: { 
        type: String, 
        required: true 
    },
    pricePerDay: { 
        type: Number, 
        required: true 
    },
    location: { 
        type: String, 
        required: true 
    },
    description: { 
        type: String, 
        required: true 
    },
    verification_status: { 
        type: String, 
        enum: ["pending", "approved", "rejected"], 
        default: "pending" 
    },
    isAvailable: {
        type: Boolean,
        default: true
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
carSchema.index({ business: 1 });
carSchema.index({ verification_status: 1 });
carSchema.index({ isAvailable: 1 });
carSchema.index({ category: 1 });
carSchema.index({ location: 1 });
carSchema.index({ pricePerDay: 1 });

const Car = mongoose.model('Car', carSchema);

export default Car;
