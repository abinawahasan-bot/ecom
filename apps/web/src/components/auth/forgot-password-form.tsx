'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { forgotPasswordSchema, type ForgotPasswordInput } from '@/lib/auth/schemas'
import { authApi } from '@/lib/auth/api'
import { ApiError } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })

  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null)
    try {
      await authApi.forgotPassword(values)
      setSubmitted(true)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.isRateLimited) {
          setServerError('Too many requests. Please try again in a few minutes.')
        } else {
          setServerError(err.message)
        }
      } else {
        setServerError('Something went wrong. Please try again.')
      }
    }
  }

  if (submitted) {
    return (
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Check your email</h1>
          <p className="mt-2 text-sm text-ink-600">
            If an account exists for the address you entered, a reset link is on its way.
          </p>
        </div>
        <Alert variant="info">
          The link will expire in 1 hour. If you don&apos;t receive an email, check your spam folder or try again.
        </Alert>
        <p className="mt-6 text-center text-sm text-ink-600">
          <Link href="/login" className="font-medium text-ink-900 underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Reset your password</h1>
        <p className="mt-2 text-sm text-ink-600">
          We&apos;ll email you a link to choose a new password.
        </p>
      </div>

      {serverError ? (
        <div className="mb-6">
          <Alert variant="error">{serverError}</Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />
        <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
          Send reset link
        </Button>
        <p className="text-center text-sm text-ink-600">
          <Link href="/login" className="font-medium text-ink-900 underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
