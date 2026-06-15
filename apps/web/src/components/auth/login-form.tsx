'use client'

import { useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { loginSchema, type LoginInput } from '@/lib/auth/schemas'
import { useSession } from '@/lib/auth/use-auth'
import { ApiError } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

export function LoginForm() {
  const router = useRouter()
  const search = useSearchParams()
  const callbackUrl = search.get('callbackUrl') ?? '/account'
  const justRegistered = search.get('registered') === '1'
  const { login } = useSession()
  const [serverError, setServerError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: false },
  })

  async function onSubmit(values: LoginInput) {
    setServerError(null)
    try {
      await login(values)
      startTransition(() => {
        router.replace(callbackUrl)
        router.refresh()
      })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_NOT_VERIFIED') {
          setServerError('Please verify your email before signing in. Check your inbox for a verification link.')
        } else if (err.code === 'ACCOUNT_LOCKED') {
          setServerError('Your account is temporarily locked. Please try again later or reset your password.')
        } else if (err.code === 'INVALID_CREDENTIALS') {
          setServerError('Email or password is incorrect.')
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

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 text-center">
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Sign in</h1>
        <p className="mt-2 text-sm text-ink-600">Welcome back to Meridian.</p>
      </div>

      {justRegistered ? (
        <div className="mb-6">
          <Alert variant="success" title="Account created">
            Please check your email to verify your address before signing in.
          </Alert>
        </div>
      ) : null}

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
        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Your password"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex items-center justify-between text-sm">
          <label className="inline-flex items-center gap-2 text-ink-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-ink-900"
              {...register('rememberMe')}
            />
            Keep me signed in
          </label>
          <Link href="/forgot-password" className="text-ink-700 underline-offset-4 hover:text-ink-900 hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" isLoading={isSubmitting || isPending} disabled={isSubmitting || isPending}>
          Sign in
        </Button>

        <p className="text-center text-sm text-ink-600">
          New to Meridian?{' '}
          <Link href="/signup" className="font-medium text-ink-900 underline-offset-4 hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  )
}
