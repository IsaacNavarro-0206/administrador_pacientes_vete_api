import { MailerService } from '@nestjs-modules/mailer';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface EmailData {
  nombre: string;
  email: string;
  token: string;
}

interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const escapeHtml = (text: string): string =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly frontendUrl: string;

  constructor(
    private readonly mailerService: MailerService,
    config: ConfigService,
  ) {
    this.frontendUrl = config.getOrThrow<string>('FRONTEND_URL');
  }

  sendConfirmation({ nombre, email, token }: EmailData): Promise<void> {
    return this.send({
      to: email,
      subject: 'Comprueba tu cuenta en APV',
      text: 'Comprobar tu cuenta',
      html: `<p>Hola ${escapeHtml(nombre)}, comprueba tu cuenta en APV.</p>
        <p>Tu cuenta ya está lista, solo debes comprobarla en el siguiente enlace:
        <a href="${this.frontendUrl}/confirmar/${token}">Comprobar cuenta</a></p>
        <p>Si tú no creaste esta cuenta, puedes ignorar este correo.</p>`,
    });
  }

  sendPasswordReset({ nombre, email, token }: EmailData): Promise<void> {
    return this.send({
      to: email,
      subject: 'Restablecer tu contraseña',
      text: 'Restablece tu contraseña',
      html: `<p>Hola ${escapeHtml(nombre)}, has solicitado restablecer tu contraseña.</p>
        <p>Sigue el siguiente enlace para poder restablecer la contraseña:
        <a href="${this.frontendUrl}/olvide-password/${token}">Restablecer contraseña</a></p>
        <p>Si tú no pediste restablecer tu contraseña, puedes ignorar este correo.</p>`,
    });
  }

  // A failed send is logged, but must not break the request or the process
  private async send(message: EmailMessage): Promise<void> {
    try {
      await this.mailerService.sendMail(message);
    } catch (error) {
      this.logger.error(
        `Could not send "${message.subject}"`,
        error instanceof Error ? error.stack : error,
      );
    }
  }
}
