import express from "express";
import {
    addBusinessDriver,
    addOwnerAsDriver,
    deleteBusinessDriver,
    deleteDriverLicense,
    getBusinessDrivers,
    toggleDriverStatus,
    updateBusinessDriver
} from "../controllers/businessDriverController.js";
import { protect, requireRole } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const businessDriverRouter = express.Router();

businessDriverRouter.post('/add-driver', protect, requireRole('business_owner'), upload.array('licenses', 5), addBusinessDriver);
businessDriverRouter.post('/add-owner-as-driver', protect, requireRole('business_owner'), upload.array('licenses', 5), addOwnerAsDriver);
businessDriverRouter.get('/list', protect, requireRole('business_owner'), getBusinessDrivers);
businessDriverRouter.put('/update', protect, requireRole('business_owner'), updateBusinessDriver);
businessDriverRouter.patch('/toggle-status', protect, requireRole('business_owner'), toggleDriverStatus);
businessDriverRouter.delete('/delete-license', protect, requireRole('business_owner'), deleteDriverLicense);
businessDriverRouter.delete('/delete', protect, requireRole('business_owner'), deleteBusinessDriver);

export default businessDriverRouter;
