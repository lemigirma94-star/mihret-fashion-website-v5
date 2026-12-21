# Mihret Fashion

Next.js + PostgreSQL storefront.

## Run locally
1. `npm install`
2. `docker compose up -d`   (or use any Postgres; set DATABASE_URL)
3. Copy `.env.example` to `.env.local` and fill it in (payment numbers, ADMIN_KEY, contact info)
4. `npm run db:push` then `npm run seed`
5. `npm run dev` → http://localhost:3000   (admin at /admin, sign in with ADMIN_KEY)

`npm test` runs the pricing tests, `npm run typecheck` checks types.

## How orders work
- Prices, delivery fee and stock are decided on the server, not by the browser.
- Telebirr/CBE/Amole/E-Birr are MANUAL: customer sends money to your number, you mark the order "paid" in /admin.
- Chapa is real online payment but only turns on with `NEXT_PUBLIC_CHAPA_ENABLED=1` and `CHAPA_SECRET_KEY` (untested without your keys).
- A payment method with no number in .env is hidden from customers.
