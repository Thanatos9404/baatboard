import { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { type Card, type Lang, clip, other } from './catalog'
import { current, fresh, isScanning, transition, type Event } from './exchange'
import { getAudio, warmAudio } from './audio'
import { PressGuard } from './guard'

export type Panel = 'guide' | 'share' | 'print' | null
export type Session = ReturnType<typeof useSession>
type Playing = Lang | 'error' | null

function useVoice() {
  const node = useRef<{ sound: HTMLAudioElement; url: string } | null>(null)
  const key = useRef<string | null>(null)
  const serial = useRef(0)
  useEffect(() => {
    void warmAudio().catch(() => {})
  }, [])
  const [playing, setPlaying] = useState<Playing>(null)
  const stop = useCallback(() => {
    const old = node.current
    node.current = null
    key.current = null
    serial.current++
    if (old) {
      old.sound.pause()
      URL.revokeObjectURL(old.url)
    }
    setPlaying(null)
  }, [])
  const play = useCallback(
    (card: Card, lang: Lang) => {
      const name = clip(card, lang)
      const same = key.current === name
      stop()
      if (same) return
      const turn = serial.current
      key.current = name
      setPlaying(lang)
      getAudio(name, (data) => {
        if (serial.current !== turn) return
        if (!data) {
          stop()
          setPlaying('error')
          return
        }
        const url = URL.createObjectURL(data)
        const sound = new Audio(url)
        node.current = { sound, url }
        const finish = (status: Playing) => {
          if (node.current?.sound !== sound) return
          stop()
          setPlaying(status)
        }
        sound.onended = () => finish(null)
        sound.onerror = () => finish('error')
        void sound.play().catch(() => finish('error'))
      })
    },
    [stop],
  )
  return { playing, stop, play }
}

// Read an allowlisted bookmark once. A URL can set the language and open
// instructions, never supply text, start a timer or select a response.
function launch(hash: string) {
  const s = fresh()
  if (hash === '#switch' || hash === '#hi-switch') return transition(s, { type: 'mode', mode: 'switch' })
  if (hash === '#practice' || hash === '#hi-practice') return transition(s, { type: 'practice' })
  return s
}

export function useSession() {
  const [s, dispatch] = useReducer(transition, location.hash, launch)
  const [lang, setLang] = useState<Lang>(() =>
    ['#hi', '#hi-switch', '#hi-practice'].includes(location.hash) ? 'hi' : 'en',
  )
  const [panel, setPanel] = useState<Panel>(null)
  const [flipped, setFlipped] = useState(false)
  const [pressing, setPressing] = useState(false)
  const [guarded, setGuarded] = useState(false)
  const { playing, play, stop } = useVoice()
  const guard = useRef(new PressGuard())
  const page = s.page

  useLayoutEffect(() => {
    guard.current.enter(performance.now())
    setGuarded(false)
    setPressing(false)
    setFlipped(false)
    stop()
  }, [page, stop])
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.title =
      lang === 'en'
        ? 'BaatBoard · English and Hindi communication board'
        : 'BaatBoard · हिन्दी और अंग्रेज़ी में बातचीत'
  }, [lang])

  function showPanel(name: Panel) {
    if (name) {
      stop()
      dispatch({ type: 'pause' })
    }
    setPanel(name)
  }
  const send = useCallback(
    (event: Event) => {
      if (
        ((event.type === 'command' && event.name === 'accept') ||
          (event.type === 'pick' && s.mode === 'partner')) &&
        !guard.current.attempt(performance.now(), 'tap')
      ) {
        setGuarded(true)
        return
      }
      setGuarded(false)
      if (
        event.type === 'pause' ||
        event.type === 'point' ||
        event.type === 'move' ||
        event.type === 'pick'
      )
        stop()
      dispatch(event)
    },
    [stop, s.mode],
  )

  const hit = useCallback(
    (kind: 'key' | 'tap', repeat = false) => {
      if (!guard.current.attempt(performance.now(), kind, repeat)) return
      if (s.paused) {
        dispatch({ type: 'resume' })
        return
      }
      const option = current(s)
      if (
        option?.kind === 'command' &&
        (option.name === 'speak-hi' || option.name === 'speak-en') &&
        'msg' in page &&
        page.msg.kind === 'fixed'
      ) {
        play(page.msg, option.name === 'speak-en' ? 'en' : 'hi')
        return
      }
      send({ type: 'pick' })
    },
    [s, send, play, page],
  )

  // Freeze the scan while a finger is on the target. Selection still happens
  // on release, so dragging away can cancel. Restart with a full interval.
  useLayoutEffect(() => {
    if (!isScanning(s) || panel || pressing) return
    const timer = window.setTimeout(() => dispatch({ type: 'tick' }), s.speed * 1000)
    return () => window.clearTimeout(timer)
  }, [s, panel, pressing])
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if (panel || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        return
      }
      if (s.mode === 'switch' && page.at !== 'setup' && e.key === ' ') {
        e.preventDefault()
        if (!pressing) hit('key', e.repeat)
      } else if (e.key === 'Escape') {
        if (s.mode !== 'touch' && page.at !== 'setup') send({ type: 'pause' })
        else if ('msg' in page) send({ type: 'command', name: 'clear' })
        else if (page.at === 'setup') send({ type: 'mode', mode: 'touch' })
      }
    }
    function release(e: KeyboardEvent) {
      if (e.key === ' ') guard.current.release()
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', release)
    return () => {
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', release)
    }
  }, [hit, panel, send, s.mode, page, pressing])
  useEffect(() => {
    function pause() {
      setPressing(false)
      guard.current.release()
      guard.current.enter(performance.now())
      stop()
      dispatch({ type: 'pause' })
    }
    function visibility() {
      if (document.hidden) pause()
    }
    // A restored browser page should not redisplay the previous person's message.
    function leave() {
      pause()
      dispatch({ type: 'mode', mode: 'touch' })
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload()
    }
    window.addEventListener('pagehide', leave)
    window.addEventListener('pageshow', restore)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', leave)
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', visibility)
      stop()
    }
  }, [stop])

  return {
    s,
    lang,
    changeLanguage: () => setLang(other),
    send,
    play,
    playing,
    hit,
    pressing,
    setPressing,
    flipped,
    flip: () => setFlipped(!flipped),
    panel,
    showPanel,
    guarded,
  }
}
