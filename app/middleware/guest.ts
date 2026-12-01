/**
 * Guest middleware — redirects authenticated users away from auth pages.
 * Apply to sign-in, sign-up, etc. to prevent logged-in users from seeing them.
 */
export default defineNuxtRouteMiddleware(async () => {
  const { session } = await useSessionCheck()
  const localePath = useLocalePath()

  if (session.value) {
    return navigateTo(localePath('/dashboard'))
  }
})
