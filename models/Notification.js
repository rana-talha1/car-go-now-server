import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema({
    user: { 
        type: ObjectId, 
        ref: 'User', 
        required: true 
    },
    title: { 
        type: String, 
        required: true 
    },
    body: { 
        type: String, 
        required: true 
    },
    type: { 
        type: String, 
        enum: [
            "booking_confirmed",
            "booking_rejected",
            "driver_assigned",
            "account_approved",
            "account_rejected",
            "account_blocked",
            "account_unblocked",
            "fee_due",
            "fee_verified",
            "license_approved",
            "license_rejected",
            "car_approved",
            "car_rejected",
            "booking_request_received",
            "payment_proof_received",
            "payment_verified"
        ], 
        required: true 
    },
    isRead: { 
        type: Boolean, 
        default: false 
    },
    entityType: { 
        type: String, 
        enum: [
            "car_booking",
            "driver_booking",
            "platform_fee",
            "car",
            "business_driver",
            "independent_driver",
            "user"
        ], 
        required: true 
    },
    entityId: { 
        type: String, 
        required: true 
    }
}, { timestamps: true });

notificationSchema.index({ user: 1 });
notificationSchema.index({ isRead: 1 });
notificationSchema.index({ type: 1 });
notificationSchema.index({ entityType: 1, entityId: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
