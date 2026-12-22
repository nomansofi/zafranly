# Zafranly

Zafranly is a Next.js storefront and admin application for products and crafts from Jammu & Kashmir.

## Local development

1. Install Node.js 20 or newer and npm.
2. Keep the existing `.env` and SQLite database for local development. For a new setup, copy `.env.example` to `.env` and set a unique admin password and a random `NEXTAUTH_SECRET` of at least 32 characters.
3. Keep `.env` private. Never commit it or put server secrets in browser-visible `NEXT_PUBLIC_*` variables.
4. Install dependencies with `npm install`.
5. For a new local database, run `npm run db:push:local` once. To add optional sample content, set `ALLOW_DEMO_SEED=true` in `.env` and run `npm run db:seed`.
6. Start the development server with `npm run dev`, then visit `http://localhost:3000`.

The local website uses SQLite at `prisma/dev.db`. Keep this database and files in `public/uploads/` local; they can contain account, order, and payment details and are intentionally excluded from GitHub. `npm run dev` generates the SQLite client automatically. Customers can pay by cash on delivery or by UPI QR; UPI orders remain pending until an admin checks and confirms payment. No payment gateway is enabled.

For Cloudflare Worker preview, copy `.dev.vars.example` to `.dev.vars` and set the required authentication values. `npm run preview` applies the D1 migrations to Wrangler's local D1 database before starting the preview.

## Cloudflare deployment

The app is configured for Cloudflare Workers with OpenNext, Cloudflare D1 for application data, and R2 for product images and private payment proofs. The D1 adapter does not provide Prisma transactions, so checkout and other multi-write admin operations use D1's atomic batch API instead.

1. Create the D1 database with `npx wrangler d1 create zafranly-db`, then copy its database ID into the `DB` binding in `wrangler.jsonc`. Keep the configured R2 bucket name aligned with the bucket in your Cloudflare account. The Worker name is `zafranly`.
2. In Cloudflare Workers Builds, use `npx opennextjs-cloudflare build` as the build command and `npm run deploy:ci` as the deploy command. Remove the old PostgreSQL `DATABASE_URL` build variable; Prisma's build-time CLI now uses a local SQLite URL and the deployed app uses the `DB` binding.
3. Configure `NEXTAUTH_SECRET` (at least 32 random characters) and the canonical `NEXTAUTH_URL` as Cloudflare Worker secrets/variables. After the first deployment has applied the D1 schema, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 16 characters) in your private local `.env`, then run `npm run db:bootstrap-admin` to create the production admin through Wrangler. Do not commit these values or run the sample-data seed against production.
4. The new D1 database starts empty; local accounts, orders, and catalogue data are not copied automatically. Sign in as the bootstrapped admin and add the approved catalogue, stories, and artisan content. Confirm prices, stock, shipping, returns, contact details, privacy, terms, and applicable tax/legal requirements.
5. Connect the domain and HTTPS in Cloudflare, then test storefront, customer account, admin, cash-on-delivery checkout, order tracking, accessibility, and responsive layouts on the deployed domain. Configure database backups, monitoring, and support processes.

Run `npm run lint`, `npm test`, `npm run build`, and `npm run preview` before deployment. A successful build alone does not verify production credentials, persistent storage, cash-on-delivery operations, or business/legal readiness. Cloudflare D1/R2 resources, live secrets, the domain, and delivery/payment collection processes still require account-owner setup and verification.
