import { useState } from 'react'

type Draft =
  | { status: 'reading' }
  | { status: 'ready'; dataUrl: string }
  | { status: 'invalid'; message: string }

function validate(file: File): string | null {
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    return 'Avatar upload must be a still JPEG or PNG image.'
  }
  if (!file.size) return 'Avatar upload cannot be empty.'
  if (file.size > 5 * 1024 * 1024) return 'Avatar upload must be 5 MB or smaller.'
  return null
}

export function useAvatarDraft(): {
  draft: Draft | null
  select: (file: File) => void
  reset: () => void
} {
  const [draft, setDraft] = useState<Draft | null>(null)

  function select(file: File): void {
    const message = validate(file)
    if (message) {
      setDraft({ status: 'invalid', message })
      return
    }

    // Read once. Preview and retries use the exact same bytes even if the file changes.
    const reading = { status: 'reading' } as const
    setDraft(reading)
    const reader = new FileReader()
    reader.onloadend = () => {
      const dataUrl = reader.result
      const result: Draft = typeof dataUrl === 'string'
        ? { status: 'ready', dataUrl }
        : { status: 'invalid', message: 'Couldn’t read the image. Choose the file again.' }
      // Ignore an older read after Cancel or another selection.
      setDraft((current) => current === reading ? result : current)
    }
    reader.readAsDataURL(file)
  }

  return { draft, select, reset: () => { setDraft(null) } }
}
