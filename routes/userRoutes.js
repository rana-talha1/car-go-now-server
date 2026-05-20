import express from "express";
import { getCars, getUserData, loginUser, registerUser, switchRole } from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const userRouter = express.Router();

userRouter.post('/register', registerUser);
userRouter.post('/login', loginUser);
userRouter.get('/data', protect, getUserData);
userRouter.post('/switch-role', protect, switchRole);
userRouter.get('/cars', getCars);

export default userRouter;