'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { useSession } from '@/lib/auth/use-auth'
import { ChangePasswordForm } from '@/components/auth/change-password-form'
import { Button } from '@/components/ui/button'

export default function AccountPage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated, logout, hasRole } = useSession()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login?callbackUrl=/account')
    }
  }, [isLoading, isAuthenticated, router])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <p className="text-sm text-ink-500">Loading&hellip;</p>
      </div>
    )
  }
  if (!user) return null

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <header className="mb-12">
        <p className="text-xs font-medium uppercase tracking-widest text-ink-500">Account</p>
        <h1 className="mt-3 font-serif text-4xl font-light tracking-tighter text-ink-900">
          {user.firstName ? `Hello, ${user.firstName}` : 'Hello'}
        </h1>
        <p className="mt-2 text-sm text-ink-600">{user.email}</p>
        {!user.emailVerified ? (
          <p className="mt-3 inline-flex items-center rounded-sm border border-ember-200 bg-ember-50 px-3 py-1 text-xs text-ember-700">
            Email not verified
          </p>
        ) : null}
      </header>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl font-light tracking-tighter text-ink-900">Settings</h2>
        <div className="rounded-sm border border-stone-200 bg-paper-50 p-6">
          <h3 className="text-sm font-medium uppercase tracking-wider text-ink-500">Change password</h3>
          <div className="mt-4">
            <ChangePasswordForm />
          </div>
        </div>
      </section>

      <section className="mt-12 space-y-3">
        <h2 className="font-serif text-2xl font-light tracking-tighter text-ink-900">Session</h2>
        <div className="rounded-sm border border-stone-200 bg-paper-50 p-6">
          <p className="text-sm text-ink-700">
            Member since {new Date(user.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })}.
            {user.loyaltyTier ? ` Loyalty tier: ${user.loyaltyTier}.` : null}
          </p>
          {hasRole('admin') || hasRole('staff') ? (
            <p className="mt-2 text-xs text-ink-500">Staff member — admin tools available.</p>
          ) : null}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button variant="secondary" onClick={() => logout(false)}>
              Sign out
            </Button>
            <Button variant="ghost" onClick={() => logout(true)}>
              Sign out of all sessions
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
