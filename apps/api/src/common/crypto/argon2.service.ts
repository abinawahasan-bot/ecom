import { Injectable } from '@nestjs/common'
import * as argon2 from 'argon2'

const ARGON2_OPTIONS: argon2.Options = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
}

@Injectable()
export class Argon2Service {
  async hash(plain: string): Promise<string> {
    if (!plain || plain.length < 12) {
      throw new Error('Password must be at least 12 characters')
    }
    return argon2.hash(plain, ARGON2_OPTIONS)
  }

  async verify(hash: string, plain: string): Promise<boolean> {
    if (!hash || !plain) return false
    try {
      return await argon2.verify(hash, plain)
    } catch {
      return false
    }
  }

  async needsRehash(hash: string): Promise<boolean> {
    return argon2.needsRehash(hash, ARGON2_OPTIONS)
  }
}
