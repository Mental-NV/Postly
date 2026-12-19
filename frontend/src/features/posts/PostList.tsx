import type { PostSummary } from '../../shared/api/contracts'
import type { UseContinuationCollectionResult } from '../../shared/hooks/useContinuationCollection'
import {
  ContinuationEndState,
  ContinuationErrorState,
  ContinuationLoadingState,
} from '../../shared/components/LoadingState'
import { PostItem } from './PostItem'

interface PostListProps {
  collection: UseContinuationCollectionResult<PostSummary>
  replies?: boolean
}

export function PostList({ collection, replies = false }: PostListProps): React.JSX.Element {
  const { items, setItems, sentinelRef, status, errorMessage, retry, shouldRenderContinuation } = collection

  function update(id: number, fields: Partial<PostSummary>): void {
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...fields } : item))
  }

  function remove(id: number): void {
    if (replies) {
      update(id, {
        state: 'deleted', body: null, authorUsername: null, authorDisplayName: null,
        authorAvatarUrl: null, canEdit: false, canDelete: false,
      })
    } else {
      setItems((current) => current.filter((item) => item.id !== id))
    }
  }

  return (
    <>
      {items.map((post) => (
        <PostItem
          key={post.id}
          post={post}
          onChange={(fields) => { update(post.id, fields) }}
          onDeleted={() => { remove(post.id) }}
        />
      ))}
      {shouldRenderContinuation ? (
        <>
          <div data-testid="collection-continuation-sentinel" ref={sentinelRef} aria-hidden="true" />
          {status === 'loading-more' ? (
            <ContinuationLoadingState message={replies ? 'Loading more replies…' : 'Loading more posts…'} />
          ) : null}
          {status === 'load-more-error' && errorMessage != null ? (
            <ContinuationErrorState message={errorMessage} onRetry={() => { void retry() }} />
          ) : null}
          {status === 'exhausted' ? (
            <ContinuationEndState message={replies ? 'No more replies to show.' : 'No more posts to show.'} />
          ) : null}
        </>
      ) : null}
    </>
  )
}
