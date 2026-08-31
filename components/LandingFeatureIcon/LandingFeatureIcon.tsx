import './LandingFeatureIcon.css'

export type LandingFeatureIconName = 'multiplayer' | 'ai' | 'browser'

type LandingFeatureIconProps = {
  name: LandingFeatureIconName
}

export default function LandingFeatureIcon({ name }: LandingFeatureIconProps) {
  if (name === 'multiplayer') {
    return (
      <svg
        className="landing-feature-icon"
        viewBox="0 0 48 48"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="24" cy="12" r="7" fill="currentColor" />
        <path
          d="M12 42c0-8 5.5-14 12-14s12 6 12 14"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M18 28h12v4H18z" fill="currentColor" />
      </svg>
    )
  }

  if (name === 'ai') {
    return (
      <svg
        className="landing-feature-icon"
        viewBox="0 0 48 48"
        aria-hidden="true"
        focusable="false"
      >
        <rect
          x="12"
          y="10"
          width="24"
          height="22"
          rx="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />
        <circle cx="19" cy="20" r="2.5" fill="currentColor" />
        <circle cx="29" cy="20" r="2.5" fill="currentColor" />
        <rect x="18" y="26" width="12" height="3" fill="currentColor" />
        <path
          d="M24 6v4M10 18H6M42 18h-4M16 36l-3 6M32 36l3 6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  return (
    <svg
      className="landing-feature-icon"
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="24"
        cy="24"
        r="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <circle
        cx="24"
        cy="24"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        d="M24 8v8M24 32v8M8 24h8M32 24h8"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  )
}
