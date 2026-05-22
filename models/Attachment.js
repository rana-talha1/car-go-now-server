import mongoose from "mongoose";

const attachmentSchema = new mongoose.Schema({
    fileId: { 
        type: String, 
        required: true 
    },
    url: { 
        type: String, 
        required: true 
    },
    thumbnailUrl: { 
        type: String, 
        default: null 
    },
    type: { 
        type: String, 
        enum: ["image", "document"], 
        required: true 
    },
    category: { 
        type: String, 
        enum: [
            "avatar", 
            "driver_license", 
            "car_image", 
            "business_logo", 
            "car_document", 
            "booking_receipt", 
            "booking_payment_proof",
            "fee_payment_proof"
        ], 
        required: true 
    },
    entityType: { 
        type: String, 
        enum: [
            "user", 
            "business", 
            "car", 
            "business_driver", 
            "independent_driver", 
            "car_booking", 
            "driver_booking", 
            "platform_fee"
        ], 
        required: true 
    },
    entityId: { 
        type: String, 
        required: true 
    },
    size: { 
        type: Number, 
        default: null 
    },
    format: { 
        type: String, 
        default: null 
    }
}, { timestamps: true });

// Index for faster queries
attachmentSchema.index({ entityType: 1, entityId: 1 });
attachmentSchema.index({ category: 1 });
attachmentSchema.index({ fileId: 1 });

const Attachment = mongoose.model('Attachment', attachmentSchema);

export default Attachment;
