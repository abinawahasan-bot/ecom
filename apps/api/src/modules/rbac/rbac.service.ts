import { Injectable } from '@nestjs/common'
import { getPermissionsForRoles } from './role-permissions'
import type { Role } from '../../common/auth/interfaces/auth.interface'

@Injectable()
export class RbacService {
  expandPermissions(roles: Role[]): string[] {
    return getPermissionsForRoles(roles)
  }

  hasPermission(userPermissions: string[], required: string): boolean {
    if (userPermissions.includes('*:*')) return true
    if (userPermissions.includes(required)) return true
    const [resource] = required.split(':')
    if (resource && userPermissions.includes(`${resource}:*`)) return true
    return false
  }

  hasAnyPermission(userPermissions: string[], required: string[]): boolean {
    return required.some(p => this.hasPermission(userPermissions, p))
  }

  hasAllPermissions(userPermissions: string[], required: string[]): boolean {
    return required.every(p => this.hasPermission(userPermissions, p))
  }

  hasRole(userRoles: Role[], required: Role | Role[]): boolean {
    const required_ = Array.isArray(required) ? required : [required]
    return required_.some(r => userRoles.includes(r))
  }
}
