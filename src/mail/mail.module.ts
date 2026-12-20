import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from './mail.service.js';

@Module({
  imports: [
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        transport: {
          host: config.getOrThrow<string>('EMAIL_HOST'),
          port: Number(config.getOrThrow<string>('EMAIL_PORT')),
          auth: {
            user: config.getOrThrow<string>('EMAIL_USER'),
            pass: config.getOrThrow<string>('EMAIL_PASS'),
          },
        },
        defaults: {
          from: {
            name: 'APV - Administrador de pacientes de veterinaria',
            address: config.get<string>('EMAIL_FROM', 'no-reply@apv.life'),
          },
        },
      }),
    }),
  ],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
