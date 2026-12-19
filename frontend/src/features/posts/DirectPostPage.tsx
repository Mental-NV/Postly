import { PostList } from './PostList'
import { PostItem } from './PostItem'
import { useCallback, useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  apiClient,
  getConversationPath,
  getRepliesPath,
} from '../../shared/api/client'
import type {
  ConversationResponse,
  ReplyPageResponse,
  PostSummary,
  PostResponse,
} from '../../shared/api/contracts'
import { isApiError } from '../../shared/api/errors'
import { useAuth } from '../../app/providers/AuthContext'
import { Button } from '../../shared/components/Button'
import {
  applyProfileIdentityUpdateToPost,
  subscribeToProfileIdentityUpdates,
} from '../../shared/profileIdentityEvents'
import { useContinuationCollection } from '../../shared/hooks/useContinuationCollection'

export function DirectPostPage(): React.JSX.Element | null {
  const { postId } = useParams<{ postId: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const [conversation, setConversation] = useState<ConversationResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const collection = useContinuationCollection<PostSummary>({
    getKey: (reply) => reply.id,
    loadMore: async (cursor) => {
      if (postId == null) {
        return {
          items: [],
          nextCursor: null,
        }
      }

      const data = await apiClient.get<ReplyPageResponse>(
        getRepliesPath(postId, cursor)
      )

      return {
        items: data.replies,
        nextCursor: data.nextCursor,
      }
    },
    loadMoreErrorMessage: 'Failed to load more replies. Please try again.',
  })
  const { items: replies, setItems: setReplies, reset } = collection

  // Reply composer state
  const [replyBody, setReplyBody] = useState('')
  const [isReplyPending, setIsReplyPending] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)

  const loadConversation = useCallback(async (): Promise<void> => {
    if (!postId) return

    setIsLoading(true)
    setError(null)
    setNotFound(false)

    try {
      const data = await apiClient.get<ConversationResponse>(
        getConversationPath(postId)
      )
      setConversation(data)
      reset({
        items: data.replies,
        nextCursor: data.nextCursor,
      })
    } catch (err: unknown) {
      if (isApiError(err) && err.status === 404) {
        setNotFound(true)
      } else {
        setError('Failed to load post. Please try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }, [postId, reset])

  useEffect(() => {
    void loadConversation()
  }, [loadConversation])

  useEffect(() => {
    return subscribeToProfileIdentityUpdates((update) => {
      setConversation((current) => {
        if (current == null) return current
        const updatedTarget = current.target.post
          ? { ...current.target, post: applyProfileIdentityUpdateToPost(current.target.post, update) }
          : current.target
        return { ...current, target: updatedTarget }
      })
      setReplies((currentReplies) =>
        currentReplies.map((reply) =>
          applyProfileIdentityUpdateToPost(reply, update)
        )
      )
    })
  }, [setReplies])

  const handleReplySubmit = async (): Promise<void> => {
    if (!postId || !replyBody.trim()) return
    setIsReplyPending(true)
    setReplyError(null)
    try {
      const result = await apiClient.post<PostResponse>(`/posts/${String(postId)}/replies`, { body: replyBody.trim() })
      setReplyBody('')
      setReplies((currentReplies) => [result.post, ...currentReplies])
    } catch (err: unknown) {
      if (isApiError(err) && err.status === 404) {
        setReplyError('This post is no longer available. You can copy your draft above.')
      } else if (isApiError(err)) {
        setReplyError(err.detail !== undefined ? err.detail : err.title)
      } else {
        setReplyError('Failed to post reply. Please try again.')
      }
    } finally {
      setIsReplyPending(false)
    }
  }

  const targetAvailable = conversation?.target.state === 'available'

  if (isLoading) {
    return (
      <div className="page-loading" data-testid="post-page">
        <div data-testid="conversation-page">
          <div className="text-center py-8" data-testid="conversation-status">
            Loading post...
          </div>
        </div>
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="page-unavailable-state" data-testid="post-page">
        <div data-testid="conversation-page">
          <div data-testid="post-unavailable-state">
            <h2 className="empty-title">Post not available</h2>
            <p className="empty-text">This post may have been deleted or does not exist.</p>
            <div style={{ marginTop: '24px' }}>
              <Button variant="primary" onClick={() => { void navigate('/') }} data-testid="post-unavailable-home-link">
                Back to Home
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error && !conversation) {
    return (
      <div className="page-error-container" data-testid="post-page">
        <div data-testid="conversation-page">
          <p className="page-error-text" data-testid="conversation-status">{error}</p>
          <div className="error-actions">
            <Button variant="primary" onClick={() => { void loadConversation() }}>Retry</Button>
            <Button variant="secondary" onClick={() => { void navigate('/') }}>Back to Home</Button>
          </div>
        </div>
        </div>
    )
  }

  if (!conversation) return null

  return (
    <div className="post-detail-page" data-testid="post-page" aria-label="Conversation">
      <header className="page-header">
        <Button variant="ghost" onClick={() => { void navigate(-1) }} aria-label="Back" className="back-btn" data-testid="post-back-link">
          ←
        </Button>
        <h1 className="page-title">Post</h1>
      </header>

      <div data-testid="conversation-page">
      {targetAvailable && conversation.target.post ? (
        <div data-testid="conversation-target">
          <PostItem
            key={conversation.target.post.id}
            post={conversation.target.post}
            onChange={(fields) => {
              setConversation((current) => current?.target.post ? {
                ...current,
                target: { ...current.target, post: { ...current.target.post, ...fields } },
              } : current)
            }}
            onDeleted={() => {
              if (replies.length === 0) void navigate('/')
              else setConversation({ ...conversation, target: { state: 'unavailable' } })
            }}
          />
        </div>
      ) : (
        <div data-testid="conversation-target-unavailable" className="post-card post-card-deleted">
          <p className="post-deleted-text">This post is no longer available.</p>
        </div>
      )}

      {/* Reply composer */}
      {isAuthenticated && targetAvailable ? (
        <div className="reply-composer" data-testid="reply-composer">
          <textarea
            aria-label="Write a public reply"
            className="composer-textarea"
            data-testid="reply-composer-input"
            placeholder={`Reply to ${conversation.target.post?.authorUsername ?? 'post'}…`}
            value={replyBody}
            onChange={(e) => { setReplyBody(e.target.value) }}
            disabled={isReplyPending}
            rows={2}
          />
          {replyError ? (
            <p className="composer-error" role="alert" data-testid="reply-form-status">{replyError}</p>
          ) : null}
          <div className="composer-footer">
            <span className="composer-visibility">Public</span>
            <span className={`char-counter ${replyBody.length > 280 ? 'over-limit' : ''}`}>
              {280 - replyBody.length}
            </span>
            <Button
              variant="primary"
              onClick={() => { void handleReplySubmit() }}
              disabled={isReplyPending || !replyBody.trim() || replyBody.length > 280}
              data-testid="reply-submit-button"
            >
              {isReplyPending ? 'Posting…' : 'Reply'}
            </Button>
          </div>
        </div>
      ) : isAuthenticated && !targetAvailable ? (
        <div data-testid="reply-composer-unavailable" className="reply-composer-unavailable">
          <p>You can’t reply to a deleted post.</p>
        </div>
      ) : null}

      {/* Replies list */}
      <div className="conversation-replies" data-testid="conversation-replies">
        {replies.length === 0 ? <p className="feed-hint">No replies yet.</p> : null}
        <PostList collection={collection} replies />
      </div>
      </div>
    </div>
  )
}
