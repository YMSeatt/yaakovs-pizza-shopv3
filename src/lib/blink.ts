import { createClient } from '@blinkdotnew/sdk'

export const blink = createClient({
  projectId: import.meta.env.VITE_BLINK_PROJECT_ID || '',
  publishableKey: import.meta.env.VITE_BLINK_PUBLISHABLE_KEY || '',
  authRequired: false,
})

if (typeof window !== 'undefined') {
  (window as any).blink = blink
}
