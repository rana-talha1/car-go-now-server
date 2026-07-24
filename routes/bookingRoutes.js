import express from "express";
import { protect, requireRole } from "../middleware/auth.js";
import upload from "../middleware/multer.js";
import {
    createCarBooking,
    uploadPaymentProof,
    getUserBookings,
    cancelBooking,
    getCarBookingById,
    getCarAvailability,
    createDriverBooking,
    uploadDriverBookingPaymentProof,
    getUserDriverBookings,
    cancelDriverBooking,
    getDriverBookingById,
    getDriverAvailability
} from "../controllers/userBookingController.js";
import {
    getBusinessBookings,
    getBookingById,
    confirmBooking,
    rejectBooking,
    markPickedUp,
    markCompleted
} from "../controllers/ownerBookingController.js";
import {
    getDriverBookings,
    getDriverBookingById as getDriverOwnBookingById,
    confirmDriverBooking,
    rejectDriverBooking,
    markDriverBookingCompleted
} from "../controllers/driverBookingController.js";

const bookingRouter = express.Router();

bookingRouter.get('/car/:carId/availability', getCarAvailability);
bookingRouter.post('/car/create', protect, requireRole('customer'), createCarBooking);
bookingRouter.post('/car/upload-payment-proof', protect, requireRole('customer'), upload.single('proof'), uploadPaymentProof);
bookingRouter.get('/car/my-bookings', protect, requireRole('customer'), getUserBookings);
bookingRouter.get('/car/:bookingId', protect, requireRole('customer'), getCarBookingById);
bookingRouter.post('/car/cancel', protect, requireRole('customer'), cancelBooking);

bookingRouter.get('/driver/:driverId/availability', getDriverAvailability);
bookingRouter.post('/driver/create', protect, requireRole('customer'), createDriverBooking);
bookingRouter.post('/driver/upload-payment-proof', protect, requireRole('customer'), upload.single('proof'), uploadDriverBookingPaymentProof);
bookingRouter.get('/driver/my-bookings', protect, requireRole('customer'), getUserDriverBookings);
bookingRouter.get('/driver/detail/:bookingId', protect, requireRole('customer'), getDriverBookingById);
bookingRouter.post('/driver/cancel', protect, requireRole('customer'), cancelDriverBooking);

bookingRouter.get('/owner', protect, requireRole('business_owner'), getBusinessBookings);
bookingRouter.get('/owner/:bookingId', protect, requireRole('business_owner'), getBookingById);
bookingRouter.post('/owner/confirm', protect, requireRole('business_owner'), confirmBooking);
bookingRouter.post('/owner/reject', protect, requireRole('business_owner'), rejectBooking);
bookingRouter.post('/owner/picked-up', protect, requireRole('business_owner'), markPickedUp);
bookingRouter.post('/owner/complete', protect, requireRole('business_owner'), markCompleted);

bookingRouter.get('/driver-manage', protect, requireRole('independent_driver'), getDriverBookings);
bookingRouter.get('/driver-manage/:bookingId', protect, requireRole('independent_driver'), getDriverOwnBookingById);
bookingRouter.post('/driver-manage/confirm', protect, requireRole('independent_driver'), confirmDriverBooking);
bookingRouter.post('/driver-manage/reject', protect, requireRole('independent_driver'), rejectDriverBooking);
bookingRouter.post('/driver-manage/complete', protect, requireRole('independent_driver'), markDriverBookingCompleted);

export default bookingRouter;
