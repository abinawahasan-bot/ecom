import { Injectable, CanActivate, type ExecutionContext, ForbiddenException } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { RbacService } from '../rbac.service'
import { ROLES_KEY } from '../decorators/roles.decorator'
import type { Role, AuthUser } from '../../../common/auth/interfaces/auth.interface'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rbac: RbacService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!required || required.length === 0) return true

    const request = context.switchToHttp().getRequest<{ user?: AuthUser }>()
    const user = request.user
    if (!user) throw new ForbiddenException('Authentication required')

    if (!this.rbac.hasRole(user.roles, required)) {
      throw new ForbiddenException('Insufficient role')
    }
    return true
  }
}
