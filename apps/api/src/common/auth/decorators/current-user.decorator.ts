import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { AuthUser } from '../interfaces/auth.interface'

export const CurrentUser = createParamDecorator(
  (data: keyof AuthUser | undefined, ctx: ExecutionContext): AuthUser | string | string[] | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthUser }>()
    const user = request.user
    if (!user) return undefined
    return data ? (user[data] as never) : user
  },
)
