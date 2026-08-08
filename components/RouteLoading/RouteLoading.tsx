'use client'

import './RouteLoading.css'

type RouteLoadingProps = {
  label?: string
}

/**
 * Shell de chargement pour les navigations de route (loading.tsx).
 */
export default function RouteLoading({
  label = 'Chargement…',
}: RouteLoadingProps) {
  return (
    <div className="route-loading" role="status" aria-live="polite">
      <p className="route-loading__label">{label}</p>
    </div>
  )
}
