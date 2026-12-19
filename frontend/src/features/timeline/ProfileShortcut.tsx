import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../shared/components/Button'

export function ProfileShortcut(): React.JSX.Element {
  const navigate = useNavigate()
  const [invalid, setInvalid] = useState(false)

  function openProfile(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('username')
    const username = typeof value === 'string' ? value.trim().replace(/^@/, '') : ''
    if (!/^[a-z0-9_]{3,20}$/i.test(username)) {
      setInvalid(true)
      return
    }
    void navigate(`/u/${username}`)
  }

  return (
    <form className="profile-shortcut" onSubmit={openProfile}>
      <label htmlFor="profile-username">Know someone on Postly?</label>
      <div>
        <input
          id="profile-username"
          name="username"
          placeholder="@username"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={invalid}
          aria-describedby={invalid ? 'profile-username-error' : undefined}
          onChange={() => { setInvalid(false) }}
        />
        <Button type="submit" variant="secondary">Open profile</Button>
      </div>
      {invalid ? (
        <p id="profile-username-error" role="alert">Enter 3–20 letters, numbers or underscores.</p>
      ) : null}
    </form>
  )
}
