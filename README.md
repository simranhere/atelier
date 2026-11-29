# The Atelier

**A marketplace for India's neighbourhood tailors: verified, reviewed and bookable in minutes.**

Built by Prabhsimran Singh (B.Tech ECE, Thapar Institute of Engineering & Technology) as a MERN-stack startup prototype for the Innovation & Entrepreneurship showcase.

![Landing page](docs/screenshots/landing.png)

---

## The startup in one page

| | |
|---|---|
| **Problem** | Good tailors are found by word of mouth, prices are negotiated at the counter, and nobody knows when an order will be ready without calling. Skilled tailors depend on walk-ins and festival rushes, and have no digital record of their work. |
| **Solution** | One place to find verified local tailors by city, garment and budget, book them with saved measurements, and track every order from request to delivery. |
| **Customers get** | Search with transparent price lists, reusable measurement profiles, live order tracking (the "tape" tracker), reviews from verified orders only. |
| **Tailors get** | A free studio page, a price list and portfolio, an order desk (quote → stitching → trial → ready → delivered), an earnings dashboard and a verified badge. |
| **Trust layer** | Aadhaar KYC with OCR pre-fill. Only the last 4 digits are stored, and an admin reviews every document. Only delivered orders can be reviewed. A tailor's phone number is shown only after a customer books. |
| **Business model** | Free to list. **8% commission on delivered orders** (configurable with `PLATFORM_FEE_PERCENT`). Later options: featured listings, fabric sourcing and a doorstep pickup partnership. |
| **Admin console** | Platform overview; **block or unblock any user with a reason** (takes effect instantly); KYC verification queue; view and **force-cancel any order**; **remove abusive reviews**; **settings** for commission %, pausing sign-ups, verified-only bookings and a site-wide announcement; adding admins; and an **activity log** of every admin action. |

### Demo walkthrough for the pitch (about 3 minutes)
1. **Landing page.** Problem, how booking works, live traction numbers from the database, and the tailor pitch with pricing.
2. **Find a tailor.** Filter by city, garment, verified only or home fittings, then open *Razia Begum Couture*.
3. **Sign in → Customer** (one-click demo button). Book a *Designer Blouse* with a saved measurement profile.
4. **Sign in → Tailor.** The new request appears on the studio dashboard. Send a quote, then move the order to *Stitching*, *Trial*, *Ready* and *Delivered*.
5. **Back as the customer.** Watch the tape fill up, then rate the order. The review appears on the tailor's page.
6. **Sign in → Admin.** Gross order value and platform revenue update. Verify a pending studio from the KYC queue.
7. **Admin → Users.** Block a customer with a reason. They are signed out at once and see the reason on the login page. In **Settings**, type an announcement and it appears at the top of every page.

Demo accounts (created by `npm run seed`):

| Role | Email | Password |
|---|---|---|
| Customer | `ananya@demo.atelier.in` | `Demo@1234` |
| Tailor | `razia@demo.atelier.in` | `Demo@1234` |
| Admin | `admin@theatelier.in` | `Admin@1234` |

---

## Run it locally

You need Node 18+ and a MongoDB database (the free MongoDB Atlas tier works).

```bash
# 1. API
cd backend
cp .env.example .env          # fill in MONGODB_URL and SEC_KEY (Cloudinary/email are optional)
npm install
npm run seed                  # loads 13 studios, 10 customers, ~60 orders and reviews
npm run dev                   # http://localhost:5000

# 2. Web app
cd ../frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000
npm install
npm run dev                   # http://localhost:5173
```

The seed only touches accounts on `@demo.atelier.in` plus the admin account, so it is safe to run on a database that already holds real users.

## Deploy (Vercel, same as v1)
- **backend/**: deploy as is (`vercel.json` included). Set `MONGODB_URL`, `SEC_KEY`, `CLIENT_ORIGINS` (your frontend URL), `ADMIN_EMAIL` and `ADMIN_PASSWORD` (the first admin account is created automatically on startup) and the **Cloudinary keys**. Vercel's filesystem is read-only, so uploads need Cloudinary in production.
- **frontend/**: deploy as a Vite app. Set `VITE_API_URL` to the backend URL.
- Existing v1 users can still sign in. Plain-text passwords are upgraded to bcrypt hashes on their first login.

---

## Architecture

```
frontend/  React 19 + TypeScript + Vite + Tailwind v4 + Framer Motion
  src/pages/         Landing, Explore, TailorProfile, Auth, customer/, studio/, admin/
  src/components/    UI kit, TapeTracker (order progress), OrderDesk, Bars (charts)
  src/lib/           api client (JWT interceptor), auth context, formatters

backend/   Node + Express (MVC) + Mongoose
  models/        User, Customer, Tailor, Booking, Review, Measurement
  controllers/   auth, customer, tailor, booking, review, admin, public
  middleware/    JWT auth + role guards, async error handling
  utils/         Cloudinary/local upload, email (non-blocking), constants
  scripts/seed.js
```

### Data model
- **User** (`Admin | Customer | Tailor`, bcrypt password) → one **Customer** or **Tailor** profile
- **Tailor**: services `[name, price, days]`, portfolio, KYC status, denormalised rating, review count and orders completed
- **Booking**: customer ↔ tailor, service, quote, due date, measurements snapshot, status, and a `history[]` timeline of updates and messages
- **Review**: one per customer per tailor, and only allowed after a delivered booking
- **Measurement**: named, reusable profiles per customer

### Order lifecycle
`Requested → Confirmed (quote + date) → Stitching ⇄ Trial → Ready → Delivered`
Tailors can also *decline* a request. Customers can *cancel* while it is Requested or Confirmed. The server enforces every transition, and each one is logged in the booking's history and emailed to the other party.

### API (main routes)
| Area | Routes |
|---|---|
| Auth | `POST /user/signup`, `POST /user/login`, `GET /user/me` |
| Discovery | `GET /tailors?city&category&specialty&q&sort&verified&homeVisit&page`, `GET /tailors/:id`, `GET /tailors/cities`, `GET /tailors/specialties`, `GET /public/stats`, `GET /public/featured` |
| Customer | `GET/PUT /customer/me`, `GET /customer/saved`, `POST /customer/saved/:tailorId`, `GET/POST/PUT/DELETE /customer/measurements`, `POST /reviews` |
| Tailor | `GET/PUT /tailor/me` (multipart), `POST /tailor/extract-aadhaar` (OCR), `GET /tailor/reviews`, `POST /tailor/reviews/:id/reply` |
| Bookings | `POST /bookings`, `GET /bookings`, `GET /bookings/summary`, `GET /bookings/:id`, `PATCH /bookings/:id/status`, `POST /bookings/:id/notes` |
| Admin | `GET /admin/stats`, `GET /admin/users?q&utype&state`, `PATCH /admin/users/:id/status` (block/unblock + reason), `POST /admin/admins`, `GET /admin/tailors`, `PATCH /admin/tailors/:id/kyc`, `GET /admin/bookings`, `PATCH /admin/bookings/:id/cancel`, `GET /admin/reviews`, `DELETE /admin/reviews/:id`, `GET/PUT /admin/settings`, `GET /admin/logs` |
| Public | `GET /public/settings` (announcement, sign-up switches) |

## What changed from v1
- Passwords are now hashed (bcrypt), routes are protected by JWT plus role guards, and there's one central error handler.
- The mock dashboard data is gone. Every number comes from real bookings.
- New: bookings with a full status pipeline, measurement profiles, saved tailors, the admin console, the public landing page and live stats.
- Reviews are tied to delivered orders (v1 allowed one review per mobile number, platform-wide).
- Only a masked Aadhaar number is stored (v1 stored the full number).
- Customer profile save works again (v1's frontend called routes that didn't exist).
- The interface keeps the original v1 look on every screen: Cormorant Garamond and Playfair Display, frosted cream cards, gold-gradient buttons and the dark pinstriped welcome banner. Fonts are self-hosted.
- Blocking is checked on every request, not just at login, so a blocked user is signed out immediately. A blocked tailor is hidden from search.
# atelier
# atelier
