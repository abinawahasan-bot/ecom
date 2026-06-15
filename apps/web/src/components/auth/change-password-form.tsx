'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { changePasswordSchema, type ChangePasswordInput } from '@/lib/auth/schemas'
import { useSession } from '@/lib/auth/use-auth'
import { ApiError } from '@/lib/api-client'
import { useToast } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert } from '@/components/ui/alert'

export function ChangePasswordForm() {
  const { changePassword, logout } = useSession()
  const toast = useToast()
  const [serverError, setServerError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  async function onSubmit(values: ChangePasswordInput) {
    setServerError(null)
    try {
      await changePassword(values)
      setSuccess(true)
      reset()
      toast.success('Password updated. Please sign in again.')
      setTimeout(() => logout(false), 1500)
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === 'INVALID_CREDENTIALS') {
          setServerError('Your current password is incorrect.')
        } else if (err.isRateLimited) {
          setServerError('Too many attempts. Please try again shortly.')
        } else {
          setServerError(err.message)
        }
      } else {
        setServerError('Something went wrong. Please try again.')
      }
    }
  }

  if (success) {
    return (
      <Alert variant="success" title="Password updated">
        For your security, all other sessions have been signed out. Redirecting&hellip;
      </Alert>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
      {serverError ? <Alert variant="error">{serverError}</Alert> : null}
      <Input
        label="Current password"
        type="password"
        autoComplete="current-password"
        required
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        hint="At least 12 characters with uppercase, lowercase, a number, and a symbol."
        error={errors.newPassword?.message}
        {...register('newPassword')}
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
        Update password
      </Button>
    </form>
  )
}
