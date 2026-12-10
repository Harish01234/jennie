export const AUTH_LOGIN_PATH = '/signin'

const PUBLIC_PATHS = ['/signin', '/about', '/api/inngest']

export function isPublicPath(pathname: string) {
  return PUBLIC_PATHS.includes(pathname) || pathname.startsWith('/api/auth')
}

function hasControlCharacter(value: string) {
  for (const char of value) {
    const code = char.charCodeAt(0)
    if (code < 32 || code === 127) return true
  }
  return false
}

/** Allow only same-origin absolute paths. Anything else goes home. */
export function safeRedirectPath(value: string | null | undefined) {
  if (!value) return '/'
  const path = value.trim()
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.includes('://') ||
    path.includes('\\') ||
    hasControlCharacter(path)
  ) {
    return '/'
  }
  if (path.startsWith('/signin') || path.startsWith('/api')) return '/'
  return path
}
