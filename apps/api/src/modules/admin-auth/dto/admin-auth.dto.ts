import { z } from 'zod'
import { passwordSchema, emailSchema } from '../../auth/dto/auth.dto'

export const adminLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
  totpCode: z.string().regex(/^\d{6}$/).optional(),
})

export type AdminLoginDto = z.infer<typeof adminLoginSchema>
