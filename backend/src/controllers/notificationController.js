import Notification from '../models/Notification.js'

export async function getMyNotifications(req, res, next) {
  try {
    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)

    const unreadCount = notifications.filter((n) => !n.isRead).length
    return res.status(200).json({ notifications, unreadCount })
  } catch (error) {
    return next(error)
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true },
    )

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' })
    }

    return res.status(200).json({ notification })
  } catch (error) {
    return next(error)
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { isRead: true },
    )
    return res.status(200).json({ message: 'All notifications marked as read.' })
  } catch (error) {
    return next(error)
  }
}
