import { Suspense } from 'react'
import type { Metadata } from 'next'
import { VerifyEmailContent } from '@/components/auth/verify-email-content'

export const metadata: Metadata = {
  title: 'Verify email',
  description: 'Verify your Meridian email address.',
  robots: { index: false, follow: false },
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <Suspense fallback={<div className="h-96 w-full max-w-md" aria-hidden="true" />}>
        <VerifyEmailContent />
      </Suspense>
    </div>
  )
}
