import { describe, expect, it } from 'vitest'
import { cellBackground, cellBorder, cellStyle, readableTextOn } from './cell-style'
import { commissionMessage } from './commission'
import { whatsappLink } from './whatsapp'
import { formatPrice } from './work'

describe('cell-style', () => {
  it('accepts names and hex values', () => {
    expect(cellBorder('red')).toEqual({ '--cell-border': '#e6001a' })
    expect(cellBorder('#123456')).toEqual({ '--cell-border': '#123456' })
  })
  it('keeps the caption readable on dark and light walls', () => {
    expect(readableTextOn('#2b2828')).toBe('#ffffff')
    expect(readableTextOn('#ffffff')).toBe('#000000')
  })
  it('ignores values that are not colours', () => {
    expect(cellBackground('#nope')).toEqual({})
  })
  it('leaves out what was not asked for', () => {
    expect(cellStyle({ border: 'smoke' })).toEqual({ '--cell-border': '#767676' })
    expect(cellStyle({})).toEqual({})
  })
})

describe('whatsapp', () => {
  it('encodes the message', () => {
    expect(whatsappLink('994501234567', 'A & B?')).toBe('https://wa.me/994501234567?text=A%20%26%20B%3F')
  })
  it('works without a number', () => {
    expect(whatsappLink(null, 'Hi')).toBe('https://wa.me/?text=Hi')
  })
  it('includes the picture a commission refers to', () => {
    const base = { name: 'Aysel', subject: 'My cat', medium: 'Ink', size: 'Small, up to 30 cm' } as const
    expect(commissionMessage({ ...base, like: 'Rooftops' })).toContain('Similar to: “Rooftops”')
    expect(commissionMessage(base)).not.toContain('Similar')
  })
})

describe('formatPrice', () => {
  it('adds the currency to numbers, euro by default', () => {
    expect(formatPrice({ price: '100' })).toBe('€100')
    expect(formatPrice({ price: '1200', currency: 'USD' })).toBe('$1,200')
    expect(formatPrice({ price: '1.200', currency: 'GBP' })).toBe('£1,200')
    expect(formatPrice({ price: '99,50', currency: 'AZN' })).toMatch(/^₼\s?99\.50$/)
  })
  it('leaves other text alone', () => {
    for (const price of ['', '€450', 'On request']) expect(formatPrice({ price, currency: 'USD' })).toBe(price)
  })
})
