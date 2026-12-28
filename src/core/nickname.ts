/** Checks nicknames for the public leaderboard. It stops common rude words, not every possible one. */

export const NAME_MAX = 12

/** Blocked anywhere in a name. */
const ANYWHERE = [
  'fuck', 'bitch', 'cunt', 'nigg', 'fagg', 'whore', 'slut', 'penis', 'vagina', 'pussy', 'dildo', 'hitler', 'asshole',
  'bastard', 'bullshit', 'chuda', 'choda', 'chudi', 'magir', 'khanki', 'bokacho', 'madarcho', 'shuorer',
  'চুদ', 'মাগি', 'মাগী', 'খানকি', 'বোকাচো', 'মাদারচো',
]
/** Blocked only as a whole word, because they sit inside real names such as Ishita, Nazia and Suporna. */
const WHOLE_WORD = [
  'ass', 'shit', 'shitty', 'nazi', 'porn', 'rapist', 'rape', 'wank', 'wanker', 'cock', 'dick', 'cum', 'tit', 'tits', 'fag',
  'sex', 'anal', 'kkk', 'magi', 'bal', 'বাল',
]

const LOOKALIKES: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' }

export type NameCheck = { ok: true; name: string } | { ok: false; reason: string }

export function checkNickname(input: string): NameCheck {
  const name = input.normalize('NFC').trim().replace(/\s+/g, ' ')
  if (!name) return { ok: false, reason: 'Type a nickname first.' }
  if ([...name].length > NAME_MAX) return { ok: false, reason: `Use ${NAME_MAX} characters or fewer.` }
  if (!/^[\p{L}\p{M}\p{N} _-]+$/u.test(name)) return { ok: false, reason: 'Use letters and numbers only.' }
  if (isRude(name)) return { ok: false, reason: 'Please pick another nickname.' }
  return { ok: true, name }
}

function isRude(name: string): boolean {
  const plain = name.toLowerCase().replace(/[013457]/g, (digit) => LOOKALIKES[digit]!)
  const joined = plain.replace(/[ _-]/g, '')
  // "fuuuck" is caught with every run cut to one letter, "niggger" with runs cut to two.
  const spellings = [joined, joined.replace(/(.)\1+/gu, '$1'), joined.replace(/(.)\1{2,}/gu, '$1$1')]
  const words = [...plain.split(/[ _-]+/), ...spellings]
  return ANYWHERE.some((word) => spellings.some((s) => s.includes(word))) || WHOLE_WORD.some((word) => words.includes(word))
}
