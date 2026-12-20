import { useEffect, useState } from 'react'

import { portable } from './resource'
export type Status = 'portable' | 'checking' | 'ready' | 'offline' | 'unavailable' | 'update'
export function useOffline() {
  const [status, setStatus] = useState<Status>('checking')
  useEffect(() => {
    if (portable) {
      setStatus('portable')
      return
    }
    let live = true,
      request = 0
    const update = (value: Status) => {
      if (live) setStatus(value)
    }
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      update('unavailable')
      return
    }
    const worker = navigator.serviceWorker
    let registration: ServiceWorkerRegistration | undefined
    const check = () => {
      const controller = worker.controller
      const ticket = ++request
      if (!controller) return
      const channel = new MessageChannel()
      const timeout = window.setTimeout(() => {
        channel.port1.close()
        if (request === ticket) update('unavailable')
      }, 10000)
      channel.port1.onmessage = (e) => {
        clearTimeout(timeout)
        channel.port1.close()
        if (request !== ticket) return
        update(
          !e.data?.complete
            ? 'unavailable'
            : registration?.waiting
              ? 'update'
              : navigator.onLine
                ? 'ready'
                : 'offline',
        )
      }
      controller.postMessage({ type: 'BAAT_STATUS', online: navigator.onLine }, [channel.port2])
    }
    async function install() {
      try {
        registration = await worker.register('/sw.js', { updateViaCache: 'none' })
        if (!live) return
        const watch = () => {
          const installing = registration?.installing
          installing?.addEventListener('statechange', () => {
            if (installing.state === 'installed' || installing.state === 'activated') check()
            if (installing.state === 'redundant' && !worker.controller) update('unavailable')
          })
        }
        registration.addEventListener('updatefound', watch)
        watch()
        check()
      } catch {
        // Registration can fail offline while the current worker still serves a full copy.
        if (worker.controller) check()
        else update('unavailable')
      }
    }
    worker.addEventListener('controllerchange', check)
    window.addEventListener('online', check)
    window.addEventListener('offline', check)
    function visible() {
      if (!document.hidden) check()
    }
    document.addEventListener('visibilitychange', visible)
    const deadline = window.setTimeout(() => {
      if (!worker.controller) update('unavailable')
    }, 35000)
    void install()
    return () => {
      live = false
      clearTimeout(deadline)
      worker.removeEventListener('controllerchange', check)
      window.removeEventListener('online', check)
      window.removeEventListener('offline', check)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [])
  return status
}
