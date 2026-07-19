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
    updatePlatformSetting,
    verifyBookingPayment,
    verifyUserLicense,
    rejectUserLicense,
    approveBusiness,
    rejectBusiness,
    approveDriver,
    rejectDriver,
    approveBusinessDriver,
    rejectBusinessDriver,
    approveCar,
    rejectCar,
    getPendingApprovals,
    getAllBusinesses,
    getAllDrivers,
    getAllBusinessDrivers,
    getAllCars,
    getAllUsers,
    getAllBookings,
    getPendingLicenses,
    getAdminDashboard
} from "../controllers/adminController.js";

const adminRouter = express.Router();

adminRouter.get('/dashboard', protect, requireRole('super_admin'), getAdminDashboard);

adminRouter.post('/fees/generate', protect, requireRole('super_admin'), triggerFeeGeneration);
adminRouter.get('/fees', protect, requireRole('super_admin'), getPlatformFees);
adminRouter.post('/fees/verify', protect, requireRole('super_admin'), verifyFeePayment);

adminRouter.post('/business/block', protect, requireRole('super_admin'), blockBusiness);
adminRouter.post('/business/unblock', protect, requireRole('super_admin'), unblockBusiness);

adminRouter.post('/driver/block', protect, requireRole('super_admin'), blockDriver);
adminRouter.post('/driver/unblock', protect, requireRole('super_admin'), unblockDriver);

adminRouter.get('/settings', protect, requireRole('super_admin'), getPlatformSettings);
adminRouter.put('/settings', protect, requireRole('super_admin'), updatePlatformSetting);

adminRouter.post('/booking/verify-payment', protect, requireRole('super_admin'), verifyBookingPayment);

adminRouter.post('/user/verify-license', protect, requireRole('super_admin'), verifyUserLicense);
adminRouter.post('/user/reject-license', protect, requireRole('super_admin'), rejectUserLicense);

adminRouter.post('/business/approve', protect, requireRole('super_admin'), approveBusiness);
adminRouter.post('/business/reject', protect, requireRole('super_admin'), rejectBusiness);

adminRouter.post('/driver/approve', protect, requireRole('super_admin'), approveDriver);
adminRouter.post('/driver/reject', protect, requireRole('super_admin'), rejectDriver);

adminRouter.post('/business-driver/approve', protect, requireRole('super_admin'), approveBusinessDriver);
adminRouter.post('/business-driver/reject', protect, requireRole('super_admin'), rejectBusinessDriver);

adminRouter.post('/car/approve', protect, requireRole('super_admin'), approveCar);
adminRouter.post('/car/reject', protect, requireRole('super_admin'), rejectCar);

adminRouter.get('/pending-approvals', protect, requireRole('super_admin'), getPendingApprovals);
adminRouter.get('/businesses', protect, requireRole('super_admin'), getAllBusinesses);
adminRouter.get('/drivers', protect, requireRole('super_admin'), getAllDrivers);
adminRouter.get('/business-drivers', protect, requireRole('super_admin'), getAllBusinessDrivers);
adminRouter.get('/cars', protect, requireRole('super_admin'), getAllCars);
adminRouter.get('/users', protect, requireRole('super_admin'), getAllUsers);
adminRouter.get('/bookings', protect, requireRole('super_admin'), getAllBookings);
adminRouter.get('/pending-licenses', protect, requireRole('super_admin'), getPendingLicenses);

export default adminRouter;
