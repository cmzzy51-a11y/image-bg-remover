# Image Background Remover — MVP Product Requirements Document

> Version: v2.1 / Date: 2026-07-25

---

## 1. Product Positioning

**One-liner**: An online image background removal and replacement tool. Registered users get 3 free credits, then pay per use.

**Target Users**:
- E-commerce sellers — create white-background product photos and transparent cutouts
- Content creators — social media and content production
- Designers — quickly obtain cutout素材

**Business Logic**:
- Remove.bg API charges per call, so the product cannot offer unlimited free usage
- 3 free credits let users experience the value; paid usage covers API costs and generates profit
- Pay per removal (1 credit per image), buy what you need, no subscription lock-in

**Core Value Proposition**:
- No software to install, works right in the browser
- Images are processed in memory and never stored
- Register for 3 free trials, pay only if you are satisfied

---

## 2. MVP Scope

### 2.1 Core Features (MVP Must-Have)

| Feature | Description | Priority |
|---------|-------------|----------|
| User Registration / Login | Email + password registration, must be logged in to use | P0 |
| Image Upload | Click or drag-and-drop upload, supports JPG / PNG / WebP, max 50MB | P0 |
| AI Background Removal | Processed via Cloudflare Function calling Remove.bg API | P0 |
| Background Color Replacement | Preset palette + custom color picker, live preview updates | P0 |
| Result Preview & Download | Side-by-side before/after comparison, download composited PNG | P0 |
| Free Credit Management | New users get 3 free credits on sign-up, deducted per use, real-time balance display | P0 |
| Insufficient Credit Block | Prompt users to purchase when credits run out, block further usage | P0 |
| Error Handling | User-friendly messages for invalid format / file too large / API error / network error / insufficient credits | P0 |

### 2.2 Enhancement Features (Recommended for MVP)

| Feature | Description | Priority |
|---------|-------------|----------|
| Credit Purchase | PayPal Checkout integration, buy extra credits (e.g. $5/10 credits, $10/25 credits) | P1 |
| Pricing Page | Display free tier info and paid packages | P1 |
| Password Reset | Forgot password reset (manual handling acceptable for MVP) | P1 |

### 2.3 Out of MVP Scope

- Third-party login (Google / GitHub etc.)
- Usage history
- Batch processing
- Image editing (crop / rotate / color adjust)
- Public API
- Team / enterprise accounts
- Monthly subscription auto-renewal

---

## 3. Technical Approach

### 3.1 Core Architecture

```
User Browser ──→ Cloudflare Pages (static site)
                    ↓
          Cloudflare Functions (API Layer)
    ├── Register / Login (JWT)
    ├── Check remaining credits
    ├── Deduct credit → Call Remove.bg → Return result
    └── PayPal payment → Add credits
                    ↓
            Cloudflare D1 (Database)
    ├── users table
    ├── credits table
    └── usage_log table
```

**Three-Tier Breakdown:**

| Tier | Responsibility | Runs On |
|------|---------------|---------|
| Presentation | Image upload, result display, background color preview & composited download | User browser |
| API | User authentication, credit check & deduction, Remove.bg API calls, PayPal payments | Cloudflare Functions |
| Data | Store user accounts, credit balances, usage history | Cloudflare D1 (SQLite) |

### 3.2 Technology Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend Framework | Next.js (Static Export) | Compiles to static site, deployable to Cloudflare Pages |
| Styling | Tailwind CSS | High development velocity |
| API Layer | Cloudflare Pages Functions | Same-domain deployment, no CORS issues |
| Database | Cloudflare D1 | Serverless SQLite, usage-based pricing, free tier sufficient for MVP |
| Auth | JWT (jsonwebtoken) | Stateless token, works well in Function environment |
| Password Hashing | bcryptjs | Pure JS implementation, runs in Workers |
| AI Engine | Remove.bg API | Industry-leading quality, 1-3 second processing |
| Image Compositing | Canvas API (client-side) | Zero additional cost, instant palette switching |
| Payments | PayPal Checkout (REST API) | Global coverage, high user trust, pure API integration |
| Deployment | Cloudflare Pages + Functions | Global CDN, free tier sufficient |

### 3.3 Database Schema (D1)

**users table** — User accounts

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
```

**credits table** — Credit balances

```sql
CREATE TABLE credits (
  user_id TEXT PRIMARY KEY,
  balance INTEGER NOT NULL DEFAULT 0,
  total_purchased INTEGER NOT NULL DEFAULT 0,
  total_used INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**usage_log table** — Per-usage records

```sql
CREATE TABLE usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,          -- 'free' or 'purchased'
  image_size INTEGER,
  duration_ms INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

**orders table** — Payment order records

```sql
CREATE TABLE orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  paypal_order_id TEXT UNIQUE NOT NULL,
  package_name TEXT NOT NULL,
  amount REAL NOT NULL,
  credits INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- 'pending' / 'completed'
  created_at INTEGER NOT NULL,
  completed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

### 3.4 API Endpoints

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| POST | /api/auth/register | Register (email + password, grants 3 free credits) | No |
| POST | /api/auth/login | Login, returns JWT | No |
| GET | /api/user/credits | Query remaining credits | Yes |
| POST | /api/remove | Deduct 1 credit → call Remove.bg → return transparent PNG | Yes |
| POST | /api/payment/create-order | Create PayPal order, returns orderID | Yes |
| POST | /api/payment/capture-order | Capture approved PayPal payment and add credits | Yes |

### 3.5 Core Data Flows

**Background Removal Flow (with credit check):**

```
1. User uploads image → preview
2. Frontend sends POST /api/remove (JWT in header, image as FormData)
3. Cloudflare Function:
   a. Verify JWT → extract user_id
   b. Query credits table → check balance > 0
   c. If insufficient → return 402 Payment Required
   d. Deduct balance (UPDATE credits SET balance = balance - 1)
   e. Write usage_log
   f. Call Remove.bg API → get transparent PNG
   g. Return transparent PNG to frontend
4. Frontend receives result → display with checkerboard preview
5. User selects background color → CSS renders live, no delay
6. User clicks download → Canvas composites → download PNG
```

**Credit Purchase Flow (PayPal):**

```
1. User selects a package on pricing page → clicks "Buy Now"
2. Frontend calls POST /api/payment/create-order (JWT + package identifier)
3. Cloudflare Function:
   a. Verify JWT → extract user_id
   b. Call PayPal REST API to create order → get PayPal Order ID
   c. Write to orders table (status = pending)
   d. Return PayPal Order ID to frontend
4. Frontend shows PayPal checkout popup via PayPal JS SDK
5. User completes payment in PayPal popup
6. Popup closes → frontend calls POST /api/payment/capture-order
7. Cloudflare Function:
   a. Call PayPal REST API to capture the order (confirm payment)
   b. Update orders table (status = completed)
   c. Increase credits.balance
   d. Return success
8. Frontend refreshes credit display
```

### 3.6 Credit & Pricing Strategy

| Package | Credits | Price | Per Credit |
|---------|---------|-------|------------|
| Free Trial | 3 | $0 | - |
| Starter | 10 | $5 | $0.50 |
| Value | 25 | $10 | $0.40 |
| Pro | 60 | $20 | $0.33 |

Note: Prices are examples. Adjust based on Remove.bg API costs and target profit margin.

---

## 4. User Flow

### 4.1 User Lifecycle

```
Unregistered user → Browse landing page (see feature intro)
    → Click "Get Started" → Register / Login page
    → Registration success → Auto-login → 3 free credits granted
    → Use the tool → 1 credit deducted per use
    → Credits exhausted → Purchase prompt → Select package → PayPal payment
    → Credits added → Continue using
```

### 4.2 Main Flow (Logged In)

```
Homepage → Tool area → Drag/click to upload image → Preview original
    → Click "Remove Background"
    → Credit check (balance > 0, displayed in real-time)
    → Show processing progress → Complete
    → Compare original vs result
    → (Optional) Select background color, live preview updates
    → Download result PNG (transparent or with background)
    → Remaining credits reduced by 1
    → Click "Process Another Image" to restart
```

### 4.3 Page Structure

```
┌─────────────────────────────────────┐
│  Header (Logo | Credits | User Menu) │
├─────────────────────────────────────┤
│                                     │
│          Tool Main Area              │
│   Upload → Preview → Process → Result + Palette │
│                                     │
│   [Purchase prompt when out of credits] │
├─────────────────────────────────────┤
│          How It Works / FAQ          │
├─────────────────────────────────────┤
│              Footer                  │
└─────────────────────────────────────┘
```

### 4.4 Additional Pages

| Page | Description |
|------|-------------|
| /pricing | Pricing page, free + paid packages, PayPal checkout |
| /login | Login page |
| /register | Registration page |

---

## 5. UI Design Guidelines

### 5.1 Navigation Header

- Left: Logo + Product name
- Right (unauthenticated): "Login" / "Sign Up" buttons
- Right (authenticated): Credit balance badge + user dropdown menu

### 5.2 Tool Area (Post-Login Main Page)

- Same flow as previous version: Upload → Preview → Process → Compare → Palette → Download
- Display remaining credits near or above the "Remove Background" button

### 5.3 Insufficient Credit Prompt

- When balance is 0, show: "You have used all your free credits. Please purchase more to continue."
- "View Pricing" button links to /pricing

### 5.4 Registration / Login

- Clean forms: email + password + confirm password (registration)
- Auto-login and redirect to tool page after registration
- Redirect to tool page after login

### 5.5 Pricing Page

- Three package cards (10 / 25 / 60 credits)
- Free 3 credits shown as a separate row or annotation
- Each card has a "Buy with PayPal" button
- Clicking loads PayPal buttons, user pays via popup without leaving the page

---

## 6. Non-Functional Requirements

| Dimension | Target |
|-----------|--------|
| LCP (First Load) | < 2s (pure static page) |
| API Processing Time | Typically 1-3s (Remove.bg API) |
| Login Session | JWT valid for 7 days |
| Password Security | bcryptjs hashing |
| API Timeout | 30s |
| Browser Compatibility | Chrome / Firefox / Safari / Edge (latest versions) |
| SEO | Structured data on homepage + basic SEO for pricing page |
| Deployment | Cloudflare Pages + Functions + D1 |

---

## 7. Milestones & Acceptance Criteria

### v0.1 MVP

- [ ] Users can register (email + password) and log in
- [ ] New registrants automatically receive 3 free credits
- [ ] Unauthenticated users cannot use background removal
- [ ] Users can drag / click to upload images
- [ ] Credit check before each removal, purchase prompt when insufficient
- [ ] 1 credit deducted after successful removal
- [ ] Real-time credit balance displayed on frontend
- [ ] Side-by-side before/after comparison (checkerboard for transparency)
- [ ] Palette provides 10 preset colors + custom color picker
- [ ] Live preview updates when background color is selected
- [ ] Download composited PNG based on selected background color
- [ ] Clear error messages for invalid files
- [ ] User-friendly error messages for API / network failures
- [ ] Pricing page displays all packages (free info + 3 paid options)
- [ ] Complete purchase flow: click buy → PayPal popup → credits credited
- [ ] Responsive design for mobile
- [ ] Homepage SEO basics (title / description / structured data)

### Post-MVP Directions

- Higher resolution output (Remove.bg full size)
- Usage history view
- Image resize / crop
- More image format support
- Multi-language
