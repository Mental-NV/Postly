import { render, screen } from '@testing-library/react'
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
  })

  it.each(['//example.org', 'https://example.org', '/signin', '/\\example.org'])(
    'falls back to Home for an invalid destination %s',
    (destination) => {
      expect(getReturnUrl(`?returnUrl=${encodeURIComponent(destination)}`)).toBe('/')
    }
  )
})
