import { Injectable, Logger, Inject, Optional } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../../common/prisma/prisma.service'
import {
  EMAIL_PROVIDER,
  type EmailProvider,
  type SendEmailParams,
  type SendEmailResult,
} from './providers/email.provider'

export type EmailLocale = 'en-US' | 'en-GB' | 'en-EU' | 'fr-FR' | 'de-DE' | 'es-ES' | 'it-IT' | 'ja-JP'

export interface EmailTemplate {
  subject: string
  html: string
  text: string
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name)
  private readonly fromAddress: string
  private readonly fromName: string
  private readonly webUrl: string

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @Optional() @Inject(EMAIL_PROVIDER) private readonly provider: EmailProvider | null,
  ) {
    this.fromAddress = config.getOrThrow<string>('EMAIL_FROM_ADDRESS')
    this.fromName = config.get<string>('EMAIL_FROM_NAME', 'Meridian')
    this.webUrl = config.getOrThrow<string>('WEB_URL')
  }

  async sendEmailVerification(
    email: string,
    locale: string,
    verifyUrl: string,
  ): Promise<SendEmailResult> {
    return this.sendTemplate({
      email,
      locale: locale as EmailLocale,
      template: 'email-verification',
      variables: { verifyUrl, year: String(new Date().getFullYear()) },
    })
  }

  async sendPasswordReset(
    email: string,
    locale: string,
    resetUrl: string,
  ): Promise<SendEmailResult> {
    return this.sendTemplate({
      email,
      locale: locale as EmailLocale,
      template: 'password-reset',
      variables: { resetUrl, year: String(new Date().getFullYear()), expiresInMinutes: '60' },
    })
  }

  async sendPasswordChanged(
    email: string,
    locale: string,
  ): Promise<SendEmailResult> {
    return this.sendTemplate({
      email,
      locale: locale as EmailLocale,
      template: 'password-changed',
      variables: { year: String(new Date().getFullYear()) },
    })
  }

  async sendOrderConfirmation(args: {
    email: string
    locale: string
    orderNumber: string
    orderUrl: string
    total: string
    currency: string
  }): Promise<SendEmailResult> {
    return this.sendTemplate({
      email: args.email,
      locale: args.locale as EmailLocale,
      template: 'order-confirmation',
      variables: {
        orderNumber: args.orderNumber,
        orderUrl: args.orderUrl,
        total: args.total,
        currency: args.currency,
        year: String(new Date().getFullYear()),
      },
    })
  }

  async sendShipmentNotification(args: {
    email: string
    locale: string
    orderNumber: string
    trackingNumber: string
    carrier: string
    trackingUrl: string
  }): Promise<SendEmailResult> {
    return this.sendTemplate({
      email: args.email,
      locale: args.locale as EmailLocale,
      template: 'shipment-notification',
      variables: {
        orderNumber: args.orderNumber,
        trackingNumber: args.trackingNumber,
        carrier: args.carrier,
        trackingUrl: args.trackingUrl,
        year: String(new Date().getFullYear()),
      },
    })
  }

  async sendWelcomeEmail(
    email: string,
    firstName: string | null,
    locale: string,
  ): Promise<SendEmailResult> {
    return this.sendTemplate({
      email,
      locale: locale as EmailLocale,
      template: 'welcome',
      variables: { firstName: firstName ?? '', year: String(new Date().getFullYear()) },
    })
  }

  private async sendTemplate(args: {
    email: string
    locale: EmailLocale
    template:
      | 'email-verification'
      | 'password-reset'
      | 'password-changed'
      | 'order-confirmation'
      | 'shipment-notification'
      | 'welcome'
    variables: Record<string, string>
  }): Promise<SendEmailResult> {
    const tmpl = this.renderTemplate(args.template, args.locale, args.variables)
    const params: SendEmailParams = {
      to: { email: args.email },
      from: { email: this.fromAddress, name: this.fromName },
      subject: tmpl.subject,
      html: tmpl.html,
      text: tmpl.text,
      tags: { template: args.template },
      headers: { 'X-Meridian-Template': args.template },
    }
    return this.send(params)
  }

  async send(params: SendEmailParams): Promise<SendEmailResult> {
    if (!this.provider) {
      this.logger.error('No email provider configured')
      return { id: '', provider: 'none', status: 'failed', error: 'no provider' }
    }
    const enriched: SendEmailParams = {
      ...params,
      from: params.from ?? { email: this.fromAddress, name: this.fromName },
    }
    try {
      const result = await this.provider.send(enriched)
      await this.recordDelivery({
        provider: result.provider,
        providerId: result.id,
        to: Array.isArray(enriched.to) ? enriched.to[0]!.email : enriched.to.email,
        subject: enriched.subject,
        status: result.status,
      })
      return result
    } catch (err) {
      const message = err instanceof Error ? err.message : 'unknown error'
      this.logger.error(`email send failed: ${message}`, err instanceof Error ? err.stack : undefined)
      return { id: '', provider: this.provider.name, status: 'failed', error: message }
    }
  }

  private async recordDelivery(args: {
    provider: string
    providerId: string
    to: string
    subject: string
    status: string
  }): Promise<void> {
    try {
      await this.prisma.notification.create({
        data: {
          channel: 'email',
          recipient: args.to,
          subject: args.subject,
          provider: args.provider,
          providerMessageId: args.providerId || null,
          status: args.status,
          payload: {},
        },
      })
    } catch (err) {
      this.logger.warn(
        `failed to record notification delivery: ${err instanceof Error ? err.message : 'unknown'}`,
      )
    }
  }

  private renderTemplate(
    name: 'email-verification' | 'password-reset' | 'password-changed' | 'order-confirmation' | 'shipment-notification' | 'welcome',
    locale: EmailLocale,
    vars: Record<string, string>,
  ): EmailTemplate {
    const t = TEMPLATES[name]
    const subject = t.subjects[locale] ?? t.subjects['en-US']!
    const html = interpolate(t.html[locale] ?? t.html['en-US']!, vars)
    const text = interpolate(t.text[locale] ?? t.text['en-US']!, vars)
    return { subject, html, text }
  }
}

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_match, key: string) => {
    const value = vars[key]
    return value === undefined ? '' : escapeHtml(value)
  })
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const TEMPLATES = {
  'email-verification': {
    subjects: {
      'en-US': 'Confirm your Meridian account',
      'en-GB': 'Confirm your Meridian account',
      'en-EU': 'Confirm your Meridian account',
      'fr-FR': 'Confirmez votre compte Meridian',
      'de-DE': 'Bestätigen Sie Ihr Meridian-Konto',
      'es-ES': 'Confirma tu cuenta de Meridian',
      'it-IT': 'Conferma il tuo account Meridian',
      'ja-JP': 'Meridianアカウントの確認',
    },
    html: {
      'en-US': `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:32px 24px"><h1 style="font-size:24px;font-weight:500;letter-spacing:-0.01em;margin:0 0 24px">Confirm your email</h1><p style="font-size:15px;line-height:1.6;margin:0 0 24px">Welcome to Meridian. Please confirm your email address to activate your account.</p><p style="margin:32px 0"><a href="{{verifyUrl}}" style="background:#1a1a1a;color:#fff;padding:12px 24px;text-decoration:none;border-radius:2px;display:inline-block;font-size:14px">Verify email</a></p><p style="font-size:13px;color:#666;line-height:1.6;margin:24px 0 0">If the button does not work, copy and paste this URL into your browser:<br><span style="word-break:break-all">{{verifyUrl}}</span></p><p style="font-size:13px;color:#666;margin:32px 0 0">If you did not create this account, you can safely ignore this email.</p><hr style="border:none;border-top:1px solid #eee;margin:32px 0"><p style="font-size:12px;color:#999;margin:0">&copy; {{year}} Meridian. All rights reserved.</p></body></html>`,
    },
    text: {
      'en-US': `Confirm your Meridian account\n\nPlease open the link below to verify your email:\n{{verifyUrl}}\n\nIf you did not create this account, you can safely ignore this email.\n\n&copy; {{year}} Meridian.`,
    },
  },
  'password-reset': {
    subjects: {
      'en-US': 'Reset your Meridian password',
      'en-GB': 'Reset your Meridian password',
      'en-EU': 'Reset your Meridian password',
      'fr-FR': 'Réinitialisez votre mot de passe Meridian',
      'de-DE': 'Setzen Sie Ihr Meridian-Passwort zurück',
      'es-ES': 'Restablece tu contraseña de Meridian',
      'it-IT': 'Reimposta la tua password Meridian',
      'ja-JP': 'Meridianパスワードの再設定',
    },
    html: {
      'en-US': `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:32px 24px"><h1 style="font-size:24px;font-weight:500;letter-spacing:-0.01em;margin:0 0 24px">Reset your password</h1><p style="font-size:15px;line-height:1.6;margin:0 0 24px">We received a request to reset the password for your Meridian account. This link will expire in {{expiresInMinutes}} minutes.</p><p style="margin:32px 0"><a href="{{resetUrl}}" style="background:#1a1a1a;color:#fff;padding:12px 24px;text-decoration:none;border-radius:2px;display:inline-block;font-size:14px">Reset password</a></p><p style="font-size:13px;color:#666;line-height:1.6;margin:24px 0 0">If the button does not work, copy and paste this URL into your browser:<br><span style="word-break:break-all">{{resetUrl}}</span></p><p style="font-size:13px;color:#666;margin:32px 0 0">If you did not request this change, you can safely ignore this email. Your password will remain unchanged.</p><hr style="border:none;border-top:1px solid #eee;margin:32px 0"><p style="font-size:12px;color:#999;margin:0">&copy; {{year}} Meridian. All rights reserved.</p></body></html>`,
    },
    text: {
      'en-US': `Reset your Meridian password\n\nOpen the link below to choose a new password (expires in {{expiresInMinutes}} minutes):\n{{resetUrl}}\n\nIf you did not request this, ignore this email.\n\n&copy; {{year}} Meridian.`,
    },
  },
  'password-changed': {
    subjects: {
      'en-US': 'Your Meridian password was changed',
    },
    html: {
      'en-US': `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:32px 24px"><h1 style="font-size:24px;font-weight:500;letter-spacing:-0.01em;margin:0 0 24px">Your password was changed</h1><p style="font-size:15px;line-height:1.6;margin:0 0 24px">This is a confirmation that the password for your Meridian account has just been changed.</p><p style="font-size:13px;color:#666;margin:32px 0 0">If you did not make this change, please contact support immediately.</p><hr style="border:none;border-top:1px solid #eee;margin:32px 0"><p style="font-size:12px;color:#999;margin:0">&copy; {{year}} Meridian. All rights reserved.</p></body></html>`,
    },
    text: {
      'en-US': `Your Meridian password was changed\n\nIf you did not make this change, please contact support immediately.\n\n&copy; {{year}} Meridian.`,
    },
  },
  'order-confirmation': {
    subjects: {
      'en-US': 'Order {{orderNumber}} confirmed',
    },
    html: {
      'en-US': `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:32px 24px"><h1 style="font-size:24px;font-weight:500;letter-spacing:-0.01em;margin:0 0 24px">Thank you for your order</h1><p style="font-size:15px;line-height:1.6;margin:0 0 24px">Your order <strong>{{orderNumber}}</strong> has been received. Total: <strong>{{total}} {{currency}}</strong>.</p><p style="margin:32px 0"><a href="{{orderUrl}}" style="background:#1a1a1a;color:#fff;padding:12px 24px;text-decoration:none;border-radius:2px;display:inline-block;font-size:14px">View order</a></p><hr style="border:none;border-top:1px solid #eee;margin:32px 0"><p style="font-size:12px;color:#999;margin:0">&copy; {{year}} Meridian. All rights reserved.</p></body></html>`,
    },
    text: {
      'en-US': `Order {{orderNumber}} confirmed\n\nTotal: {{total}} {{currency}}\n\nView your order: {{orderUrl}}\n\n&copy; {{year}} Meridian.`,
    },
  },
  'shipment-notification': {
    subjects: {
      'en-US': 'Your order {{orderNumber}} has shipped',
    },
    html: {
      'en-US': `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:32px 24px"><h1 style="font-size:24px;font-weight:500;letter-spacing:-0.01em;margin:0 0 24px">Your order has shipped</h1><p style="font-size:15px;line-height:1.6;margin:0 0 24px">Order <strong>{{orderNumber}}</strong> is on its way via {{carrier}}.</p><p style="font-size:15px;line-height:1.6;margin:0 0 24px">Tracking number: <strong>{{trackingNumber}}</strong></p><p style="margin:32px 0"><a href="{{trackingUrl}}" style="background:#1a1a1a;color:#fff;padding:12px 24px;text-decoration:none;border-radius:2px;display:inline-block;font-size:14px">Track shipment</a></p><hr style="border:none;border-top:1px solid #eee;margin:32px 0"><p style="font-size:12px;color:#999;margin:0">&copy; {{year}} Meridian. All rights reserved.</p></body></html>`,
    },
    text: {
      'en-US': `Order {{orderNumber}} has shipped\n\nCarrier: {{carrier}}\nTracking: {{trackingNumber}}\n\n{{trackingUrl}}\n\n&copy; {{year}} Meridian.`,
    },
  },
  'welcome': {
    subjects: {
      'en-US': 'Welcome to Meridian',
    },
    html: {
      'en-US': `<!doctype html><html><body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;max-width:560px;margin:0 auto;padding:32px 24px"><h1 style="font-size:24px;font-weight:500;letter-spacing:-0.01em;margin:0 0 24px">Welcome{{#if firstName}}, {{firstName}}{{/if}}.</h1><p style="font-size:15px;line-height:1.6;margin:0 0 24px">Considered objects. Enduring design. We're glad you're here.</p><hr style="border:none;border-top:1px solid #eee;margin:32px 0"><p style="font-size:12px;color:#999;margin:0">&copy; {{year}} Meridian. All rights reserved.</p></body></html>`,
    },
    text: {
      'en-US': `Welcome to Meridian\n\nConsidered objects. Enduring design. We're glad you're here.\n\n&copy; {{year}} Meridian.`,
    },
  },
} as const
