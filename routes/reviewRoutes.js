import express from "express";
import { protect, requireRole } from "../middleware/auth.js";
import {
    reviewCarBooking,
    reviewDriverBooking,
    getCarReviews,
    getDriverReviews
} from "../controllers/reviewController.js";

const reviewRouter = express.Router();

reviewRouter.post('/car', protect, requireRole('customer'), reviewCarBooking);
reviewRouter.post('/driver', protect, requireRole('customer'), reviewDriverBooking);
reviewRouter.get('/car/:carId', getCarReviews);
reviewRouter.get('/driver/:driverId', getDriverReviews);

export default reviewRouter;
