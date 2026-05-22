import express from "express";
import { protect, requireRole } from "../middleware/auth.js";
import {
    triggerFeeGeneration,
    getPlatformFees,
    verifyFeePayment,
    blockBusiness,
    unblockBusiness,
    blockDriver,
    unblockDriver,
    getPlatformSettings,
    updatePlatformSetting
} from "../controllers/adminController.js";

const adminRouter = express.Router();

adminRouter.post('/fees/generate', protect, requireRole('super_admin'), triggerFeeGeneration);
adminRouter.get('/fees', protect, requireRole('super_admin'), getPlatformFees);
adminRouter.post('/fees/verify', protect, requireRole('super_admin'), verifyFeePayment);

adminRouter.post('/business/block', protect, requireRole('super_admin'), blockBusiness);
adminRouter.post('/business/unblock', protect, requireRole('super_admin'), unblockBusiness);

adminRouter.post('/driver/block', protect, requireRole('super_admin'), blockDriver);
adminRouter.post('/driver/unblock', protect, requireRole('super_admin'), unblockDriver);

adminRouter.get('/settings', protect, requireRole('super_admin'), getPlatformSettings);
adminRouter.put('/settings', protect, requireRole('super_admin'), updatePlatformSetting);

export default adminRouter;
