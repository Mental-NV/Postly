import { useState, type ReactNode } from 'react'
import { NavLink, Link, Navigate, useLocation } from 'react-router-dom'
import { Home, User, Bell, LogOut } from 'lucide-react'
import { useAuth } from '../../app/providers/AuthContext'
import { Button } from './Button'

export function MainLayout({ children }: { children: ReactNode }): React.JSX.Element {
  const { session, isLoading, signout } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [signoutFailed, setSignoutFailed] = useState(false)
  const location = useLocation()
  const returnUrl = encodeURIComponent(location.pathname + location.search + location.hash)

  async function handleSignOut(): Promise<void> {
    setSigningOut(true)
    setSignoutFailed(false)
    try {
      await signout()
    } catch {
      setSignoutFailed(true)
      setSigningOut(false)
    }
  }

  // An explicit sign-out takes precedence over a protected page's return URL.
  if (signingOut && !session) return <Navigate to="/signin" replace />

  return (
    <div className="layout-shell">
      <header className="layout-left">
        <div className="nav-container">
          <Link to="/" className="brand" data-testid="brand-link">
            Postly
          </Link>
          {session ? (
            <>
              <nav className="nav-links" aria-label="Main">
                <NavLink to="/" className="nav-link" aria-label="Home" data-testid="nav-home-link">
                  <Home size={24} />
                  <span className="nav-link-text">Home</span>
                </NavLink>
                <NavLink to={`/u/${session.username}`} className="nav-link" aria-label="Profile" data-testid="nav-profile-link">
                  <User size={24} />
                  <span className="nav-link-text">Profile</span>
                </NavLink>
                <NavLink to="/notifications" className="nav-link" aria-label="Notifications" data-testid="nav-notifications-link">
                  <Bell size={24} />
                  <span className="nav-link-text">Notifications</span>
                </NavLink>
              </nav>
              <div className="nav-footer">
                {signoutFailed ? (
                  <p className="signout-error" role="alert">Couldn’t sign out. Try again.</p>
                ) : null}
                <Button
                  variant="ghost"
                  onClick={() => { void handleSignOut() }}
                  disabled={signingOut}
                  aria-label={signingOut ? 'Signing out…' : 'Sign Out'}
                  className="signout-btn"
                  data-testid="nav-signout-button"
                >
                  <LogOut size={24} />
                  <span className="signout-btn-text">{signingOut ? 'Signing out…' : 'Sign Out'}</span>
                </Button>
              </div>
            </>
          ) : !isLoading ? (
            <nav className="guest-links" aria-label="Account">
              <Link to={`/signin?returnUrl=${returnUrl}`}>Sign in</Link>
              <Link to={`/signup?returnUrl=${returnUrl}`} className="btn btn-primary">Sign up</Link>
            </nav>
          ) : null}
        </div>
      </header>
      <main className="layout-middle">{children}</main>
    </div>
  )
}
