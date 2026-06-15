'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { authApi } from '@/lib/auth/api'
import { ApiError } from '@/lib/api-client'
import { Alert } from '@/components/ui/alert'

type Status = 'pending' | 'success' | 'error'

export function VerifyEmailContent() {
  const router = useRouter()
  const search = useSearchParams()
  const token = search.get('token') ?? ''
  const [status, setStatus] = useState<Status>(token ? 'pending' : 'error')
  const [message, setMessage] = useState<string | null>(
    token ? null : 'Verification link is missing a token.',
  )

  useEffect(() => {
    if (!token) return
    let cancelled = false
    authApi
      .verifyEmail({ token })
      .then(() => {
        if (!cancelled) {
          setStatus('success')
          setMessage('Your email is verified. You can now sign in.')
          setTimeout(() => router.replace('/login?verified=1'), 2400)
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiError) {
          if (err.code === 'INVALID_TOKEN' || err.code === 'TOKEN_EXPIRED') {
            setMessage('This verification link is no longer valid. Please request a new one.')
          } else {
            setMessage(err.message)
          }
        } else {
          setMessage('Verification failed. Please try again.')
        }
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [token, router])

  if (status === 'pending') {
    return (
      <div className="w-full max-w-md">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Verifying your email</h1>
        <p className="mt-2 text-sm text-ink-600">One moment&hellip;</p>
        <div className="mt-6">
          <Alert variant="info">Hold tight, this should only take a second.</Alert>
        </div>
      </div>
    )
  }

  if (status === 'success') {
    return (
      <div className="w-full max-w-md">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Email verified</h1>
        <p className="mt-2 text-sm text-ink-600">{message}</p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Verification failed</h1>
      <p className="mt-2 text-sm text-ink-600">{message}</p>
      <div className="mt-6 space-y-3">
        <Alert variant="error" title="Link invalid">
          Verification links expire after 24 hours.
        </Alert>
        <Link
          href="/verify-email/resend"
          className="inline-flex h-11 w-full items-center justify-center rounded-sm border border-ink-900 bg-transparent px-4 text-sm font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100"
        >
          Request a new link
        </Link>
        <Link
          href="/login"
          className="inline-flex h-11 w-full items-center justify-center text-sm font-medium text-ink-700 underline-offset-4 transition-colors hover:text-ink-900 hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    </div>
  )
}
