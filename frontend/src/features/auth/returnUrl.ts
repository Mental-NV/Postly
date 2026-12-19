// Carry only known Postly destinations across sign-in and signup.
export function getReturnUrl(search: string): string {
  const value = new URLSearchParams(search).get('returnUrl')
  return value && /^\/(?:u\/[a-z0-9_]+|posts\/\d+|notifications(?:\/unavailable)?)?(?:[?#].*)?$/i.test(value)
    ? value
    : '/'
}
