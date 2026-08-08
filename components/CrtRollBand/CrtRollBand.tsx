'use client'

import { useEffect, useRef } from 'react'
import './CrtRollBand.css'

/**
 * Bande parasite CRT : part d’une position aléatoire (souvent le bas)
 * et remonte avec une légère déformation.
 */
export default function CrtRollBand() {
  const bandRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = bandRef.current
    if (!el) {
      return
    }

    let pauseTimer = 0

    const pickStart = () => {
      const r = Math.random()
      // Souvent depuis le bas, parfois milieu ou plus haut
      if (r < 0.55) {
        return 92 + Math.random() * 28
      }
      if (r < 0.82) {
        return 48 + Math.random() * 38
      }
      return 18 + Math.random() * 28
    }

    const startRoll = () => {
      const from = pickStart()
      const dur = 6.2 + Math.random() * 5.5
      const skew = (Math.random() * 3.2 + 1.2) * (Math.random() < 0.5 ? -1 : 1)
      el.style.setProperty('--crt-roll-from', `${from}%`)
      el.style.setProperty('--crt-roll-dur', `${dur}s`)
      el.style.setProperty('--crt-roll-skew', `${skew}deg`)
      el.style.animation = 'none'
      // Force reflow pour relancer l’anim
      void el.offsetWidth
      el.style.animation = ''
    }

    const onEnd = () => {
      window.clearTimeout(pauseTimer)
      pauseTimer = window.setTimeout(startRoll, 350 + Math.random() * 3200)
    }

    startRoll()
    el.addEventListener('animationend', onEnd)
    return () => {
      el.removeEventListener('animationend', onEnd)
      window.clearTimeout(pauseTimer)
    }
  }, [])

  return <div ref={bandRef} className="crt-roll-band" aria-hidden="true" />
}
