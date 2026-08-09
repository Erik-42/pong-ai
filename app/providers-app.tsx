'use client'

import { SessionProvider } from 'next-auth/react'
import { useEffect } from 'react'

interface ProvidersProps {
  children: React.ReactNode
}

/**
 * Filtre un faux positif React DevTools (hook.js) sur les Suspense App Router.
 * Cosmétique uniquement en développement — n’affecte pas la prod.
 */
function useSuppressReactDevtoolsSuspenseNoise() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') {
      return
    }
    const needle =
      'We are cleaning up async info that was not on the parent Suspense boundary'
    const original = console.error
    console.error = (...args: unknown[]) => {
      const text = args
        .map((arg) => {
          if (typeof arg === 'string') {
            return arg
          }
          if (arg instanceof Error) {
            return arg.message
          }
          return ''
        })
        .join(' ')
      if (text.includes(needle) || text.includes('React instrumentation encountered an error')) {
        return
      }
      original.apply(console, args as Parameters<typeof console.error>)
    }
    return () => {
      console.error = original
    }
  }, [])
}

export default function Providers({ children }: ProvidersProps) {
  useSuppressReactDevtoolsSuspenseNoise()
  return (
    <SessionProvider refetchOnWindowFocus refetchInterval={60}>
      {children}
    </SessionProvider>
  )
}
