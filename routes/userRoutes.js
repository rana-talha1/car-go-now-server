import express from "express";
import {
    registerUser,
    loginUser,
    forgotPassword,
    resetPassword,
    getUserData,
    switchRole,
    uploadDrivingLicense,
    deleteDrivingLicense,
    getMyLicenses
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const userRouter = express.Router();

userRouter.post('/register', registerUser);
userRouter.post('/login', loginUser);
userRouter.post('/forgot-password', forgotPassword);
userRouter.post('/reset-password', resetPassword);
userRouter.get('/data', protect, getUserData);
userRouter.post('/switch-role', protect, switchRole);
userRouter.post('/license/upload', protect, upload.array('licenses', 5), uploadDrivingLicense);
userRouter.delete('/license/delete', protect, deleteDrivingLicense);
userRouter.get('/license/my-licenses', protect, getMyLicenses);

export default userRouter;
