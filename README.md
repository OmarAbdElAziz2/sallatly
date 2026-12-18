# Sallatly — سلّتي

Arabic (RTL) grocery delivery storefront for the Saudi market: green header, maroon hero,
category rail, limited-quantity product grid with SAR prices, offers, branches, contact form,
cart and checkout, plus an admin console behind a login.

**Live demo:** https://omarabdelaziz2.github.io/sallatly/
**Demo customer:** `omar@sallatly.sa` / `Sallatly123`
**Admin:** `admin@sallatly.sa` / `Admin1234`

## What runs where

The live demo is a **static GitHub Pages deploy**. There is no server behind that URL:
every product, category, branch, offer and review comes from `data/catalog.js` through the
data layer in `js/api.js`, and orders, messages, sessions and the cart persist in the
visitor's browser (localStorage). The admin page reads the same store, so an order placed on
the live site shows up in the admin view of that same browser.

`server/` carries a real Express + Mongoose implementation of the same API. It is not used by
the deployed site. Point the frontend at it by setting one constant in `js/config.js`:

```js
window.API_BASE = 'https://your-api-host';   // calls https://your-api-host/api/sallatly/...
window.API_SLUG = 'sallatly';
```

When `API_BASE` is empty, or any request fails, the data layer falls back to the seeded
catalog, so the demo link never breaks.

## Structure

```
index.html          storefront
admin.html          admin console (login + orders + messages)
data/catalog.js     single source of truth: site copy, categories, products, branches, offers, reviews, users
js/config.js        API_BASE / API_SLUG — the only constant to change
js/api.js           data layer: remote API when configured, seeded + localStorage otherwise
js/app.js           storefront rendering, cart, checkout, login
js/admin.js         admin rendering and status updates
css/style.css       design system and all components
img/                photography (Pexels, free license)
server/             Express + Mongoose API (not used by the static deploy)
  router.js         the router, mounted by the shared service at /api/sallatly
  app.js            standalone Express app for local development
  index.js          connects to Mongo and listens (standalone only)
  db.js             MONGODB_URI + DB_NAME connection helper
  models/           Category, Product, Branch, Offer, Review, Order, Message, User
  seed.js           seeds Mongo from data/catalog.js
```

## Run the static site

```bash
python3 -m http.server 8080     # then open http://localhost:8080
```

## Run the API

```bash
npm install
cp .env.example .env            # MONGODB_URI, DB_NAME, JWT_SECRET, PORT
npm run seed                    # seeds categories, products, branches, offers, reviews, users
npm start                       # http://localhost:4000
```

`server/router.js` has no top-level side effects: it exports a Router, opens no port, and
connects lazily on the first request, so the shared service can mount it at
`/api/sallatly` without changes.

### Routes (all under the mount path)

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | — | liveness |
| GET | `/site` | — | brand copy, nav, cities, delivery thresholds |
| GET | `/categories` | — | categories + product counts |
| GET | `/products` | — | list; `category`, `q`, `sort`, `limited`, `featured`, `limit` |
| GET | `/products/:slug` | — | one product |
| GET | `/branches` | — | branches |
| GET | `/offers` | — | offers |
| GET | `/reviews` | — | customer reviews |
| POST | `/auth/login` | — | email + password → JWT |
| GET | `/auth/me` | bearer | current user |
| POST | `/orders` | — | creates an order, recomputes prices server-side |
| GET | `/orders/mine` | bearer | the caller's orders |
| POST | `/messages` | — | contact form |
| GET | `/admin/summary` | admin | counts + revenue |
| GET | `/admin/orders` | admin | all orders |
| PATCH | `/admin/orders/:id` | admin | update status |
| GET | `/admin/messages` | admin | all messages |
| PATCH | `/admin/messages/:id` | admin | mark handled |

## Seeded content

8 categories, 35 products (Arabic + English names, SAR price, old price, unit, rating and
rating count, badge, stock), 3 branches (Riyadh Olaya, Riyadh Malqa, Jeddah Corniche),
2 offers, 3 customer reviews, 2 users. Prices, ratings, delivery times and phone numbers are
demo values in Saudi format.

## Notes

- Photography is from Pexels (free to use). The brand name and mark are original.
- The admin login on the static demo is a client-side gate over the same localStorage store;
  it is a demo control, not a security boundary. The Express version enforces JWT + role.
