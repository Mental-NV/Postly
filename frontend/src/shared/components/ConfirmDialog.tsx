interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  message: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onCancel: () => void
  isPending?: boolean
  error?: string | null
}

function openDialog(dialog: HTMLDialogElement | null): (() => void) | undefined {
  if (!dialog) return
  dialog.showModal()
  return () => { dialog.close() }
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isPending = false,
  error,
}: ConfirmDialogProps): React.JSX.Element | null {
  if (!isOpen) return null

  return (
    <dialog
      ref={openDialog}
      aria-label={title}
      data-testid="confirm-dialog"
      className="confirm-dialog"
      onCancel={(event) => {
        event.preventDefault()
        if (!isPending) onCancel()
      }}
    >
      <h2>{title}</h2>
      <p>{message}</p>
      {error ? <p role="alert">{error}</p> : null}
      <div className="dialog-actions">
        <button className="btn btn-secondary" onClick={onCancel} disabled={isPending}>
          {cancelText}
        </button>
        <button
          className="btn btn-primary"
          onClick={onConfirm}
          disabled={isPending}
          data-testid="confirm-delete"
        >
          {isPending ? 'Deleting...' : confirmText}
        </button>
      </div>
    </dialog>
  )
}
