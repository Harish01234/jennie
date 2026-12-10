import { SignInForm } from '#/components/auth/signin-form'
import { safeRedirectPath } from '#/lib/auth-paths'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_auth/signin')({
  validateSearch: (search: Record<string, unknown>) => {
    if (typeof search.redirect !== 'string') return {}
    const redirectTo = safeRedirectPath(search.redirect)
    return redirectTo === '/' ? {} : { redirect: redirectTo }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { redirect: redirectTo } = Route.useSearch()

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center">
      <SignInForm callbackURL={redirectTo ?? '/'} />
    </div>
  )
}
