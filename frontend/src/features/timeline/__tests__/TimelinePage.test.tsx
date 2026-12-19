import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TimelinePage } from '../TimelinePage'
import { createMockPost } from '../../../shared/test/factories'
import { apiClient } from '../../../shared/api/client'
import { emitProfileIdentityUpdated } from '../../../shared/profileIdentityEvents'
import { renderWithProviders, mockAuthenticatedSession } from '../../../shared/test/helpers'
import { installMockIntersectionObserver } from '../../../shared/test/intersection-observer'

vi.mock('../../../shared/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  getTimelinePath: (cursor?: string | null) =>
    cursor != null ? `/timeline?cursor=${cursor}` : '/timeline',
}))

describe('TimelinePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // Loading & Display Tests
  it('renders loading state initially', () => {
    vi.mocked(apiClient.get).mockImplementation(() => new Promise(() => {}))
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })
    expect(screen.getByText(/loading timeline/i)).toBeInTheDocument()
  })

  it('loads and displays timeline successfully', async () => {
    const mockData = {
      posts: [
        createMockPost({ id: 1, body: 'First post' }),
        createMockPost({ id: 2, body: 'Second post' }),
      ],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(screen.getByText('First post')).toBeInTheDocument()
      expect(screen.getByText('Second post')).toBeInTheDocument()
    })
  })

  it('refreshes visible author identity when a profile identity update is emitted', async () => {
    const mockData = {
      posts: [
        createMockPost({
          id: 1,
          authorUsername: 'bob',
          authorDisplayName: 'Bob Tester',
          authorAvatarUrl: null,
        }),
      ],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(screen.getByText('Bob Tester')).toBeInTheDocument()
    })

    await act(async () => {
      emitProfileIdentityUpdated({
        username: 'bob',
        displayName: 'Bob Updated',
        bio: 'Updated bio',
        avatarUrl: '/api/profiles/bob/avatar?v=2',
        hasCustomAvatar: true,
        followerCount: 0,
        followingCount: 0,
        isSelf: true,
        isFollowedByViewer: false,
      })
    })

    await waitFor(() => {
      expect(screen.getByText('Bob Updated')).toBeInTheDocument()
    })

    const avatar = screen.getByTestId('post-avatar-1')
    expect(within(avatar).getByRole('img')).toHaveAttribute(
      'src',
      '/api/profiles/bob/avatar?v=2'
    )
  })

  it('shows error state on load failure', async () => {
    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Network error'))

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(
        screen.getByText(/failed to load timeline/i)
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
      expect(screen.queryByText(/your timeline is empty/i)).not.toBeInTheDocument()
    })
  })

  it('retries loading on error', async () => {
    const mockData = {
      posts: [createMockPost({ body: 'Loaded after retry' })],
      nextCursor: null,
    }

    vi.mocked(apiClient.get).mockRejectedValueOnce(new Error('Network error'))
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const retryBtn = await screen.findByRole('button', { name: /retry/i })
    await user.click(retryBtn)

    await waitFor(() => {
      expect(screen.getByText('Loaded after retry')).toBeInTheDocument()
    })
  })

  // Empty State Test
  it('shows empty state when no posts', async () => {
    const mockData = { posts: [], nextCursor: null }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(screen.getByText(/your timeline is empty/i)).toBeInTheDocument()
    })
  })

  // Post Creation Tests
  it('renders composer component', async () => {
    const mockData = { posts: [], nextCursor: null }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(
        screen.getByPlaceholderText(/what's happening/i)
      ).toBeInTheDocument()
    })
  })

  it('adds the published post without reloading the feed', async () => {
    const initialData = { posts: [], nextCursor: null }
    const post = createMockPost({ id: 1, body: 'New post' })

    vi.mocked(apiClient.get).mockResolvedValueOnce(initialData)
    vi.mocked(apiClient.post).mockResolvedValueOnce({ post })

    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const textarea = await screen.findByPlaceholderText(/what's happening/i)
    await user.type(textarea, 'New post')
    await user.click(screen.getByRole('button', { name: /post/i }))

    await waitFor(() => {
      expect(screen.getByText('New post')).toBeInTheDocument()
      expect(apiClient.get).toHaveBeenCalledTimes(1)
    })
  })

  // Pagination Tests
  it('loads more posts when the continuation sentinel is reached', async () => {
    const observer = installMockIntersectionObserver()
    const initialData = {
      posts: [createMockPost({ id: 1, body: 'First post' })],
      nextCursor: 'cursor123',
    }
    const moreData = {
      posts: [createMockPost({ id: 2, body: 'Second post' })],
      nextCursor: null,
    }

    vi.mocked(apiClient.get).mockResolvedValueOnce(initialData)
    vi.mocked(apiClient.get).mockResolvedValueOnce(moreData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const sentinel = await screen.findByTestId('collection-continuation-sentinel')

    await act(async () => {
      observer.trigger(sentinel)
    })

    await waitFor(() => {
      expect(screen.getByText('Second post')).toBeInTheDocument()
      expect(screen.getByTestId('collection-end-state')).toBeInTheDocument()
    })
  })

  it('shows loading state while automatically loading more posts', async () => {
    const observer = installMockIntersectionObserver()
    const initialData = {
      posts: [createMockPost({ id: 1, body: 'First post' })],
      nextCursor: 'cursor123',
    }

    vi.mocked(apiClient.get).mockResolvedValueOnce(initialData)
    vi.mocked(apiClient.get).mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    )

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const sentinel = await screen.findByTestId('collection-continuation-sentinel')

    await act(async () => {
      observer.trigger(sentinel)
    })

    expect(
      screen.getByTestId('collection-continuation-loading')
    ).toBeInTheDocument()
  })

  // Edit Post Tests
  it('shows edit button for own posts', async () => {
    const mockData = {
      posts: [createMockPost({ id: 1, canEdit: true })],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(screen.getByTestId('post-edit-button-1')).toBeInTheDocument()
    })
  })

  it('enters edit mode when edit clicked', async () => {
    const mockData = {
      posts: [
        createMockPost({ id: 1, canEdit: true, body: 'Original content' }),
      ],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const editBtn = await screen.findByTestId('post-edit-button-1')
    await user.click(editBtn)

    await waitFor(() => {
      expect(screen.getByTestId('post-editor-body-input-1')).toHaveValue('Original content')
    })
  })

  it('saves edited post successfully', async () => {
    const mockData = {
      posts: [
        createMockPost({ id: 1, canEdit: true, body: 'Original content' }),
      ],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)
    vi.mocked(apiClient.patch).mockResolvedValueOnce({
      post: createMockPost({ id: 1, body: 'Updated content', isEdited: true }),
    })

    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const editBtn = await screen.findByTestId('post-edit-button-1')
    await user.click(editBtn)

    const textarea = await screen.findByTestId('post-editor-body-input-1')
    await user.clear(textarea)
    await user.type(textarea, 'Updated content')
    await user.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(apiClient.patch).toHaveBeenCalledWith('/posts/1', {
        body: 'Updated content',
      })
    })

    await waitFor(() => {
      expect(screen.getByText('Updated content')).toBeInTheDocument()
      expect(screen.getByTestId('post-edited-badge-1')).toBeInTheDocument()
    })
  })

  // Delete Post Tests
  it('shows delete button for own posts', async () => {
    const mockData = {
      posts: [createMockPost({ id: 1, canDelete: true })],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    await waitFor(() => {
      expect(screen.getByTestId('post-delete-button-1')).toBeInTheDocument()
    })
  })

  it('opens confirmation dialog on delete', async () => {
    const mockData = {
      posts: [createMockPost({ id: 1, canDelete: true })],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)

    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const deleteBtn = await screen.findByTestId('post-delete-button-1')
    await user.click(deleteBtn)

    await waitFor(() => {
      expect(screen.getByText(/delete post/i)).toBeInTheDocument()
    })
  })

  it('deletes post successfully', async () => {
    const mockData = {
      posts: [
        createMockPost({ id: 1, body: 'Post to delete', canDelete: true }),
        createMockPost({ id: 2, body: 'Other post' }),
      ],
      nextCursor: null,
    }
    vi.mocked(apiClient.get).mockResolvedValueOnce(mockData)
    vi.mocked(apiClient.delete).mockResolvedValueOnce(undefined)

    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })

    const deleteBtn = await screen.findByTestId('post-delete-button-1')
    await user.click(deleteBtn)

    const confirmBtn = await screen.findByTestId('confirm-delete')
    await user.click(confirmBtn)

    await waitFor(() => {
      expect(apiClient.delete).toHaveBeenCalledWith('/posts/1')
    })

    await waitFor(() => {
      expect(screen.queryByText('Post to delete')).not.toBeInTheDocument()
      expect(screen.getByText('Other post')).toBeInTheDocument()
    })
  })

  it('opens a known username from an empty feed and rejects malformed input locally', async () => {
    vi.mocked(apiClient.get).mockResolvedValueOnce({ posts: [], nextCursor: null })
    const user = userEvent.setup()
    renderWithProviders(<TimelinePage />, { session: mockAuthenticatedSession() })
    const input = await screen.findByLabelText('Know someone on Postly?')
    await user.type(input, 'a/b{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent(/3–20/)
    await user.clear(input)
    await user.type(input, ' @alice {Enter}')
    expect(window.location.pathname).toBe('/u/alice')
    expect(apiClient.get).toHaveBeenCalledTimes(1)
  })
})
