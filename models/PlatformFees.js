import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const platformFeesSchema = new mongoose.Schema({
    business: { 
        type: ObjectId, 
        ref: 'Business', 
        default: null 
    },
    independentDriver: { 
        type: ObjectId, 
        ref: 'IndependentDriver', 
        default: null 
    },
    entity_type: { 
        type: String, 
        enum: ["business", "independent_driver"], 
        required: true 
    },
    settings_ref: { 
        type: String, 
        required: true 
    },
    period: { 
        type: String, 
        required: true 
    },
    gross_earning: { 
        type: Number, 
        required: true 
    },
    fee_percentage: { 
        type: Number, 
        required: true 
    },
    fee_amount: { 
        type: Number, 
        required: true 
    },
    payment_status: { 
        type: String, 
        enum: ["unpaid", "pending_verification", "paid"], 
        default: "unpaid" 
    },
    proof_attachment: { 
        type: ObjectId, 
        ref: 'Attachment', 
        default: null 
    },
    dueAt: { 
        type: Date, 
        required: true 
    },
    paidAt: { 
        type: Date, 
        default: null 
    }
}, { timestamps: true });

// Validation: exactly one of business or independentDriver must be set
platformFeesSchema.pre('save', function(next) {
    const hasBusinessId = this.business != null;
    const hasIndependentDriverId = this.independentDriver != null;
    
    if (hasBusinessId && hasIndependentDriverId) {
        next(new Error('Platform fee cannot have both business_id and independent_driver_id'));
    } else if (!hasBusinessId && !hasIndependentDriverId) {
        next(new Error('Platform fee must have either business_id or independent_driver_id'));
    } else {
        next();
    }
});

// Index for faster queries
platformFeesSchema.index(
    { business: 1, period: 1 },
    { unique: true, partialFilterExpression: { business: { $type: "objectId" } } }
);
platformFeesSchema.index(
    { independentDriver: 1, period: 1 },
    { unique: true, partialFilterExpression: { independentDriver: { $type: "objectId" } } }
);
platformFeesSchema.index({ entity_type: 1 });
platformFeesSchema.index({ payment_status: 1 });
platformFeesSchema.index({ dueAt: 1 });
platformFeesSchema.index({ period: 1 });

const PlatformFees = mongoose.model('PlatformFees', platformFeesSchema);

export default PlatformFees;
