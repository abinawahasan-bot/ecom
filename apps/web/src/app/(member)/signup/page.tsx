import type { Metadata } from 'next'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
  title: 'Create account',
  description: 'Create a Meridian account.',
  robots: { index: false, follow: false },
}

export default function SignupPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-6 py-12">
      <RegisterForm />
    </div>
  )
}
