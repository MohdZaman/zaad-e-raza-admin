# ZAAD-E-RAZA | Admin workspace

A standalone React/Vite admin client and Node/Express/MongoDB API for the existing ZAAD-E-RAZA MERN website. JavaScript ES modules, controller-based backend, emerald and ivory UI. No existing files need to be overwritten to try it.

## Upgrade from the previous ZIP (v1.0)

1. Stop the old client and server. Extract this ZIP into a **new folder**. Do not delete the old installation.
2. Copy your existing `server/.env` and `client/.env` into the corresponding new folders. Keep the same MongoDB URI, JWT secret, and ports. Existing collections, accounts, invoices and CMS content are retained. No migration or re-seed is required for an existing account.
3. Verify business contact values in `server/.env`. Add optional `server/assets/logo.png` and `server/assets/signature.png`. These are local server-side files; do not publish the signature or any customer invoice in a public repository. No real signature or customer data is included.
4. Run `npm install` in each folder, then `npm run dev` in each terminal. Open http://localhost:5174.
5. Create a test invoice in a staging database first. For example, 3 adults at Rs. 87,000, with payments of Rs. 90,000, 60,000 and 25,000, produces Rs. 261,000 total, Rs. 175,000 received, and Rs. 86,000 balance.
6. In Invoices, click Payment to append a new transaction, and PDF to download the latest document. Review and edit the default terms before issuing. The invoice is not verified for GST or legal compliance; a signature image is not a cryptographic digital signature.

## Start locally (PowerShell / Node 20+)

Extract the ZIP and use two terminals. In the server directory:

```powershell
cd server
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Edit `.env`: set `MONGODB_URI` to your intended **test/staging database**, set `JWT_SECRET` to the generated value, set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` (12–72 bytes), and configure `BUSINESS_NAME`, `BUSINESS_ADDRESS`, `BUSINESS_EMAIL`, `BUSINESS_PHONE`. Use the same DB name and actual enquiry collection as your existing website when ready. Never paste credentials into client files. Add Cloudinary credentials for image uploads. Then:

```powershell
npm run seed
npm run dev
```

Remove the seed password from `.env` after creating the owner. In another terminal from the extracted folder:

```powershell
cd client
npm install
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:5174 and sign in using the account you seeded. The admin API defaults to port 5001 to avoid conflicting with the existing website API on port 5000. `npm run build` in the client builds the frontend for hosting. Set `VITE_API_URL` to the actual admin API origin before building; set `CLIENT_URL` in the server to the exact frontend origin. Deploy the API on a Node-capable host with HTTPS, or integrate the routers into your existing Express app as below. This standalone server is not a drop-in Vercel serverless entry point.

## What is included

- Overview: live enquiry, package and invoice totals, recent enquiries, billing overview.
- Enquiries: reads the existing MongoDB `enquiries` collection, with search, status, staff assignment text, notes, and invoice creation for owner. Existing public POST `/api/enquiries` remains untouched. A human-readable query ID is generated on the first admin update if absent; to generate at submission, integrate the counter into your existing enquiry controller.
- Packages: category, journey type, INR price, duration, hotels, inclusions/exclusions, itinerary, gallery URLs, featured state, draft/preview/publish/unpublish/delete. Existing hardcoded packages are not automatically imported. Add or migrate them as drafts first. Previously discussed reference rates: Economy 90000, Deluxe 125000, Premium 240000; verify current prices before publishing.
- Website content: separate editable lists for pages, articles, events, services, gallery, FAQs, testimonials, journey guides, navigation and website settings. A shared editor stores title, slug/section key, body, cover and gallery URLs, display order, and draft/published copies. This is a generic content editor, not a visual page builder or bespoke schema for each content type.
- Media library: Cloudinary upload (JPEG/PNG/WebP, up to 8 MB), title/alt/order, copy URL, delete if not referenced in CMS records. To replace an image safely, upload the replacement, copy its URL into the content draft, preview and publish, then delete the old image when no longer used. Direct references outside CMS records cannot be detected; review before deletion.
- Admin accounts: owner (all modules), editor (CMS/media), agent (enquiries), billing (invoices). Owner can add staff, update role/password, disable accounts; audit log for mutations. JWT bearer token stays in browser memory (sign in again on refresh); sessions expire after 2 hours and are revoked on logout or staff changes. This is a separate admin identity store, not an automatic migration of the old admin login.
- Invoice generator: new booking confirmation form with customer/passport details, room sharing, travel dates, guest list, adult/child/infant fare categories, editable terms, discount, optional tax, and individual payment records. Server calculates integer paise totals and assigns sequential invoice numbers. PDF includes navy/gold styling, logo, watermark, payment history, page numbers and optional signature. Existing invoices keep their original PDF and total-payment workflow. Only unpaid invoices can be voided. PDFs reflect current payments and branding, not immutable receipts. Standard PDF fonts are Latin-only.

## Public website integration — required for CMS changes to become visible

The admin API does not modify your existing React files. Your live package cards, homepage, navigation and footer will not automatically update until they fetch published CMS data. The public endpoints expose only the published snapshot; editing a draft does not alter it. Publishing sets the new snapshot, and public responses use `Cache-Control: no-store`. No Redis is necessary for this version. Keep the current public enquiry POST and email flow unchanged.

Example for the existing Vite website (use its own env variable for this admin/CMS origin):

```js
const CMS_URL = import.meta.env.VITE_CMS_URL;
const response = await fetch(`${CMS_URL}/api/cms/packages`);
if (!response.ok) throw new Error('Could not load packages');
const packages = await response.json();
const economy = packages.filter(p => p.category === 'economy');
// Adapt PackageInfo and PackageDetails to use p._id or p.slug,
// p.title, p.price, p.duration, p.image and hotel fields.
```

The remaining published collections use `/api/cms/pages`, `/api/cms/faqs`, `/api/cms/testimonials`, `/api/cms/navigation`, `/api/cms/settings`, etc. Define stable slug/section keys such as `home-hero`, `footer-contact`, and `about` and map the public components to those records. Only publish public content; do not place private credentials in website settings. Configure `CLIENT_URL` with comma-separated admin and public origins if hosting separately.

For integrating into the existing Express backend instead of running another server, copy `server/src/{controllers,models,middlewares,routes,utils}` into a dedicated `src/admin-panel/` subdirectory, install the additional dependencies from server/package.json, and mount the routers after your existing JSON parser and CORS setup:

```js
import { adminRouter, publicRouter } from './src/admin-panel/routes/Routes.js';
app.use('/api/admin-panel', adminRouter);
app.use('/api/cms', publicRouter);
```

Reuse the existing Mongo connection, include the environment keys, call Admin/Invoice/Media `.init()` at startup to establish indexes, and add your own error handler. The provided server uses new `zr_*` collections for admin users/content/invoices/counters/audit/media, and reads and updates your configured existing enquiry collection. Verify current Mongo collection name, object ID type, statuses and field names with a staging database before connecting to production. The existing public enquiry controller may use schema enum constraints; align its statuses with `new`, `in_review`, `responded`, `resolved`. Do not replace existing files blindly.

## Invoice calculation example

Two Economy travellers at INR 90,000 = 180,000. Discount 5,000; no tax = 175,000. Advance received 50,000. Balance due = 125,000. Optional tax is calculated on the amount after discount and rounded to paise. The tax rate defaults to zero; the invoice is a general business invoice, not a verified GST tax invoice. Before actual billing, confirm the legal business name, registration details, tax treatment, numbering rules and invoice requirements with the business/accountant. No GST rate or registration number is assumed. Invoice numbering may have gaps if a database write fails after allocating the number.

## Validation and limitations

- Run `cd server; npm test` to execute dependency-free invoice calculation and booking validation tests.
- Server JS syntax and frontend JSX parsing were checked in the generation environment; dependency installation, live MongoDB connection, Cloudinary, PDF rendering and browser end-to-end integration were **not** exercised there. Run installation, test in staging, and validate generated PDFs before production use.
- List endpoints currently return up to 500 records (audit: 200); dashboard uses all-time totals. Add pagination before high-volume use. Audit writes are best effort. Authentication/authorization is enforced on the API, but production security review, backups, rate-limit storage for multi-instance deployment and monitoring remain necessary.
