import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const platformSettingsSchema = new mongoose.Schema({
    key: { 
        type: String, 
        required: true, 
        unique: true 
    },
    value: { 
        type: String, 
        required: true 
    },
    description: { 
        type: String, 
        default: '' 
    },
    updatedBy: { 
        type: ObjectId, 
        ref: 'User', 
        required: true 
    }
}, { timestamps: true });

const PlatformSettings = mongoose.model('PlatformSettings', platformSettingsSchema);

export default PlatformSettings;
