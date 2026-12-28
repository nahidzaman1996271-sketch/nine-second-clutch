import { describe, expect, it } from 'vitest'
import { checkNickname } from '../src/core/nickname'

describe('nicknames', () => {
  it.each(['Nahid', 'Ishita', 'Nazia', 'Nigar', 'Suporna', 'Fagun', 'Cassandra', 'Titumir', 'নাহিদ', 'Player_7', 'A-1'])('allows %s', (name) => {
    expect(checkNickname(name)).toEqual({ ok: true, name })
  })

  it.each(['fuck', 'FuUuCk', 'f u c k', 'sh1t', 'b1tch', 'a55', 'bokachoda', 'big dick', 'a_s_s'])('blocks %s', (name) => {
    expect(checkNickname(name).ok).toBe(false)
  })

  it('tidies spaces', () => {
    expect(checkNickname('  Dhaka   Ace ')).toEqual({ ok: true, name: 'Dhaka Ace' })
  })

  it('refuses empty, long and odd names', () => {
    expect(checkNickname('   ').ok).toBe(false)
    expect(checkNickname('abcdefghijklm').ok).toBe(false)
    expect(checkNickname('<b>hi</b>').ok).toBe(false)
  })
})
