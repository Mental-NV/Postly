import { PostList } from '../posts/PostList'
import { ProfileShortcut } from './ProfileShortcut'
import { useCallback, useEffect, useState } from 'react'
import { Composer } from '../posts/composer/Composer'
import { Button } from '../../shared/components/Button'
import {
  apiClient,
  getTimelinePath,
} from '../../shared/api/client'
import {
  applyProfileIdentityUpdateToPost,
  subscribeToProfileIdentityUpdates,
} from '../../shared/profileIdentityEvents'
import type {
  PostSummary,
  TimelineResponse,
} from '../../shared/api/contracts'
import { useContinuationCollection } from '../../shared/hooks/useContinuationCollection'

export function TimelinePage(): React.JSX.Element {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const collection = useContinuationCollection<PostSummary>({
    getKey: (post) => post.id,
    loadMore: async (cursor) => {
      const data = await apiClient.get<TimelineResponse>(getTimelinePath(cursor))
      return {
        items: data.posts,
        nextCursor: data.nextCursor,
      }
    },
    loadMoreErrorMessage: 'Failed to load more posts. Please try again.',
  })
  const { items: posts, setItems: setPosts, reset } = collection

  const loadTimeline = useCallback(async (): Promise<void> => {
    setIsLoading(true)
    setError(null)

    try {
      const data = await apiClient.get<TimelineResponse>(getTimelinePath())
      reset({
        items: data.posts,
        nextCursor: data.nextCursor,
      })
    } catch {
      setError('Failed to load timeline. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }, [reset])

  useEffect(() => {
    void loadTimeline()
  }, [loadTimeline])

  useEffect(() => {
    return subscribeToProfileIdentityUpdates((update) => {
      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          applyProfileIdentityUpdateToPost(post, update)
        )
      )
    })
  }, [setPosts])

  const ownPostsOnly = posts.every((post) => post.canEdit)

  if (isLoading && posts.length === 0) {
    return (
      <div className="page-loading" data-testid="timeline-feed">
        <div className="text-center py-8">Loading timeline...</div>
      </div>
    )
  }

  return (
    <div className="timeline-page">
      <header className="page-header">
        <h1 className="page-title">Home</h1>
      </header>

      <Composer onPostCreated={(post) => { setPosts((current) => [post, ...current]) }} />
      {ownPostsOnly ? <ProfileShortcut /> : (
        <details className="profile-lookup">
          <summary>Open a profile by username</summary>
          <ProfileShortcut />
        </details>
      )}

      {error ? <div className="page-error-container">
          <p className="page-error-text">{error}</p>
          <Button
            variant="secondary"
            onClick={() => {
              void loadTimeline()
            }}
          >
            Retry
          </Button>
        </div> : null}

      <div className="timeline-feed" data-testid="timeline-feed">
        {posts.length === 0 && !error ? (
          <div className="page-empty-state">
            <h2 className="empty-title">Welcome to Postly!</h2>
            <p className="empty-text">
              Your timeline is empty. Write your first post or open a profile and follow someone to see their posts here.
            </p>
          </div>
        ) : (
          <>
            {posts.length > 0 && ownPostsOnly ? (
              <p className="feed-hint">Follow someone from their profile to add their posts to Home.</p>
            ) : null}
            <PostList collection={collection} />
          </>
        )}
      </div>
    </div>
  )
}
