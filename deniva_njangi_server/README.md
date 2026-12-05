<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## Project setup

```bash
$ npm install
```

## Neon Auth configuration

The API handles Neon Auth credentials and account-management requests
server-side, validates Neon access tokens against the active branch's JWKS, and
resolves each verified Neon identity to an application user and permitted role.
It then issues the API's application JWT, which the client sends as a bearer
token. Its lifetime is controlled by `JWT_EXPIRES_IN` (defaults to `7d`).
Configure:

```env
NEON_AUTH_BASE_URL=<Neon Auth URL for the active branch>
NEON_AUTH_JWKS_URL=<NEON_AUTH_BASE_URL>/.well-known/jwks.json
FRONTEND_URL=<trusted frontend origin used in Neon Auth requests>
JWT_SECRET=<private secret used to sign application access tokens>
JWT_EXPIRES_IN=7d
```

Keep `JWT_SECRET` private and set it in every environment. The API has no
insecure default. Set `JWT_EXPIRES_IN` to the desired application token
lifetime; the API defaults to `7d`. Apply migrations through
`0008_onboarding_schema_compatibility.sql`. Migration `0007` creates the
platform dashboard tables. Migration `0008` aligns member roles and fields,
session fields, and notification defaults needed by organization onboarding.

The Next.js app does not need Neon Auth environment variables. The API handles
Neon Auth signup, email verification, credential sign-in, and password reset.
When an organisation is created, its join passcode is not a user login
credential. The founder is sent to Neon Auth signup with the founder email
pre-filled; after setting a password and verifying that email, they can sign in
to the organisation.

Neon Auth issues and validates password reset codes. The API delivers Neon Auth
OTP emails through Nodemailer, so configure `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` in the server environment (set
`SMTP_SECURE=true` when required by the provider). In the active Neon branch's
Settings > Better Auth > Webhooks, enable the webhook at
`https://<public-api-host>/api/v1/auth/neon/webhook` and subscribe to **Send
OTP** (`send.otp`). This replaces Neon Auth's default OTP email delivery for
sign-in, email verification, and password reset. The endpoint verifies Neon’s
signed webhook before sending. The API must be publicly reachable over HTTPS;
configure the deployed frontend origin as a trusted domain as well. Users
request a code at `/set-password`, then enter it with their new password there.

## CORS configuration

Set `CORS_ORIGINS` in the server environment to a comma-separated list of
allowed frontend origins, without trailing slashes. For example:

```env
CORS_ORIGINS=https://your-frontend.example.com
```

For local development, when `CORS_ORIGINS` is unset or empty, the API allows
`http://localhost:3000` and `http://127.0.0.1:3000`.

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
