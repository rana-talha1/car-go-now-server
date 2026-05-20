import express from "express";
import { 
    addCar, 
    deleteCar, 
    getBusinessCars, 
    getCarById, 
    toggleCarAvailability, 
    updateCar 
} from "../controllers/carController.js";
import { protect, requireRole } from "../middleware/auth.js";

const carRouter = express.Router();

carRouter.post('/add', protect, requireRole('business_owner'), addCar);
carRouter.get('/business-cars', protect, requireRole('business_owner'), getBusinessCars);
carRouter.put('/update', protect, requireRole('business_owner'), updateCar);
carRouter.patch('/toggle-availability', protect, requireRole('business_owner'), toggleCarAvailability);
carRouter.delete('/delete', protect, requireRole('business_owner'), deleteCar);
carRouter.get('/:carId', getCarById);

export default carRouter;
