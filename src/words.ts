import type { Lang } from './catalog'
import type { Command, Mode, Signal } from './exchange'
export const t = (lang: Lang) => (en: string, hi: string) => (lang === 'en' ? en : hi)
type Pairs<T extends string> = Record<T, Record<Lang, string>>
export const modes: Pairs<Mode> = {
  touch: { en: 'Touch', hi: 'छूकर' },
  partner: { en: 'Partner', hi: 'साथी के साथ' },
  switch: { en: 'One switch', hi: 'एक स्विच' },
}
export const signals: Pairs<Signal> = {
  nod: { en: 'Nod for yes, shake for no', hi: 'हाँ के लिए सिर ऊपर-नीचे, नहीं के लिए दाएँ-बाएँ' },
  eyes: { en: 'Look up for yes, down for no', hi: 'हाँ के लिए ऊपर देखें, नहीं के लिए नीचे' },
  personal: { en: 'We have our own signals', hi: 'हमारे अपने इशारे हैं' },
}
export const labels: Pairs<Command> = {
  accept: { en: "Yes, that's right", hi: 'हाँ, सही है' },
  correct: { en: 'No, try again', hi: 'नहीं, फिर चुनें' },
  unclear: { en: 'Not sure', hi: 'पता नहीं' },
  check: { en: 'Check together', hi: 'मिलकर जाँचें' },
  clear: { en: 'Clear message', hi: 'संदेश हटाएँ' },
  again: { en: 'Ask again', hi: 'फिर पूछें' },
  back: { en: 'All groups', hi: 'सभी समूह' },
  spell: { en: 'Spell a message', hi: 'अक्षर चुनें' },
  end: { en: 'Back to touch', hi: 'छूकर चुनें' },
  'speak-en': { en: 'Play English', hi: 'अंग्रेज़ी में सुनें' },
  'speak-hi': { en: 'Play Hindi', hi: 'हिन्दी में सुनें' },
  pause: { en: 'Pause', hi: 'ठहरें' },
}
