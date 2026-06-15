import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ResetPasswordForm } from '@/components/auth/reset-password-form'

export const metadata: Metadata = {
  title: 'Choose a new password',
  description: 'Choose a new Meridian account password.',
  robots: { index: false, follow: false },
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <Suspense fallback={<div className="h-96 w-full max-w-md" aria-hidden="true" />}>
        <ResetPasswordForm />
      </Suspense>
    </div>
  )
}
