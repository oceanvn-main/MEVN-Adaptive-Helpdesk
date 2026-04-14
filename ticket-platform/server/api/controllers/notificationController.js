// Notification Controller Factory — receives notificationRepo
// Provides CRUD for user notifications
const NotificationDTO = require('../../dto/NotificationDTO');

module.exports = function createNotificationController(notificationRepo) {

    // GET /api/notifications — list user's notifications (newest first)
    const list_notifications = async (req, res) => {
        try {
            const notifications = await notificationRepo.find(
                { userId: String(req.user._id) },
                { sort: { createdAt: -1 }, limit: 50 }
            );
            res.json(NotificationDTO.fromArray(notifications));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // GET /api/notifications/count — unread count
    const unread_count = async (req, res) => {
        try {
            const count = await notificationRepo.count({
                userId: String(req.user._id),
                read: false
            });
            res.json({ count });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // PUT /api/notifications/:notifId/read — mark one as read
    const mark_read = async (req, res) => {
        try {
            const notif = await notificationRepo.findById(req.params.notifId);
            if (!notif) {
                return res.status(404).json({ message: 'Notification not found' });
            }

            // Only the owner can mark their notification
            if (String(notif.userId) !== String(req.user._id)) {
                return res.status(403).json({ message: 'Not your notification' });
            }

            const updated = await notificationRepo.updateById(req.params.notifId, { read: true });
            res.json(NotificationDTO.fromDoc(updated));
            //Internally: 1. Stringify. 2. Sets header. 3. Send to the client
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // PUT /api/notifications/read-all — mark all as read
    const mark_all_read = async (req, res) => {
        try {
            // Find all unread notifications for this user
            const unread = await notificationRepo.find({
                userId: String(req.user._id),
                read: false
            });

            // Mark each as read
            for (const notif of unread) {
                await notificationRepo.updateById(notif._id, { read: true });
            }

            res.json({ message: 'All notifications marked as read', count: unread.length });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    return {
        list_notifications,
        unread_count,
        mark_read,
        mark_all_read
    };
};
