import { describe, expect, it } from 'vitest'
import { parseAuthHash } from './account'

describe('parseAuthHash', () => {
  it('reads the token from the OAuth redirect hash', () => {
    expect(parseAuthHash('#access_token=abc.DEF-1_2&token_type=Bearer&expires_in=31536000')).toBe(
      'abc.DEF-1_2',
    )
  })

  it('rejects missing or malformed tokens', () => {
    expect(parseAuthHash('')).toBeNull()
    expect(parseAuthHash('#error=access_denied')).toBeNull()
    expect(parseAuthHash('#access_token=')).toBeNull()
    expect(parseAuthHash('#access_token=a%20b<script>')).toBeNull()
  })
})
