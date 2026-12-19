import { useState } from 'react'
import { useAuth } from '../../app/providers/AuthContext'
import { apiClient } from '../../shared/api/client'
import type { PostInteractionState, PostResponse, PostSummary } from '../../shared/api/contracts'
import { ConfirmDialog } from '../../shared/components/ConfirmDialog'
import { PostEditor } from './editor/PostEditor'
import { PostCard } from './post-card/PostCard'

interface PostItemProps {
  post: PostSummary
  onChange: (fields: Partial<PostSummary>) => void
  onDeleted: () => void
}

export function PostItem({ post, onChange, onDeleted }: PostItemProps): React.JSX.Element {
  const { isAuthenticated } = useAuth()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [liking, setLiking] = useState(false)
  const [likeError, setLikeError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const path = `/posts/${post.id}`

  async function edit(body: string): Promise<void> {
    const result = await apiClient.patch<PostResponse>(path, { body })
    onChange({ body: result.post.body, isEdited: result.post.isEdited })
    setEditing(false)
  }

  async function remove(): Promise<void> {
    setDeleting(true)
    setDeleteError(null)
    try {
      await apiClient.delete(path)
      setConfirming(false)
      onDeleted()
    } catch {
      setDeleteError('Couldn’t delete this post. Try again.')
    } finally {
      setDeleting(false)
    }
  }

  async function toggleLike(): Promise<void> {
    if (liking) return
    setLiking(true)
    setLikeError(null)
    try {
      const { likeCount, likedByViewer } = post.likedByViewer
        ? await apiClient.delete<PostInteractionState>(`${path}/like`)
        : await apiClient.post<PostInteractionState>(`${path}/like`)
      onChange({ likeCount, likedByViewer })
    } catch {
      setLikeError(`Failed to ${post.likedByViewer ? 'unlike' : 'like'} post. Please try again.`)
    } finally {
      setLiking(false)
    }
  }

  if (post.state === 'deleted') return <PostCard post={post} />

  if (editing && post.canEdit) {
    return <PostEditor post={post} onSave={edit} onCancel={() => { setEditing(false) }} />
  }

  const visiblePost = liking ? {
    ...post,
    likedByViewer: !post.likedByViewer,
    likeCount: Math.max(0, post.likeCount + (post.likedByViewer ? -1 : 1)),
  } : post

  return (
    <>
      <PostCard
        post={visiblePost}
        showLikeButton={isAuthenticated}
        isLikePending={liking}
        onLikeToggle={() => { void toggleLike() }}
        onEdit={() => { setEditing(true) }}
        onDelete={() => { setConfirming(true) }}
      />
      {likeError ? <p className="page-error-text" role="alert">{likeError}</p> : null}
      <ConfirmDialog
        isOpen={confirming}
        title="Delete Post"
        message="Your text will no longer be visible. Other people's replies will stay visible."
        confirmText="Delete"
        onConfirm={() => { void remove() }}
        onCancel={() => { setConfirming(false); setDeleteError(null) }}
        isPending={deleting}
        error={deleteError}
      />
    </>
  )
}
