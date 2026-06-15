import { Provider } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

export interface EmailAddress {
  email: string
  name?: string
}

export interface EmailAttachment {
  filename: string
  content: Buffer | string
  contentType?: string
}

export interface SendEmailParams {
  to: EmailAddress | EmailAddress[]
  from?: EmailAddress
  subject: string
  html: string
  text?: string
  replyTo?: EmailAddress
  attachments?: EmailAttachment[]
  tags?: Record<string, string>
  headers?: Record<string, string>
  metadata?: Record<string, unknown>
}

export interface SendEmailResult {
  id: string
  provider: string
  status: 'queued' | 'sent' | 'delivered' | 'bounced' | 'failed'
  error?: string
}

export interface EmailProvider {
  readonly name: string
  send(params: SendEmailParams): Promise<SendEmailResult>
  verify(): Promise<boolean>
}

export const EMAIL_PROVIDER = Symbol('EMAIL_PROVIDER')

export function buildEmailProvider(config: ConfigService): EmailProvider {
  const providerName = (config.get<string>('EMAIL_PROVIDER') ?? 'log').toLowerCase()

  switch (providerName) {
    case 'ses':
      return buildSesProvider(config)
    case 'sendgrid':
      return buildSendGridProvider(config)
    case 'resend':
      return buildResendProvider(config)
    case 'log':
    default:
      return buildLogProvider(config)
  }
}

function buildLogProvider(config: ConfigService): EmailProvider {
  return {
    name: 'log',
    async send(params) {
      const id = `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      if (process.env.NODE_ENV !== 'test') {
        process.stdout.write(
          `[email:log] subject="${params.subject}" to=${JSON.stringify(params.to)}\n`,
        )
      }
      return { id, provider: 'log', status: 'sent' }
    },
    async verify() {
      return true
    },
  }
}

function buildSesProvider(_config: ConfigService): EmailProvider {
  throw new Error(
    'SES email provider not yet configured. Set EMAIL_PROVIDER=log for development or implement buildSesProvider.',
  )
}

function buildSendGridProvider(_config: ConfigService): EmailProvider {
  throw new Error(
    'SendGrid email provider not yet configured. Set EMAIL_PROVIDER=log for development or implement buildSendGridProvider.',
  )
}

function buildResendProvider(_config: ConfigService): EmailProvider {
  throw new Error(
    'Resend email provider not yet configured. Set EMAIL_PROVIDER=log for development or implement buildResendProvider.',
  )
}

export const emailProviderProvider: Provider = {
  provide: EMAIL_PROVIDER,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => buildEmailProvider(config),
}
