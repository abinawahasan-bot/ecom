'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { resetPasswordSchema, type ResetPasswordInput } from '@/lib/auth/schemas'
import { authApi } from '@/lib/auth/api'
import { ApiError } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

export function ResetPasswordForm() {
  const router = useRouter()
  const search = useSearchParams()
  const tokenFromUrl = search.get('token') ?? ''
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [tokenMissing, setTokenMissing] = useState(false)

  useEffect(() => {
    if (!tokenFromUrl) setTokenMissing(true)
  }, [tokenFromUrl])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: tokenFromUrl, password: '', confirmPassword: '' },
  })

  async function onSubmit(values: ResetPasswordInput) {
    setServerError(null)
    try {
      await authApi.resetPassword(values)
      setSuccess(true)
      setTimeout(() => router.replace('/login'), 2400)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'INVALID_TOKEN' || err.code === 'TOKEN_EXPIRED') {
          setServerError('This reset link is no longer valid. Please request a new one.')
        } else if (err.isRateLimited) {
          setServerError('Too many attempts. Please try again in a few minutes.')
        } else {
          setServerError(err.message)
        }
      } else {
        setServerError('Something went wrong. Please try again.')
      }
    }
  }

  if (tokenMissing) {
    return (
      <div className="w-full max-w-md">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Invalid link</h1>
        <p className="mt-2 text-sm text-ink-600">
          This password reset link is missing a token. Please request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-sm border border-ink-900 bg-transparent px-4 text-sm font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100"
        >
          Request a new link
        </Link>
      </div>
    )
  }

  if (success) {
    return (
      <div className="w-full max-w-md">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Password reset</h1>
        <p className="mt-2 text-sm text-ink-600">
          Your password has been updated. Taking you back to sign in&hellip;
        </p>
        <div className="mt-6">
          <Alert variant="success" title="All set">
            For your security, all other sessions have been signed out.
          </Alert>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Choose a new password</h1>
        <p className="mt-2 text-sm text-ink-600">Enter a strong password you haven&apos;t used before.</p>
      </div>

      {serverError ? (
        <div className="mb-6">
          <Alert variant="error">{serverError}</Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <input type="hidden" {...register('token')} />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 12 characters with uppercase, lowercase, a number, and a symbol."
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
          Reset password
        </Button>
      </form>
    </div>
  )
}
