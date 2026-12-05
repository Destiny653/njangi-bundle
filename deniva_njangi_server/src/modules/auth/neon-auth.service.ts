import {
  BadGatewayException,
  HttpException,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createPublicKey, verify as verifySignature } from 'crypto';
import {
  createRemoteJWKSet,
  errors,
  JWTPayload,
  jwtVerify,
} from 'jose';

@Injectable()
export class NeonAuthService {
  private readonly logger = new Logger(NeonAuthService.name);
  private readonly authBaseUrl: URL;
  private readonly issuer: string;
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(private readonly config: ConfigService) {
    const authBaseUrl = config.getOrThrow<string>('NEON_AUTH_BASE_URL');
    this.authBaseUrl = new URL(
      authBaseUrl.endsWith('/') ? authBaseUrl : `${authBaseUrl}/`,
    );
    this.issuer = this.authBaseUrl.origin;
    this.jwks = createRemoteJWKSet(
      new URL(config.getOrThrow<string>('NEON_AUTH_JWKS_URL')),
    );
  }

  async signIn(
    email: string,
    password: string,
  ): Promise<JWTPayload & { sub: string }> {
    const signInResponse = await this.fetchNeonAuth(
      new URL('sign-in/email', this.authBaseUrl),
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: this.configuredFrontendUrl().origin,
        },
        body: JSON.stringify({ email, password }),
      },
    );

    if (!signInResponse.ok) {
      const details = await this.readErrorDetails(signInResponse);
      this.logger.warn(
        `Neon Auth sign-in rejected with status ${signInResponse.status}${details.code ? ` and code ${details.code}` : ''}`,
      );
      throw new UnauthorizedException('Invalid email or password.');
    }

    const cookies = signInResponse.headers
      .getSetCookie()
      .map((cookie) => cookie.split(';', 1)[0])
      .filter(Boolean)
      .join('; ');
    if (!cookies) {
      throw new ServiceUnavailableException(
        'Neon Auth did not return a sign-in session.',
      );
    }

    try {
      const tokenResponse = await this.fetchNeonAuth(
        new URL('token', this.authBaseUrl),
        { headers: { cookie: cookies } },
      );
      if (!tokenResponse.ok) {
        throw new UnauthorizedException('Unable to verify Neon Auth sign-in.');
      }

      const tokenBody: unknown = await tokenResponse.json();
      const token =
        typeof tokenBody === 'object' &&
        tokenBody !== null &&
        'token' in tokenBody &&
        typeof tokenBody.token === 'string'
          ? tokenBody.token
          : undefined;
      if (!token) {
        throw new ServiceUnavailableException(
          'Neon Auth did not return an access token.',
        );
      }

      return await this.verifyToken(token);
    } finally {
      const signOutResponse = await this.fetchNeonAuth(
        new URL('sign-out', this.authBaseUrl),
        {
          method: 'POST',
          headers: {
            cookie: cookies,
            origin: this.configuredFrontendUrl().origin,
          },
        },
      );
      if (!signOutResponse.ok) {
        throw new ServiceUnavailableException(
          'Unable to close the temporary Neon Auth session.',
        );
      }
    }
  }

  async signUp(name: string, email: string, password: string): Promise<void> {
    await this.post('sign-up/email', { name, email, password });
  }

  async sendVerificationOtp(email: string): Promise<void> {
    await this.post('email-otp/send-verification-otp', {
      email,
      type: 'email-verification',
    });
  }

  async verifyEmailOtp(email: string, otp: string): Promise<void> {
    await this.post('email-otp/verify-email', { email, otp });
  }

  async requestPasswordReset(email: string): Promise<void> {
    await this.post('email-otp/request-password-reset', { email });
  }

  async resetPassword(
    email: string,
    otp: string,
    newPassword: string,
  ): Promise<void> {
    await this.post(
      'email-otp/reset-password',
      { email, otp, password: newPassword },
      { origin: this.configuredFrontendUrl().origin },
    );
  }

  async verifyWebhookSignature(
    rawBody: Buffer,
    signatureHeader: string | undefined,
    keyId: string | undefined,
    timestamp: string | undefined,
  ): Promise<void> {
    if (!signatureHeader || !keyId || !timestamp || !/^\d+$/.test(timestamp)) {
      throw new UnauthorizedException('Invalid Neon Auth webhook signature.');
    }

    const timestampMs = Number(timestamp);
    if (
      !Number.isSafeInteger(timestampMs) ||
      Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000
    ) {
      throw new UnauthorizedException('Expired Neon Auth webhook signature.');
    }

    const [protectedHeader, detachedPayload, encodedSignature] =
      signatureHeader.split('.');
    if (!protectedHeader || detachedPayload !== '' || !encodedSignature) {
      throw new UnauthorizedException('Invalid Neon Auth webhook signature.');
    }

    let header: { alg?: string; kid?: string };
    try {
      header = JSON.parse(
        Buffer.from(protectedHeader, 'base64url').toString('utf8'),
      ) as { alg?: string; kid?: string };
    } catch {
      throw new UnauthorizedException('Invalid Neon Auth webhook signature.');
    }
    if (header.alg !== 'EdDSA' || header.kid !== keyId) {
      throw new UnauthorizedException('Invalid Neon Auth webhook signature.');
    }

    const jwksResponse = await this.fetchNeonAuth(
      new URL(this.config.getOrThrow<string>('NEON_AUTH_JWKS_URL')),
      {},
    );
    if (!jwksResponse.ok) {
      throw new ServiceUnavailableException(
        'Unable to verify Neon Auth webhook signature.',
      );
    }

    const jwks = (await jwksResponse.json()) as {
      keys?: Array<JsonWebKey & { kid?: string; alg?: string }>;
    };
    const jwk = jwks.keys?.find((key) => key.kid === keyId);
    if (!jwk || jwk.kty !== 'OKP' || jwk.crv !== 'Ed25519') {
      throw new UnauthorizedException('Invalid Neon Auth webhook signature.');
    }

    const payload = `${timestamp}.${rawBody.toString('base64url')}`;
    const signingInput = `${protectedHeader}.${Buffer.from(payload).toString('base64url')}`;
    const valid = verifySignature(
      null,
      Buffer.from(signingInput),
      createPublicKey({
        key: jwk as unknown as import('crypto').JsonWebKey,
        format: 'jwk',
      }),
      Buffer.from(encodedSignature, 'base64url'),
    );
    if (!valid) {
      throw new UnauthorizedException('Invalid Neon Auth webhook signature.');
    }
  }

  async verifyToken(token: string): Promise<JWTPayload & { sub: string }> {
    try {
      const { payload } = await jwtVerify(token, this.jwks, {
        issuer: this.issuer,
        algorithms: ['EdDSA'],
      });
      if (typeof payload.sub !== 'string') {
        throw new UnauthorizedException('Neon Auth token has no subject');
      }
      return payload as JWTPayload & { sub: string };
    } catch (error) {
      if (error instanceof errors.JOSEError) {
        throw new UnauthorizedException('Invalid or expired Neon Auth token');
      }
      throw error;
    }
  }

  isTokenIssuer(issuer: unknown): boolean {
    return issuer === this.issuer;
  }

  private async fetchNeonAuth(url: URL, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new ServiceUnavailableException('Unable to connect to Neon Auth.');
    }
  }

  private async post(
    endpoint: string,
    body: Record<string, string>,
    headers: Record<string, string> = {},
  ): Promise<void> {
    const response = await this.fetchNeonAuth(
      new URL(endpoint, this.authBaseUrl),
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: this.configuredFrontendUrl().origin,
          ...headers,
        },
        body: JSON.stringify(body),
      },
    );
    if (response.ok) return;

    const message = await this.readErrorMessage(response);
    if (response.status >= 400 && response.status < 500) {
      throw new HttpException(message, response.status);
    }
    throw new BadGatewayException(message);
  }

  private async readErrorDetails(
    response: Response,
  ): Promise<{ code?: string; message?: string }> {
    const responseText = await response.text();
    if (!responseText) return {};

    try {
      const body: unknown = JSON.parse(responseText);
      if (typeof body === 'object' && body !== null) {
        return {
          code:
            'code' in body && typeof body.code === 'string'
              ? body.code
              : undefined,
          message:
            'message' in body && typeof body.message === 'string'
              ? body.message
              : undefined,
        };
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    return {};
  }

  private async readErrorMessage(response: Response): Promise<string> {
    const details = await this.readErrorDetails(response);
    return details.message || 'Neon Auth could not complete the request.';
  }

  private configuredFrontendUrl(): URL {
    const frontendUrl = this.config.get<string>('FRONTEND_URL');
    if (!frontendUrl) {
      throw new ServiceUnavailableException(
        'FRONTEND_URL is required for password reset links.',
      );
    }
    return new URL(frontendUrl);
  }
}
