import express from "express";
import { 
    addDriverToExistingUser, 
    getDriverListings,
    getDriverProfile, 
    registerIndependentDriver, 
    updateDriverProfile,
    updateBankDetails,
    uploadFeePaymentProof,
    getDriverFees
} from "../controllers/independentDriverController.js";
import { getDriverDashboard } from "../controllers/driverDashboardController.js";
import { protect, requireRole } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const independentDriverRouter = express.Router();

independentDriverRouter.post('/register-driver', registerIndependentDriver);
independentDriverRouter.post('/add-driver', protect, addDriverToExistingUser);
independentDriverRouter.get('/profile', protect, requireRole('independent_driver'), getDriverProfile);
independentDriverRouter.put('/profile', protect, requireRole('independent_driver'), updateDriverProfile);
independentDriverRouter.put('/bank-details', protect, requireRole('independent_driver'), updateBankDetails);
independentDriverRouter.get('/listings', getDriverListings);
independentDriverRouter.get('/dashboard', protect, requireRole('independent_driver'), getDriverDashboard);
independentDriverRouter.get('/fees', protect, requireRole('independent_driver'), getDriverFees);
independentDriverRouter.post('/fees/upload-proof', protect, requireRole('independent_driver'), upload.single('proof'), uploadFeePaymentProof);

export default independentDriverRouter;
