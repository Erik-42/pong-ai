import Link from 'next/link'
import './BrandTitle.css'

type BrandTitleProps = {
  id?: string
  href?: string
  /** hero = landing, menu = écran jeu /play */
  size?: 'hero' | 'menu'
  as?: 'h1' | 'p' | 'span'
}

/**
 * Titre de marque PONG AI : halo léger sur PONG, scanlines CRT sur AI.
 */
export default function BrandTitle({
  id,
  href,
  size = 'hero',
  as: Tag = 'h1',
}: BrandTitleProps) {
  const label = (
    <>
      <span className="brand-title__pong">PONG</span>{' '}
      <span className="brand-title__ai">AI</span>
    </>
  )

  const content = href ? (
    <Link className="brand-title__link" href={href}>
      {label}
    </Link>
  ) : (
    label
  )

  return (
    <Tag
      id={id}
      className={`brand-title brand-title--${size}`}
    >
      {content}
    </Tag>
  )
}
