/**
 * Session check for route middleware.
 *
 * `session` is the signed-in session, or null/undefined when there is none.
 * `unknown` is true when the check itself failed (429, 5xx, network drop):
 * in that case we do NOT know whether the user is signed in, and middleware
 * must not treat them as signed out. Before this existed, a refused
 * get-session bounced signed-in users to the sign-in page.
 *
 * On the client a failed check is retried once after a short wait.
 */
const RETRY_DELAY_MS = 1500

export async function useSessionCheck() {
  // Kept so the retry can run inside the Nuxt context after the wait.
  const nuxtApp = useNuxtApp()
  let result = await authClient.useSession(useFetch)

  if (result.error.value && import.meta.client) {
    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS))
    result = await nuxtApp.runWithContext(() => authClient.useSession(useFetch))
  }

  return {
    session: result.data,
    unknown: Boolean(result.error.value),
  }
}
