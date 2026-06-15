import { Suspense } from 'react'
import type { Metadata } from 'next'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your Meridian account.',
  robots: { index: false, follow: false },
}

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <Suspense fallback={<div className="h-96 w-full max-w-md" aria-hidden="true" />}>
        <LoginForm />
      </Suspense>
    </div>
  )
}
