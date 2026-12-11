# NVS World — Pet Shop

React storefront and admin for a pet shop that takes orders through WhatsApp.
Runs on **Cloudflare Workers**, with product details in **Cloudflare D1** (database)
and product photos in **Cloudflare R2** (image storage).

- Customers browse by pet (Dogs, Cats, Birds, Fish, Small pets) and by category
  (Food, Treats, Toys, Accessories, …), filter by price and stock, pick an option
  (size, flavour or colour) and order on WhatsApp.
- Staff sign in at `/admin` to add products, upload photos and manage categories.

## How the data is stored

| What | Where | Binding |
| --- | --- | --- |
| Products, categories, sign-in sessions | D1 database `nvs-world-db` | `DB` |
| Product photos (JPG, PNG, WebP) | R2 bucket `nvs-world-photos` | `PHOTOS` |
| The website itself (`dist/`) | Workers static assets | `ASSETS` |

Photos are compressed in the browser (max 1600 px, WebP) before upload, saved to R2
under `products/<uuid>.<ext>`, and the D1 product row keeps their paths. Public
photos are served from `/api/photos/...` only while a published product uses them.

## 1. Make it yours

- `src/data/shop.js`: shop name, tagline, city, WhatsApp number, address, social links, brands.
- `src/data/pets.js`: the pets shown under "Shop by pet". If you add one, also add it to
  `PET_TYPES` in `worker/index.js` and the `CHECK` in `worker/schema.sql`.
- `worker/seed.sql`: starter categories.
- `index.html`: page title and description. `public/favicon.svg`: tab icon (a paw).
- `src/styles.css`: colours at the top (warm orange by default).

## 2. Run the storefront only

Use Node.js 24.

```sh
npm ci
npm run dev                               # needs the catalog service for products
VITE_CATALOG_MODE=sample npm run dev      # shows the built-in sample pet products
```

On Windows PowerShell: `$env:VITE_CATALOG_MODE="sample"; npm run dev`.

## 3. Run with D1 and R2 on your computer

Create `.dev.vars` (ignored by Git):

```
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=choose-a-strong-password
```

then run `npm run start:local`. Wrangler simulates D1 and R2 locally, creates the
tables and starter categories, and serves the shop at http://localhost:8787.
The admin page is at `/admin`.

## 4. Deploy to Cloudflare

```sh
npx wrangler login
npx wrangler d1 create nvs-world-db           # copy the database_id into wrangler.jsonc
npx wrangler r2 bucket create nvs-world-photos
npm run deploy                                # builds and deploys the Worker
npm run db:remote                             # creates tables + starter categories in D1
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
```

The shop is then live at `https://nvs-world.<your-subdomain>.workers.dev`.
To use your own domain, uncomment `routes` in `wrangler.jsonc` and set `workers_dev` to `false`.

Later updates: `npm run deploy`. Running `npm run db:remote` again is safe.

### Deploying from GitHub instead

In the Cloudflare dashboard → Workers & Pages → Create → Import a repository, pick this repo,
set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.
The D1 and R2 bindings come from `wrangler.jsonc`; add `ADMIN_EMAIL` and `ADMIN_PASSWORD`
as secrets under the Worker's Settings → Variables and Secrets.

## API

| Method and path | Response or request |
| --- | --- |
| GET `/api/catalog` | `{ categories, products }` with published products only. |
| GET `/api/photos/:path` | Image bytes from R2 for a published product. The path is URL-encoded. |
| GET `/api/admin/session` | `{ email }` for a signed-in staff session, otherwise 401. |
| POST `/api/admin/login` | Signs in with `{ email, password }`; returns 204 with a session cookie. |
| POST `/api/admin/logout` | Ends the session; returns 204. |
| GET/POST `/api/admin/categories` | List categories or create one from `{ name, slug, sort_order }`. |
| PATCH/DELETE `/api/admin/categories/:id` | Rename, reorder or remove a category. Its products become uncategorized. |
| GET/POST `/api/admin/products` | List all products or create one from the fields below. |
| GET/PUT/PATCH/DELETE `/api/admin/products/:id` | Read, replace, toggle `published` or `sold_out`, or remove a product. |
| POST `/api/admin/photos` | Raw JPEG, PNG or WebP body up to 5 MiB, stored in R2. Returns `{ path }`. |
| GET/DELETE `/api/admin/photos/:path` | Preview an uploaded image or remove an unused one from R2. |

Product records: `id`, `slug`, `name`, `code`, numeric `price`, optional `original_price`,
nullable `category_id`, `pet_type` (`dog`, `cat`, `bird`, `fish`, `small-pet` or `null` for all pets),
`brand`, `pack_size`, `age_group`, `description`, `variants` as `[{ name, hex }]` (hex optional),
`images` as `[{ path, alt }]`, booleans `sold_out`, `featured`, `published`, and numeric `sort_order`.
Errors return `{ error, code? }` with an HTTP status.
