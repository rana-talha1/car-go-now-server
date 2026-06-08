import express from "express";
import { protect } from "../middleware/auth.js";
import {
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUnreadCount
} from "../controllers/notificationController.js";

const notificationRouter = express.Router();

notificationRouter.get('/', protect, getUserNotifications);
notificationRouter.get('/unread-count', protect, getUnreadCount);
notificationRouter.put('/:notificationId/read', protect, markAsRead);
notificationRouter.put('/mark-all-read', protect, markAllAsRead);
notificationRouter.delete('/:notificationId', protect, deleteNotification);

export default notificationRouter;
