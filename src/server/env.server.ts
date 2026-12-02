// Read per call, not at module scope: edge runtimes only provide env during a request.

export function whatsappNumber(): string | null {
  const digits = (process.env.WHATSAPP_NUMBER ?? '').replace(/\D/g, '')
  return digits || null
}

/** Null when the admin area has not been set up, which keeps it locked. */
export function adminCredentials(): { password: string; secret: string } | null {
  const password = process.env.ADMIN_PASSWORD ?? ''
  const secret = process.env.SESSION_SECRET ?? ''
  if (password.length < 12 || secret.length < 32) return null
  return { password, secret }
}
