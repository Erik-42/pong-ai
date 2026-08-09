'use client'

import { useEffect, useRef, useState, type ComponentType } from 'react'

/**
 * Charge un module `default` à la demande sans Suspense (évite les faux positifs
 * React DevTools sur les boundaries next/dynamic).
 */
export function useLazyDefault<P extends object>(
  enabled: boolean,
  importer: () => Promise<{ default: ComponentType<P> }>
): ComponentType<P> | null {
  const [Comp, setComp] = useState<ComponentType<P> | null>(null)
  const importerRef = useRef(importer)
  importerRef.current = importer

  useEffect(() => {
    if (!enabled) {
      return
    }
    let cancelled = false
    void importerRef.current().then((mod) => {
      if (!cancelled) {
        setComp(() => mod.default)
      }
    })
    return () => {
      cancelled = true
    }
  }, [enabled])

  return Comp
}
