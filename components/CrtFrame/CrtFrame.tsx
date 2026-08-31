import type { ReactNode } from 'react'
import CrtRollBand from '@/components/CrtRollBand/CrtRollBand'
import './CrtFrame.css'

type CrtFrameProps = {
  children: ReactNode
  className?: string
}

/**
 * Cadre CRT (silhouette, phosphore verdâtre, scanlines, bande glissante, bezel).
 * Pas de filtre SVG sur le canvas : il le rendait invisible.
 */
export default function CrtFrame({ children, className }: CrtFrameProps) {
  const rootClass = ['crt-frame', className].filter(Boolean).join(' ')
  return (
    <div className={rootClass}>
      <div className="crt-frame__tube">
        <div className="crt-frame__screen">
          <div className="crt-frame__content">{children}</div>
          <div className="crt-frame__phosphor" aria-hidden="true" />
          <div className="crt-frame__scanlines" aria-hidden="true" />
          <CrtRollBand />
          <div className="crt-frame__grain" aria-hidden="true" />
          <div className="crt-frame__vignette" aria-hidden="true" />
          <div className="crt-frame__glass-edge" aria-hidden="true" />
        </div>
        <div className="crt-frame__bezel" aria-hidden="true" />
      </div>
    </div>
  )
}
