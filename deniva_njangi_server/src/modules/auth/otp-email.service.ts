import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class OtpEmailService {
  private readonly logger = new Logger(OtpEmailService.name);

  async send(
    email: string,
    code: string,
    accountType: string,
    isDemoAccount = false,
  ): Promise<void> {
    const host = process.env.SMTP_HOST;
    const from = process.env.SMTP_FROM;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const password = process.env.SMTP_PASSWORD;
    const demoMode = process.env.DEMO_MODE === 'true';

    if (!host || !from) {
      if (process.env.NODE_ENV !== 'production' || (demoMode && isDemoAccount)) {
        this.logger.warn(
          `SMTP not configured. OTP generated for ${accountType} (${email}).`,
        );
        return;
      }

      throw new ServiceUnavailableException(
        'Email OTP delivery is not configured',
      );
    }

    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535 ||
      Boolean(user) !== Boolean(password)
    ) {
      throw new ServiceUnavailableException('SMTP configuration is invalid');
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: process.env.SMTP_SECURE === 'true' || port === 465,
      ...(user && password ? { auth: { user, pass: password } } : {}),
    });

    await transporter.sendMail({
      from,
      to: email,
      subject: `AFLOFI ${accountType} login verification`,
      text: `Your AFLOFI verification code is ${code}. It expires in 10 minutes.`,
      html: `<p>Your AFLOFI verification code is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p>`,
    });
  }
}
