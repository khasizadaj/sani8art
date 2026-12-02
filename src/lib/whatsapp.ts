import type { Work } from './work'

/** Builds a wa.me link. Without a number, WhatsApp asks the sender to pick a chat. */
export function whatsappLink(number: string | null, message: string) {
  return `https://wa.me/${number ?? ''}?text=${encodeURIComponent(message)}`
}

export function buyMessage(work: Pick<Work, 'title' | 'year'>) {
  return `Hello, I would like to buy “${work.title}” (${work.year}). Is it still available?`
}
