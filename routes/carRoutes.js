import express from "express";
import {
    addCar,
    deleteCar,
    deleteCarAttachment,
    getBusinessCars,
    getCarById,
    getCarListings,
    toggleCarAvailability,
    updateCar
} from "../controllers/carController.js";
import { protect, requireRole } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const carRouter = express.Router();

const carUpload = upload.fields([
    { name: "images", maxCount: 10 },
    { name: "documents", maxCount: 5 }
]);

carRouter.get('/listings', getCarListings);
carRouter.post('/add', protect, requireRole('business_owner'), carUpload, addCar);
carRouter.get('/business-cars', protect, requireRole('business_owner'), getBusinessCars);
carRouter.put('/update', protect, requireRole('business_owner'), carUpload, updateCar);
carRouter.patch('/toggle-availability', protect, requireRole('business_owner'), toggleCarAvailability);
carRouter.delete('/delete-attachment', protect, requireRole('business_owner'), deleteCarAttachment);
carRouter.delete('/delete', protect, requireRole('business_owner'), deleteCar);
carRouter.get('/:carId', getCarById);

export default carRouter;
