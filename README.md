# Zafranly

Zafranly is a Next.js storefront and admin application for products and crafts from Jammu & Kashmir.

## Local development

1. Install Node.js 20 or newer and npm.
2. Keep the existing `.env` and SQLite database for local development. For a new setup, copy `.env.example` to `.env` and set a unique admin password and a random `NEXTAUTH_SECRET` of at least 32 characters.
3. Keep `.env` private. Never commit it or put server secrets in browser-visible `NEXT_PUBLIC_*` variables.
4. Install dependencies with `npm install`.
5. Start the development server with `npm run dev`, then visit `http://localhost:3000`.

The local website uses SQLite at `prisma/dev.db`. Keep this database and files in `public/uploads/` local; they can contain account, order, and payment details and are intentionally excluded from GitHub. `npm run dev` generates the SQLite client automatically. Customers can pay by cash on delivery or by UPI QR; UPI orders remain pending until an admin checks and confirms payment. No payment gateway is enabled.

For Cloudflare Worker preview, copy `.dev.vars.example` to `.dev.vars` and configure the local PostgreSQL connection in the Hyperdrive binding.

## Cloudflare deployment

The app is configured for Cloudflare Workers with OpenNext, PostgreSQL through Hyperdrive, and image uploads in R2. Before deploying:

1. Provision a PostgreSQL database, connect it to a Cloudflare Hyperdrive configuration, create an R2 bucket, and replace the placeholder Hyperdrive ID and bucket name in `wrangler.jsonc`.
2. Set `DATABASE_URL` to the database's direct PostgreSQL connection string for Prisma migrations and admin bootstrap. Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` (at least 16 characters), `NEXTAUTH_SECRET` (at least 32 random characters), and the canonical `NEXTAUTH_URL` as deployment secrets.
3. Apply migrations with `npm run db:migrate`, then bootstrap the production admin with `npm run db:bootstrap-admin`. Do not run the sample-data seed in production.
4. Replace sample catalogue, story, and artisan content with accurate approved information and images. Confirm prices, stock, shipping, returns, contact details, privacy, terms, and applicable tax/legal requirements.
5. Connect the domain and HTTPS in Cloudflare, then test storefront, customer account, admin, cash-on-delivery checkout, order tracking, accessibility, and responsive layouts on the deployed domain. Configure database backups, monitoring, and support processes.

Run `npm run lint`, `npm test`, `npm run build`, and `npm run preview` before deployment. A successful build alone does not verify production credentials, persistent storage, cash-on-delivery operations, or business/legal readiness. Cloudflare account resources, live secrets, the domain, and delivery/payment collection processes still require account-owner setup and verification.
