import { MailerService } from '@nestjs-modules/mailer';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { MailService } from './mail.service.js';

describe('MailService', () => {
  const sendMail = vi.fn();
  const data = { nombre: '<b>Ana</b>', email: 'ana@test.com', token: 'abc' };
  let service: MailService;

  beforeEach(async () => {
    sendMail.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        MailService,
        { provide: MailerService, useValue: { sendMail } },
        {
          provide: ConfigService,
          useValue: { getOrThrow: () => 'http://front.test' },
        },
      ],
    }).compile();

    service = module.get(MailService);
  });

  it('sends the confirmation link and escapes the name', async () => {
    await service.sendConfirmation(data);

    const { to, html } = sendMail.mock.calls[0][0];
    expect(to).toBe(data.email);
    expect(html).toContain('http://front.test/confirmar/abc');
    expect(html).toContain('&lt;b&gt;Ana&lt;/b&gt;');
  });

  it('sends the password reset link', async () => {
    await service.sendPasswordReset(data);

    expect(sendMail.mock.calls[0][0].html).toContain(
      'http://front.test/olvide-password/abc',
    );
  });

  it('does not propagate send failures', async () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
    sendMail.mockRejectedValue(new Error('smtp down'));

    await expect(service.sendConfirmation(data)).resolves.toBeUndefined();
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });
});
