import express from "express";
import { 
    addBusinessDriver, 
    addOwnerAsDriver, 
    deleteBusinessDriver, 
    getBusinessDrivers, 
    toggleDriverStatus, 
    updateBusinessDriver 
} from "../controllers/businessDriverController.js";
import { protect, requireRole } from "../middleware/auth.js";

const businessDriverRouter = express.Router();

businessDriverRouter.post('/add-driver', protect, requireRole('business_owner'), addBusinessDriver);
businessDriverRouter.post('/add-owner-as-driver', protect, requireRole('business_owner'), addOwnerAsDriver);
businessDriverRouter.get('/list', protect, requireRole('business_owner'), getBusinessDrivers);
businessDriverRouter.put('/update', protect, requireRole('business_owner'), updateBusinessDriver);
businessDriverRouter.patch('/toggle-status', protect, requireRole('business_owner'), toggleDriverStatus);
businessDriverRouter.delete('/delete', protect, requireRole('business_owner'), deleteBusinessDriver);

export default businessDriverRouter;
