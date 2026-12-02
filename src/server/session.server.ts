import { createHmac, timingSafeEqual } from 'node:crypto'
import { deleteCookie, getCookie, setCookie } from '@tanstack/react-start/server'
import { adminCredentials } from './env.server'

const COOKIE = 'saniart_session'
const MAX_AGE = 60 * 60 * 24 * 14

const cookieOptions = {
  httpOnly: true,
  secure: import.meta.env.PROD,
  sameSite: 'lax',
  path: '/',
} as const

function sign(value: string, key: string) {
  return createHmac('sha256', key).update(value).digest('hex')
}

function equal(a: string, b: string) {
  // Hash first so inputs of different length compare in constant time.
  return timingSafeEqual(Buffer.from(sign(a, 'cmp')), Buffer.from(sign(b, 'cmp')))
}

/** The password is part of the key, so changing it signs everyone out. */
function sessionKey({ password, secret }: { password: string; secret: string }) {
  return `${secret}:${password}`
}

export function isAdmin(): boolean {
  const credentials = adminCredentials()
  const cookie = getCookie(COOKIE)
  if (!credentials || !cookie) return false
  const [expires = '', signature = ''] = cookie.split('.')
  return equal(signature, sign(expires, sessionKey(credentials))) && Number(expires) > Date.now()
}

export function startSession(password: string): boolean {
  const credentials = adminCredentials()
  if (!credentials || !equal(password, credentials.password)) return false
  const expires = String(Date.now() + MAX_AGE * 1000)
  setCookie(COOKIE, `${expires}.${sign(expires, sessionKey(credentials))}`, {
    ...cookieOptions,
    maxAge: MAX_AGE,
  })
  return true
}

export function endSession() {
  deleteCookie(COOKIE, cookieOptions)
}
