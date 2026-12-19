import { Circle, CircleDot } from 'lucide-react'
import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../../shared/api/client'
import { Button } from '../../shared/components/Button'
import type {
  NotificationsResponse,
  NotificationSummary,
  NotificationOpenResponse,
} from '../../shared/api/contracts'

const activity = new Map([
  ['follow', 'followed you'],
  ['like', 'liked your post'],
  ['reply', 'replied to your post'],
])

export function NotificationsPage(): React.JSX.Element {
  const [notifications, setNotifications] = useState<NotificationSummary[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [openingId, setOpeningId] = useState<number | null>(null)
  const [failedId, setFailedId] = useState<number | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    void loadNotifications()
  }, [])

  async function loadNotifications(): Promise<void> {
    setIsLoading(true)
    setLoadFailed(false)
    try {
      const data = await apiClient.get<NotificationsResponse>('/notifications')
      setNotifications(data.notifications)
    } catch {
      setLoadFailed(true)
    } finally {
      setIsLoading(false)
    }
  }

  async function openNotification(id: number): Promise<void> {
    if (openingId != null) return
    setOpeningId(id)
    setFailedId(null)
    try {
      const { notification, destination } = await apiClient.post<NotificationOpenResponse>(
        `/notifications/${id}/open`
      )
      setNotifications((current) => current.map((item) => item.id === id ? notification : item))
      void navigate(destination.route)
    } catch {
      setFailedId(id)
    } finally {
      setOpeningId(null)
    }
  }

  return (
    <div data-testid="notifications-page">
      <header className="page-header">
        <h1 className="page-title" data-testid="notifications-heading">Notifications</h1>
      </header>
      {isLoading ? (
        <p className="feed-hint" role="status" data-testid="notifications-status">Loading...</p>
      ) : loadFailed ? (
        <div className="page-error-container" role="alert" data-testid="notifications-status">
          <p className="page-error-text">Failed to load notifications</p>
          <Button onClick={() => { void loadNotifications() }}>Retry</Button>
        </div>
      ) : notifications.length === 0 ? (
        <p className="feed-hint" data-testid="notifications-empty-state">
          No notifications yet. When people interact with you, you'll see it here.
        </p>
      ) : (
        <ul data-testid="notifications-list">
          {notifications.map(({ id, isRead, kind, actorDisplayName, createdAtUtc }) => (
            <li key={id} className="notification">
              <button
                type="button"
                className={isRead ? 'notification-link' : 'notification-link unread'}
                data-testid={`notification-item-${id}`}
                disabled={openingId != null}
                aria-busy={openingId === id}
                onClick={() => { void openNotification(id) }}
              >
                <span
                  data-testid={`notification-${isRead ? 'read' : 'unread'}-indicator-${id}`}
                  aria-label={isRead ? 'Read' : 'Unread'}
                >
                  {isRead ? <Circle size={14} /> : <CircleDot size={14} />}
                </span>
                <span>
                  {actorDisplayName} {activity.get(kind) ?? 'interacted with you'}
                  <time dateTime={createdAtUtc}>{new Date(createdAtUtc).toLocaleString()}</time>
                </span>
              </button>
              {failedId === id ? (
                <div className="notification-error" role="alert">
                  Couldn’t open this notification.
                  <Button variant="secondary" onClick={() => { void openNotification(id) }}>Retry</Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
