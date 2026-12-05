jest.mock('jose', () => ({
  createRemoteJWKSet: jest.fn(),
  errors: { JOSEError: class JOSEError extends Error {} },
  jwtVerify: jest.fn(),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { NeonAuthService } from './neon-auth.service';
import { OtpEmailService } from './otp-email.service';

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: { loginWithNeonAuthCredentials: jest.fn() },
        },
        { provide: NeonAuthService, useValue: {} },
        { provide: OtpEmailService, useValue: {} },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
