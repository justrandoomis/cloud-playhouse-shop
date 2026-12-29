# Cute Smile

## Project info

**URL**: https://cutesmile.you

## Local development

Use Node.js 22.13 or newer in the 22.x line and npm. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` for your development project. Keep service role credentials in the server environment.

```sh
npm ci
npm run dev
```

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

The checkout transaction test uses an isolated PGlite database. For integration tests, point the application at a staging project with representative products, variants, delivery prices and coupons.

## Checkout rollout

1. Apply `supabase/migrations/20261229000100_commit_checkout.sql` after the existing migrations.
2. Deploy `supabase/functions/create-order` with `supabase/functions/_shared/checkout.ts`.
3. Verify pricing and stock with concurrent orders in staging. Check that a stale quote prompts the customer to review the new total and that a failed order leaves stock and coupon counts unchanged.
4. Publish the production build in `dist/` with SPA fallback to `index.html`. Serve the generated service worker and `notification-worker.js` from the site root.

## How can you contact us?

telegram: @oocov
instagram: @3_8ak
website: levonisiq.com
