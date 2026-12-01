/**
 * Auth middleware — redirects unauthenticated users to sign-in.
 * Apply to any page that requires a logged-in user.
 *
 * A failed session check (429, server error, network drop) is not a
 * sign-out: the user stays where they are going. Every API route still
 * checks the session on the server.
 */
export default defineNuxtRouteMiddleware(async () => {
  const { session, unknown } = await useSessionCheck()
  const localePath = useLocalePath()

  if (!session.value && !unknown) {
    return navigateTo(localePath('/auth/sign-in'))
  }
})
