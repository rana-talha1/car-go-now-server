import express from "express";
import { addBusinessToExistingUser, getBusinessProfile, registerBusinessOwner, updateBusinessProfile } from "../controllers/businessController.js";
import { protect, requireRole } from "../middleware/auth.js";

const businessRouter = express.Router();

businessRouter.post('/register-owner', registerBusinessOwner);
businessRouter.post('/add-business', protect, addBusinessToExistingUser);
businessRouter.get('/profile', protect, requireRole('business_owner'), getBusinessProfile);
businessRouter.put('/profile', protect, requireRole('business_owner'), updateBusinessProfile);

export default businessRouter;
