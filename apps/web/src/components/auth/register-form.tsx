'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import Link from 'next/link'
import { registerSchema, type RegisterInput } from '@/lib/auth/schemas'
import { useSession } from '@/lib/auth/use-auth'
import { ApiError } from '@/lib/api-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

export function RegisterForm() {
  const router = useRouter()
  const { register: registerUser } = useSession()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      password: '',
      confirmPassword: '',
      firstName: '',
      lastName: '',
      acceptMarketing: false,
    },
  })

  async function onSubmit(values: RegisterInput) {
    setServerError(null)
    try {
      await registerUser(values)
      router.replace('/login?registered=1')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'EMAIL_ALREADY_EXISTS') {
          setServerError('An account with that email already exists.')
        } else if (err.isRateLimited) {
          setServerError('Too many attempts. Please try again shortly.')
        } else if (err.isValidationError) {
          setServerError(err.message)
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
        <h1 className="font-serif text-3xl font-light tracking-tighter text-ink-900">Create account</h1>
        <p className="mt-2 text-sm text-ink-600">Join Meridian. Members are first to know.</p>
      </div>

      {serverError ? (
        <div className="mb-6">
          <Alert variant="error">{serverError}</Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="First name"
            autoComplete="given-name"
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="Last name"
            autoComplete="family-name"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>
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
          autoComplete="new-password"
          required
          hint="At least 12 characters with uppercase, lowercase, a number, and a symbol."
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <label className="flex items-start gap-3 text-sm text-ink-700">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-ink-900"
            {...register('acceptMarketing')}
          />
          <span>
            I would like to receive considered updates from Meridian. Unsubscribe at any time.
          </span>
        </label>

        <p className="text-xs text-ink-500">
          By creating an account you agree to our{' '}
          <Link href="/legal/terms" className="underline-offset-4 hover:underline">
            Terms
          </Link>{' '}
          and{' '}
          <Link href="/legal/privacy" className="underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

        <Button type="submit" isLoading={isSubmitting} disabled={isSubmitting}>
          Create account
        </Button>

        <p className="text-center text-sm text-ink-600">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-ink-900 underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  )
}
