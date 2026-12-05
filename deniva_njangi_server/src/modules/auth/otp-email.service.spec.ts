jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

import * as nodemailer from 'nodemailer';
import { OtpEmailService } from './otp-email.service';

describe('OtpEmailService', () => {
  const smtpKeys = [
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASSWORD',
    'SMTP_FROM',
    'SMTP_SECURE',
  ] as const;
  const originalSmtpValues = Object.fromEntries(
    smtpKeys.map((key) => [key, process.env[key]]),
  );
  const sendMail = jest.fn();
  let service: OtpEmailService;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.SMTP_HOST = 'smtp.example.test';
    process.env.SMTP_PORT = '587';
    process.env.SMTP_USER = 'smtp-user';
    process.env.SMTP_PASSWORD = 'smtp-password';
    process.env.SMTP_FROM = 'AFLOFI <no-reply@example.test>';
    delete process.env.SMTP_SECURE;
    (nodemailer.createTransport as jest.Mock).mockReturnValue({ sendMail });
    service = new OtpEmailService();
  });

  afterEach(() => {
    for (const key of smtpKeys) {
      const originalValue = originalSmtpValues[key];
      if (originalValue === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = originalValue;
      }
    }
  });

  it('sends Neon password reset codes to the requested email address', async () => {
    await service.sendNeonOtp(
      'person@example.test',
      '123456',
      'forget-password',
    );

    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: 'smtp.example.test',
        port: 587,
        secure: false,
        auth: { user: 'smtp-user', pass: 'smtp-password' },
      }),
    );
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'person@example.test',
        subject: 'AFLOFI password reset code',
        text: expect.stringContaining('123456'),
      }),
    );
  });

  it('does not silently drop Neon OTPs when SMTP is not configured', async () => {
    delete process.env.SMTP_HOST;

    await expect(
      service.sendNeonOtp('person@example.test', '123456', 'forget-password'),
    ).rejects.toThrow('SMTP configuration is required for Neon Auth email delivery');
    expect(nodemailer.createTransport).not.toHaveBeenCalled();
  });
});