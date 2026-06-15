import type { Metadata } from 'next'
import { ResendVerificationForm } from '@/components/auth/resend-verification-form'

export const metadata: Metadata = {
  title: 'Resend verification',
  description: 'Request a new Meridian email verification link.',
  robots: { index: false, follow: false },
}

export default function ResendVerificationPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <ResendVerificationForm />
    </div>
  )
}
