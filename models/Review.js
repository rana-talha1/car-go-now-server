import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const reviewSchema = new mongoose.Schema({
    booking: { 
        type: ObjectId, 
        required: true,
        refPath: 'bookingType'
    },
    bookingType: { 
        type: String, 
        enum: ["car", "driver"], 
        required: true 
    },
    user: { 
        type: ObjectId, 
        ref: 'User', 
        required: true 
    },
    car: { 
        type: ObjectId, 
        ref: 'Car', 
        default: null 
    },
    businessDriver: { 
        type: ObjectId, 
        ref: 'BusinessDriver', 
        default: null 
    },
    independentDriver: { 
        type: ObjectId, 
        ref: 'IndependentDriver', 
        default: null 
    },
    rating: { 
        type: Number, 
        required: true, 
        min: 1, 
        max: 5 
    },
    comment: { 
        type: String, 
        default: '' 
    }
}, { timestamps: true });

// Validation: ensure correct fields are set based on bookingType
reviewSchema.pre('save', function(next) {
    if (this.bookingType === 'car') {
        if (!this.car) {
            return next(new Error('Car review must have a car reference'));
        }
    } else if (this.bookingType === 'driver') {
        if (!this.independentDriver) {
            return next(new Error('Driver review must have an independent driver reference'));
        }
    }
    next();
});

// Index for faster queries
reviewSchema.index(
    { booking: 1, bookingType: 1, user: 1 },
    { unique: true }
);
reviewSchema.index({ bookingType: 1 });
reviewSchema.index({ user: 1 });
reviewSchema.index({ car: 1 });
reviewSchema.index({ businessDriver: 1 });
reviewSchema.index({ independentDriver: 1 });
reviewSchema.index({ rating: 1 });

const Review = mongoose.model('Review', reviewSchema);

export default Review;
