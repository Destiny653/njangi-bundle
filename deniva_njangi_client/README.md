This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Set `NEXT_PUBLIC_SITE_URL` to the deployed AFLOFI URL (including `https://`) to
enable canonical metadata, sitemap URLs, and the sitemap reference in `robots.txt`.
Leave it unset until the official domain is available.

## Neon Auth

The browser sends sign-in, signup, email-verification, and password-reset
requests to the NestJS API. Neon Auth credentials and verification are managed
server-side by the API, so the Next.js app does not need Neon Auth environment
variables.

New users can create and verify their Neon Auth account at `/signup`. The app
links a verified Neon Auth identity to `public.users` by email on first sign-in.
Organization and member users must already have an application profile and an
active membership. Platform access is separately controlled by `platform_role`.
The API returns Neon Auth's access JWT directly and accepts it as the bearer
token; it expires after 15 minutes, after which the user must sign in again.

To grant platform administration to a newly registered account:

1. Sign up at `/signup` and verify the email code.
2. Sign in once at `/platform/login`. This creates the application profile with
   no platform privileges; the expected "no platform administration role"
   response means the identity linked successfully.
3. In the Neon SQL Editor, assign the role to the verified account:

   ```sql
   UPDATE public.users
   SET platform_role = 'admin', updated_at = NOW()
   WHERE LOWER(email) = LOWER('admin@example.com')
   RETURNING id, email, platform_role;
   ```

4. Sign in again at `/platform/login`.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
