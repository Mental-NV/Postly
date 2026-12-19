import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../../../app/providers/AuthProvider'
import { AppRoutes } from '../../../app/routes'
import { apiClient } from '../../../shared/api/client'
import { ApiError } from '../../../shared/api/errors'
import { createMockProfile } from '../../../shared/test/factories'
import { mockAuthenticatedSession } from '../../../shared/test/helpers'
import { getReturnUrl } from '../returnUrl'

afterEach(() => { vi.restoreAllMocks() })

describe('account and navigation', () => {
  it('uses the signup session to return to a shared profile without a second login', async () => {
    const user = userEvent.setup()
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      profile: createMockProfile({ username: 'alice', isSelf: false }),
      posts: [],
      nextCursor: null,
    })
    const post = vi.spyOn(apiClient, 'post').mockResolvedValue(mockAuthenticatedSession())
    render(
      <MemoryRouter initialEntries={['/u/alice']}>
        <AuthProvider initialSession={null}><AppRoutes /></AuthProvider>
      </MemoryRouter>
    )

    await user.click(screen.getByRole('link', { name: 'Sign in' }))
    await user.click(screen.getByRole('link', { name: 'Sign up' }))
    await user.type(screen.getByLabelText('Username'), 'testuser')
    await user.type(screen.getByLabelText('Display Name'), 'Test User')
    await user.type(screen.getByLabelText('Password'), 'TestPassword123')
    await user.click(screen.getByRole('button', { name: 'Sign Up' }))

    expect(await screen.findByRole('button', { name: 'Follow' })).toBeVisible()
    expect(post).toHaveBeenCalledOnce()
    expect(post).toHaveBeenCalledWith('/auth/signup', expect.objectContaining({ username: 'testuser' }))
    expect(apiClient.get).toHaveBeenLastCalledWith('/profiles/alice')
  })

  it('keeps the open profile and edits when a delayed session check finishes', async () => {
    const user = userEvent.setup()
    let finishSession!: () => void
    const session = new Promise((resolve) => {
      finishSession = () => { resolve(mockAuthenticatedSession()) }
    })
    const get = vi.spyOn(apiClient, 'get').mockImplementation((path) =>
      path === '/auth/session' ? session : Promise.resolve({
        profile: createMockProfile({ username: 'testuser', isSelf: true }),
        posts: [],
        nextCursor: null,
      })
    )
    render(
      <MemoryRouter initialEntries={['/u/testuser']}>
        <AuthProvider><AppRoutes /></AuthProvider>
      </MemoryRouter>
    )
    await user.click(await screen.findByTestId('profile-edit-button'))
    const bio = screen.getByTestId('profile-bio-input')
    await user.clear(bio)
    await user.type(bio, 'New bio')
    await act(async () => { finishSession() })
    expect(await screen.findByTestId('nav-signout-button')).toBeVisible()
    expect(get.mock.calls.filter(([path]) => path === '/profiles/testuser')).toHaveLength(1)
    expect(screen.getByTestId('profile-bio-input')).toBe(bio)
    expect(bio).toHaveValue('New bio')
  })

  it('keeps the sign-out action available on network failure and accepts an expired session on retry', async () => {
    const user = userEvent.setup()
    vi.spyOn(apiClient, 'get').mockResolvedValue({ posts: [], nextCursor: null })
    const post = vi.spyOn(apiClient, 'post')
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new ApiError(401, 'UNAUTHORIZED', 'Expired'))
    render(
      <MemoryRouter>
        <AuthProvider initialSession={mockAuthenticatedSession()}><AppRoutes /></AuthProvider>
      </MemoryRouter>
    )

    const button = screen.getByRole('button', { name: 'Sign Out' })
    await user.click(button)
    expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i)
    expect(button).toBeEnabled()
    await user.click(button)
    expect(post).toHaveBeenCalledTimes(2)
    expect(post).toHaveBeenCalledWith('/auth/signout')
    expect(await screen.findByRole('heading', { name: 'Sign in to Postly' })).toBeVisible()
    expect(screen.queryByTestId('timeline-feed')).not.toBeInTheDocument()
    expect(screen.queryByText('Sign in to continue where you left off.')).not.toBeInTheDocument()
  })

  it.each(['//example.org', 'https://example.org', '/signin', '/\\example.org'])(
    'falls back to Home for an invalid destination %s',
    (destination) => {
      expect(getReturnUrl(`?returnUrl=${encodeURIComponent(destination)}`)).toBe('/')
    }
  )
})
