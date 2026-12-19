import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import { SignupPage } from '../../features/auth/signup/SignupPage'
import { SigninPage } from '../../features/auth/signin/SigninPage'
import { TimelinePage } from '../../features/timeline/TimelinePage'
import { ProfilePage } from '../../features/profiles/ProfilePage'
import { DirectPostPage } from '../../features/posts/DirectPostPage'
import { NotificationsPage } from '../../features/notifications/NotificationsPage'
import { NotificationUnavailablePage } from '../../features/notifications/NotificationUnavailablePage'
import { ProtectedRoute } from './ProtectedRoute'
import { MainLayout } from '../../shared/components/MainLayout'

export function AppRoutes(): React.JSX.Element {
  const { pathname } = useLocation()
  return (
    <Routes>
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/signin" element={<SigninPage />} />
      <Route element={<MainLayout><Outlet /></MainLayout>}>
        <Route path="/u/:username" element={<ProfilePage key={pathname} />} />
        <Route path="/posts/:postId" element={<DirectPostPage key={pathname} />} />
        <Route element={<ProtectedRoute><Outlet /></ProtectedRoute>}>
          <Route path="/" element={<TimelinePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/notifications/unavailable" element={<NotificationUnavailablePage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
