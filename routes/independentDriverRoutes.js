import express from "express";
import { 
    addDriverToExistingUser, 
    getAvailableDrivers, 
    getDriverProfile, 
    registerIndependentDriver, 
    updateDriverProfile 
} from "../controllers/independentDriverController.js";
import { protect, requireRole } from "../middleware/auth.js";

const independentDriverRouter = express.Router();

independentDriverRouter.post('/register-driver', registerIndependentDriver);
independentDriverRouter.post('/add-driver', protect, addDriverToExistingUser);
independentDriverRouter.get('/profile', protect, requireRole('independent_driver'), getDriverProfile);
independentDriverRouter.put('/profile', protect, requireRole('independent_driver'), updateDriverProfile);
independentDriverRouter.get('/available', getAvailableDrivers);

export default independentDriverRouter;
