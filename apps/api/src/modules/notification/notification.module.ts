import { Module, Global } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { NotificationService } from './notification.service'
import { emailProviderProvider } from './providers/email.provider'

@Global()
@Module({
  imports: [ConfigModule],
  providers: [NotificationService, emailProviderProvider],
  exports: [NotificationService],
})
export class NotificationModule {}
