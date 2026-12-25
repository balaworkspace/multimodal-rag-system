This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Setup

1. Create a [Supabase](https://supabase.com) project, then paste [supabase/schema.sql](supabase/schema.sql) into its SQL Editor and run it.
2. Copy `.env.example` to `.env.local` and fill in all four values. `APP_PASSWORD` is the password people type to open the site.
3. Run `npm install`.

When you deploy, set the same four variables on your hosting provider first, and redeploy whenever you change one.

## Public demo

The login page shows a **Try the demo** button while at least one uploaded file has a name starting with `public-demo-`. Demo visitors need no password. They can only list and ask about those files, and can't upload or delete anything. To switch the demo on, sign in and upload [samples/public-demo-about-balamurugan.md](samples/public-demo-about-balamurugan.md). To switch it off, delete every `public-demo-` file.

Demo questions use your Gemini quota. They are limited to 15 an hour per visitor and 60 an hour in total, counted separately by each server instance.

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
