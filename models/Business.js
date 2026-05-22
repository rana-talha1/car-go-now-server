import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const businessSchema = new mongoose.Schema({
    owner: { 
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
    address: { 
        type: String, 
        required: true 
    },
    city: { 
        type: String, 
        required: true 
    },
    country: { 
        type: String, 
        required: true 
    },
    status: { 
        type: String, 
        enum: ["active", "blocked"], 
        default: "active" 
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
    }
}, { timestamps: true });

// Index for faster queries
businessSchema.index({ owner: 1 });
businessSchema.index({ city: 1 });
businessSchema.index({ status: 1 });

const Business = mongoose.model('Business', businessSchema);

export default Business;
