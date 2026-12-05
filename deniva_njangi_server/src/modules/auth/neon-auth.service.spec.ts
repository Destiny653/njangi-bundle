jest.mock('jose', () => ({
  createRemoteJWKSet: jest.fn().mockReturnValue({}),
  errors: { JOSEError: class JOSEError extends Error {} },
  jwtVerify: jest.fn(),
}));

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateKeyPairSync, sign as signBytes } from 'crypto';
import { errors, jwtVerify } from 'jose';
import { NeonAuthService } from './neon-auth.service';

describe('NeonAuthService', () => {
  const config = {
    getOrThrow: jest.fn((key: string) =>
      key === 'NEON_AUTH_BASE_URL'
        ? 'https://auth.example.test/neondb/auth'
        : 'https://auth.example.test/neondb/auth/.well-known/jwks.json',
    ),
    get: jest.fn(() => 'https://app.example.test'),
  };
  let service: NeonAuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new NeonAuthService(config as unknown as ConfigService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('signs in with Neon Auth, retrieves its JWT, and verifies the issuer', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        new Response('{}', {
          status: 200,
          headers: {
            'set-cookie': 'better-auth.session_token=session; Path=/; HttpOnly',
          },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'neon-jwt' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      );
    (jwtVerify as jest.Mock).mockResolvedValue({
      payload: { sub: 'neon-user-id' },
    });

    await expect(
      service.signIn('person@example.com', 'password'),
    ).resolves.toEqual({ sub: 'neon-user-id' });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      new URL('sign-in/email', 'https://auth.example.test/neondb/auth/'),
      expect.objectContaining({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://app.example.test',
        },
        body: JSON.stringify({
          email: 'person@example.com',
          password: 'password',
        }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      new URL('token', 'https://auth.example.test/neondb/auth/'),
      expect.objectContaining({
        headers: { cookie: 'better-auth.session_token=session' },
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      new URL('sign-out', 'https://auth.example.test/neondb/auth/'),
      expect.objectContaining({
        method: 'POST',
        headers: {
          cookie: 'better-auth.session_token=session',
          origin: 'https://app.example.test',
        },
      }),
    );
    expect(jwtVerify).toHaveBeenCalledWith(
      'neon-jwt',
      expect.anything(),
      expect.objectContaining({ issuer: 'https://auth.example.test' }),
    );
  });

  it('logs only the status and code when Neon Auth rejects sign-in', async () => {
    const loggerSpy = jest
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => undefined);
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Invalid email or password',
          code: 'INVALID_EMAIL_OR_PASSWORD',
        }),
        { status: 401 },
      ),
    );

    await expect(
      service.signIn('person@example.com', 'password'),
    ).rejects.toThrow('Invalid email or password.');

    expect(loggerSpy).toHaveBeenCalledWith(
      'Neon Auth sign-in rejected with status 401 and code INVALID_EMAIL_OR_PASSWORD',
    );
  });

  it('closes the temporary Neon Auth session if token verification fails', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValueOnce(
        new Response('{}', {
          status: 200,
          headers: {
            'set-cookie': 'better-auth.session_token=session; Path=/; HttpOnly',
          },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: 'neon-jwt' }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      );
    (jwtVerify as jest.Mock).mockRejectedValue(
      new errors.JOSEError('bad token'),
    );

    await expect(
      service.signIn('person@example.com', 'password'),
    ).rejects.toThrow('Invalid or expired Neon Auth token');
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      new URL('sign-out', 'https://auth.example.test/neondb/auth/'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('uses the Neon Auth REST endpoints for account management', async () => {
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ success: true }), { status: 200 }),
      );

    await service.signUp('Person', 'person@example.com', 'password');
    await service.sendVerificationOtp('person@example.com');
    await service.verifyEmailOtp('person@example.com', '123456');
    await service.requestPasswordReset('person@example.com');
    await service.resetPassword(
      'person@example.com',
      '123456',
      'new-password',
    );

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      new URL('sign-up/email', 'https://auth.example.test/neondb/auth/'),
      new URL(
        'email-otp/send-verification-otp',
        'https://auth.example.test/neondb/auth/',
      ),
      new URL(
        'email-otp/verify-email',
        'https://auth.example.test/neondb/auth/',
      ),
      new URL(
        'email-otp/request-password-reset',
        'https://auth.example.test/neondb/auth/',
      ),
      new URL(
        'email-otp/reset-password',
        'https://auth.example.test/neondb/auth/',
      ),
    ]);
    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string)).toEqual({
      name: 'Person',
      email: 'person@example.com',
      password: 'password',
    });
    expect(JSON.parse(fetchMock.mock.calls[3][1]?.body as string)).toEqual({
      email: 'person@example.com',
    });
    expect(fetchMock.mock.calls[3][1]?.headers).toEqual({
      'content-type': 'application/json',
      origin: 'https://app.example.test',
    });
    expect(fetchMock.mock.calls[4][1]?.headers).toEqual({
      'content-type': 'application/json',
      origin: 'https://app.example.test',
    });
    expect(JSON.parse(fetchMock.mock.calls[4][1]?.body as string)).toEqual({
      email: 'person@example.com',
      otp: '123456',
      password: 'new-password',
    });
  });

  it('verifies a signed Neon Auth webhook body', async () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const keyId = 'test-key-id';
    const jwk = {
      ...publicKey.export({ format: 'jwk' }),
      kid: keyId,
      alg: 'EdDSA',
    };
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        new Response(JSON.stringify({ keys: [jwk] }), { status: 200 }),
      );

    const rawBody = Buffer.from(
      JSON.stringify({ event_type: 'send.otp', event_id: 'event-1' }),
    );
    const timestamp = Date.now().toString();
    const protectedHeader = Buffer.from(
      JSON.stringify({ alg: 'EdDSA', kid: keyId, typ: 'JWS' }),
    ).toString('base64url');
    const payload = `${timestamp}.${rawBody.toString('base64url')}`;
    const signingInput = `${protectedHeader}.${Buffer.from(payload).toString('base64url')}`;
    const signature = signBytes(
      null,
      Buffer.from(signingInput),
      privateKey,
    ).toString('base64url');

    await expect(
      service.verifyWebhookSignature(
        rawBody,
        `${protectedHeader}..${signature}`,
        keyId,
        timestamp,
      ),
    ).resolves.toBeUndefined();
  });

  it('rejects stale Neon Auth webhook timestamps before fetching keys', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');

    await expect(
      service.verifyWebhookSignature(
        Buffer.from('{}'),
        'header..signature',
        'test-key-id',
        (Date.now() - 6 * 60 * 1000).toString(),
      ),
    ).rejects.toThrow('Expired Neon Auth webhook signature.');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
