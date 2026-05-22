import express from "express";
import { addBusinessToExistingUser, getBusinessProfile, registerBusinessOwner, updateBankDetails, updateBusinessProfile, uploadFeePaymentProof, getBusinessFees } from "../controllers/businessController.js";
import { getBusinessDashboard } from "../controllers/businessDashboardController.js";
import { protect, requireRole } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const businessRouter = express.Router();

businessRouter.post('/register-owner', registerBusinessOwner);
businessRouter.post('/add-business', protect, addBusinessToExistingUser);
businessRouter.get('/profile', protect, requireRole('business_owner'), getBusinessProfile);
businessRouter.put('/profile', protect, requireRole('business_owner'), updateBusinessProfile);
businessRouter.put('/bank-details', protect, requireRole('business_owner'), updateBankDetails);
businessRouter.get('/dashboard', protect, requireRole('business_owner'), getBusinessDashboard);
businessRouter.get('/fees', protect, requireRole('business_owner'), getBusinessFees);
businessRouter.post('/fees/upload-proof', protect, requireRole('business_owner'), upload.single('proof'), uploadFeePaymentProof);

export default businessRouter;
