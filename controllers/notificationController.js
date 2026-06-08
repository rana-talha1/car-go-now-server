import Notification from "../models/Notification.js";

export const createNotification = async ({ userId, title, body, type, entityType, entityId }) => {
    try {
        const notification = await Notification.create({
            user: userId,
            title,
            body,
            type,
            entityType,
            entityId
        });
        return notification;
    } catch (error) {
        console.error("Error creating notification:", error.message);
        return null;
    }
};

export const getUserNotifications = async (req, res) => {
    try {
        const { _id } = req.user;
        const { isRead, type, page = 1, limit = 20 } = req.query;

        const filter = { user: _id };
        if (isRead !== undefined) filter.isRead = isRead === "true";
        if (type) filter.type = type;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [notifications, total, unreadCount] = await Promise.all([
            Notification.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum),
            Notification.countDocuments(filter),
            Notification.countDocuments({ user: _id, isRead: false })
        ]);

        res.json({
            success: true,
            notifications,
            unreadCount,
            pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const markAsRead = async (req, res) => {
    try {
        const { _id } = req.user;
        const { notificationId } = req.params;

        const notification = await Notification.findOne({ _id: notificationId, user: _id });
        if (!notification) {
            return res.json({ success: false, message: "Notification not found" });
        }

        notification.isRead = true;
        await notification.save();

        res.json({ success: true, message: "Notification marked as read", notification });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const markAllAsRead = async (req, res) => {
    try {
        const { _id } = req.user;

        await Notification.updateMany(
            { user: _id, isRead: false },
            { isRead: true }
        );

        res.json({ success: true, message: "All notifications marked as read" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const deleteNotification = async (req, res) => {
    try {
        const { _id } = req.user;
        const { notificationId } = req.params;

        const notification = await Notification.findOneAndDelete({ _id: notificationId, user: _id });
        if (!notification) {
            return res.json({ success: false, message: "Notification not found" });
        }

        res.json({ success: true, message: "Notification deleted" });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getUnreadCount = async (req, res) => {
    try {
        const { _id } = req.user;

        const unreadCount = await Notification.countDocuments({ user: _id, isRead: false });

        res.json({ success: true, unreadCount });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
