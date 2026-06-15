# MERIDIAN — User Acceptance Testing (PHASE 43)

This document describes the user acceptance testing (UAT) scenarios that the platform must pass before launch. UAT is performed by business stakeholders, not engineers, in a staging environment that mirrors production.

## Table of contents

- [Test environment](#test-environment)
- [Test accounts](#test-accounts)
- [Test data](#test-data)
- [U-1: Browse & Search](#u-1-browse--search)
- [U-2: Cart & Checkout](#u-2-cart--checkout)
- [U-3: Account Management](#u-3-account-management)
- [U-4: Orders & Returns](#u-4-orders--returns)
- [U-5: Admin Operations](#u-5-admin-operations)
- [U-6: Internationalization](#u-6-internationalization)
- [U-7: Accessibility](#u-7-accessibility)
- [U-8: Mobile](#u-8-mobile)
- [U-9: Performance](#u-9-performance)
- [U-10: Security & Privacy](#u-10-security--privacy)
- [U-11: Email Notifications](#u-11-email-notifications)
- [U-12: Error Handling](#u-12-error-handling)

---

## Test environment

- **URL**: https://staging.meridian.example
- **Database**: seeded with 12 products, 5 demo users
- **Payment**: Stripe test mode
- **Email**: MailHog at http://localhost:8025 (local) or Mailtrap (cloud)
- **Browser**: latest Chrome, Safari, Firefox, Edge

## Test accounts

| Role | Email | Password |
| --- | --- | --- |
| Super admin | super@meridian.test | super123 |
| Admin | admin@meridian.test | admin123 |
| Manager | manager@meridian.test | manager123 |
| Staff | staff@meridian.test | staff123 |
| Customer | customer@meridian.test | customer123 |

## Test data

12 seeded products across 4 collections (Winter, Best Sellers, Kitchen, Home). Test card numbers:

- **Visa success**: 4242 4242 4242 4242
- **Visa decline**: 4000 0000 0000 0002
- **Mastercard success**: 5555 5555 5555 4444
- **Amex success**: 3782 822463 10005
- **3DS required**: 4000 0027 6000 3184

---

## U-1: Browse & Search

### U-1.1 Homepage loads

**Given** I am a first-time visitor
**When** I navigate to the homepage
**Then** I should see:
- A hero banner with featured collection
- Navigation menu (Home, Shop, Collections, About, Contact)
- Featured products grid
- Footer with links to About, FAQ, Returns, Privacy, Terms

**Pass criteria**: All elements visible within 3 seconds. No console errors.

### U-1.2 Product listing

**Given** I am on the homepage
**When** I click "Shop" or "All Products"
**Then** I should see a grid of products with:
- Product image
- Product name
- Price (with currency symbol)
- "Add to Cart" button
- Pagination or "Load more" button (when applicable)

**Pass criteria**: All 12 seeded products visible, paginated at 12 per page.

### U-1.3 Product detail

**Given** I am on a product listing
**When** I click on a product
**Then** I should see the product detail page with:
- Product image gallery (multiple images if available)
- Product name, price, short description
- Variant selector (size, color, etc.)
- Quantity selector
- "Add to Cart" button
- Long description
- Reviews section

**Pass criteria**: All variants selectable, quantity 1-10, reviews load.

### U-1.4 Search

**Given** I am on any page
**When** I type "linen" in the search bar and submit
**Then** I should see search results matching the query within 500ms

**Pass criteria**: All products with "linen" in name or description appear. No results message if no match.

### U-1.5 Filter & sort

**Given** I am on a product listing
**When** I apply a filter (collection, price range, in-stock only)
**Then** the product grid updates to show only matching products
**And** I can sort by: Featured, Price low-high, Price high-low, Newest, Best-selling

**Pass criteria**: Filters apply correctly. Sort orders are correct.

### U-1.6 Empty & error states

**Given** I search for a non-existent product
**When** no results return
**Then** I see a helpful empty state with "No products found" and suggestions

**Pass criteria**: Empty state is helpful, not a blank page.

---

## U-2: Cart & Checkout

### U-2.1 Add to cart

**Given** I am on a product detail page
**When** I select a variant and click "Add to Cart"
**Then** the cart count in the header increments
**And** a confirmation toast appears

**Pass criteria**: Item added, cart icon shows "1", toast disappears after 3s.

### U-2.2 Cart review

**Given** I have items in my cart
**When** I click the cart icon
**Then** I see the cart drawer with:
- Product name, image, price
- Quantity editor
- Subtotal
- "Proceed to Checkout" button
- "Continue Shopping" link

**Pass criteria**: Quantities can be increased, decreased, removed. Subtotal updates correctly.

### U-2.3 Guest checkout

**Given** I am not logged in
**When** I click "Proceed to Checkout"
**Then** I can complete checkout as a guest with email, shipping address, and payment

**Pass criteria**: Guest checkout completes, order confirmation email sent, order in admin.

### U-2.4 Logged-in checkout

**Given** I am logged in
**When** I click "Proceed to Checkout"
**Then** my saved addresses are pre-filled
**And** I can select an existing address or add a new one

**Pass criteria**: Address pre-populated, default address highlighted.

### U-2.5 Payment success

**Given** I am on the payment step
**When** I enter card `4242 4242 4242 4242` and submit
**Then** I see the order confirmation page with order number
**And** I receive a confirmation email within 30 seconds
**And** the order appears in my account under "Orders"

**Pass criteria**: Order created with status "paid", email delivered, inventory decremented.

### U-2.6 Payment decline

**Given** I am on the payment step
**When** I enter card `4000 0000 0000 0002` and submit
**Then** I see a clear error message "Your card was declined"
**And** the cart is preserved
**And** no order is created

**Pass criteria**: Error message is user-friendly, no inventory change.

### U-2.7 Shipping calculation

**Given** I am on the shipping step
**When** I enter a US zip code
**Then** shipping options appear with prices and delivery estimates

**Pass criteria**: Free shipping over $X, otherwise calculated correctly.

### U-2.8 Tax calculation

**Given** I am on the review step
**Then** tax is calculated based on shipping address (state/country)

**Pass criteria**: Tax rate matches the destination's actual tax rate.

### U-2.9 Discount code

**Given** I have a valid discount code
**When** I enter it in the discount code field and click "Apply"
**Then** the discount is applied to the subtotal
**And** the new total is shown

**Pass criteria**: Discount applied, total reduced correctly, code marked as "applied" with option to remove.

### U-2.10 Abandoned cart

**Given** I added items to my cart and started checkout but did not complete
**When** 1 hour passes
**Then** I receive an abandoned cart email with the items

**Pass criteria**: Email contains product names, images, prices, and a link back to cart.

---

## U-3: Account Management

### U-3.1 Registration

**Given** I am a new visitor
**When** I click "Sign up" and complete the registration form
**Then** I receive a verification email
**And** my account is created with role "customer"

**Pass criteria**: Account created, verification email delivered, can log in after verification.

### U-3.2 Login

**Given** I am a registered user
**When** I enter my email and password
**Then** I am logged in and redirected to my account

**Pass criteria**: Session cookie set, redirect to /account.

### U-3.3 Password reset

**Given** I forgot my password
**When** I click "Forgot password" and enter my email
**Then** I receive a password reset email with a link
**And** I can set a new password

**Pass criteria**: Reset link works for 1 hour, new password works.

### U-3.4 Profile update

**Given** I am logged in
**When** I go to "Account > Profile" and update my name
**Then** my name is updated throughout the site

**Pass criteria**: Name updated, header reflects new name.

### U-3.5 Address book

**Given** I am logged in
**When** I go to "Account > Addresses" and add a new address
**Then** the address is saved and available at checkout

**Pass criteria**: Address saved, available in address dropdown at checkout.

### U-3.6 Order history

**Given** I am logged in
**When** I go to "Account > Orders"
**Then** I see a list of my past orders with status

**Pass criteria**: All orders visible, click order to see detail.

### U-3.7 Wishlist

**Given** I am logged in
**When** I click the heart icon on a product
**Then** the product is added to my wishlist
**And** I can view my wishlist at /account/wishlist

**Pass criteria**: Heart icon toggles, wishlist persists across sessions.

---

## U-4: Orders & Returns

### U-4.1 Order tracking

**Given** I have a recent order
**When** I go to /account/orders/{orderId}
**Then** I see order details, status, tracking number (if shipped)

**Pass criteria**: All order details visible, tracking link works.

### U-4.2 Order cancellation

**Given** I have an order with status "pending" or "processing"
**When** I click "Cancel order" and confirm
**Then** the order is cancelled
**And** a refund is initiated
**And** I receive a cancellation email

**Pass criteria**: Order status updated, refund processed within 5-7 days, email sent.

### U-4.3 Return request

**Given** I have a delivered order
**When** I click "Request return" within 30 days
**Then** I can select items and a reason
**And** I receive return instructions

**Pass criteria**: Return request created, instructions email sent.

### U-4.4 Refund processing

**Given** I have an approved return
**When** the warehouse confirms receipt
**Then** a refund is issued to the original payment method
**And** I receive a refund confirmation email

**Pass criteria**: Refund posted, email sent, order marked as "refunded".

---

## U-5: Admin Operations

### U-5.1 Admin login

**Given** I am an admin
**When** I go to /admin and log in
**Then** I see the admin dashboard

**Pass criteria**: Login works, dashboard loads with analytics.

### U-5.2 Analytics dashboard

**Given** I am an admin
**When** I go to /admin/analytics
**Then** I see:
- Revenue chart (last 30 days)
- Order count
- Top products
- Customer acquisition

**Pass criteria**: All charts render, data is accurate.

### U-5.3 Product management

**Given** I am an admin
**When** I go to /admin/products and create a new product
**Then** I can add: name, description, price, images, variants, inventory, SEO meta
**And** the product appears on the storefront

**Pass criteria**: Product created with all fields, visible on storefront, indexed in search.

### U-5.4 Order management

**Given** I am an admin
**When** I go to /admin/orders
**Then** I can view, filter, and process orders
**And** I can update order status, add tracking, refund

**Pass criteria**: All order operations work, status changes reflected on customer side.

### U-5.5 Customer management

**Given** I am an admin
**When** I go to /admin/customers
**Then** I can search customers, view their order history, issue refunds, ban accounts

**Pass criteria**: Customer search works, ban action prevents login.

### U-5.6 Inventory management

**Given** I am an admin
**When** I go to /admin/inventory
**Then** I can adjust stock levels, set low-stock alerts, bulk import

**Pass criteria**: Stock updates propagate to storefront immediately.

### U-5.7 Reports

**Given** I am an admin
**When** I go to /admin/reports
**Then** I can generate sales, tax, and inventory reports
**And** export as CSV

**Pass criteria**: Reports generate, CSV exports correctly.

### U-5.8 Settings

**Given** I am an admin
**When** I go to /admin/settings
**Then** I can update site name, logo, payment methods, shipping zones, tax rates

**Pass criteria**: All settings save and apply across site.

---

## U-6: Internationalization

### U-6.1 Currency

**Given** I am in a non-USD country
**When** I browse the site
**Then** prices are displayed in the local currency
**And** I can switch to other currencies

**Pass criteria**: Currency conversion is correct (within 1%), switch works.

### U-6.2 Language

**Given** I visit from Germany
**When** the page loads
**Then** the page is in German
**And** I can switch to English

**Pass criteria**: All UI strings translated, no missing translations.

### U-6.3 Regional pricing

**Given** I am in EU
**When** I view prices
**Then** VAT is included in displayed prices

**Pass criteria**: VAT-inclusive prices, separate VAT line at checkout.

---

## U-7: Accessibility

### U-7.1 Keyboard navigation

**Given** I navigate using only the keyboard
**When** I tab through pages
**Then** all interactive elements are reachable
**And** focus indicators are visible

**Pass criteria**: All elements accessible, focus visible, no keyboard traps.

### U-7.2 Screen reader

**Given** I use a screen reader (NVDA / VoiceOver)
**When** I navigate the site
**Then** all content is announced correctly
**And** form errors are announced

**Pass criteria**: All images have alt text, headings are properly nested, form labels exist.

### U-7.3 Color contrast

**Given** I check color contrast
**When** I use a contrast checker
**Then** all text passes WCAG AA (4.5:1 for body, 3:1 for large text)

**Pass criteria**: No contrast failures.

### U-7.4 Form errors

**Given** I submit a form with errors
**When** the form is validated
**Then** errors are announced to screen readers
**And** focus moves to the first error

**Pass criteria**: ARIA live regions used, focus management correct.

---

## U-8: Mobile

### U-8.1 Mobile homepage

**Given** I am on a mobile device (iPhone 14, Pixel 7)
**When** I visit the homepage
**Then** the layout is responsive
**And** touch targets are at least 44x44px

**Pass criteria**: No horizontal scroll, all elements tappable.

### U-8.2 Mobile checkout

**Given** I am on mobile
**When** I complete checkout
**Then** the form is easy to fill
**And** payment fields use the right keyboard

**Pass criteria**: Email field shows email keyboard, credit card field shows numeric keyboard.

### U-8.3 Mobile performance

**Given** I am on 4G
**When** I load the homepage
**Then** it loads in < 3 seconds

**Pass criteria**: LCP < 2.5s, TTI < 3s on Slow 4G.

---

## U-9: Performance

### U-9.1 Lighthouse

**Given** I run Lighthouse on the homepage
**When** the test completes
**Then** scores are:
- Performance: ≥ 90
- Accessibility: ≥ 95
- Best Practices: ≥ 95
- SEO: ≥ 95

**Pass criteria**: All scores meet targets.

### U-9.2 Core Web Vitals

**Given** I measure Core Web Vitals in production
**When** I review the data
**Then**:
- LCP p75 < 2.5s
- INP p75 < 200ms
- CLS p75 < 0.1

**Pass criteria**: All p75 metrics pass Google's "Good" threshold.

### U-9.3 Concurrent users

**Given** 1,000 concurrent users are browsing
**When** the load test runs for 10 minutes
**Then**:
- Error rate < 0.1%
- p99 latency < 500ms
- No downtime

**Pass criteria**: System handles load gracefully.

---

## U-10: Security & Privacy

### U-10.1 HTTPS

**Given** I visit the site
**When** I check the URL bar
**Then** it shows a padlock icon (HTTPS)

**Pass criteria**: Valid certificate, no mixed content warnings.

### U-10.2 Cookie consent

**Given** I am a first-time visitor
**When** the page loads
**Then** I see a cookie consent banner
**And** I can accept all, reject all, or customize

**Pass criteria**: Banner dismissible, choice saved, respected across pages.

### U-10.3 Data subject request

**Given** I request my data (GDPR Article 15)
**When** I submit the request
**Then** I receive an export of my data within 30 days

**Pass criteria**: Export contains all data: profile, orders, addresses, reviews.

### U-10.4 Account deletion

**Given** I request account deletion
**When** I confirm
**Then** my account is deleted or anonymized within 30 days
**And** I receive a confirmation

**Pass criteria**: Account no longer accessible, personal data removed.

### U-10.5 Rate limiting

**Given** I make 200 requests in 1 minute
**When** the 121st request is made
**Then** I receive a 429 response with Retry-After header

**Pass criteria**: Rate limit returns 429, allows recovery after window.

### U-10.6 SQL injection

**Given** I enter `'; DROP TABLE users;--` in a form field
**When** the form is submitted
**Then** the input is sanitized
**And** no database damage occurs

**Pass criteria**: Input treated as data, not SQL.

### U-10.7 XSS

**Given** I enter `<script>alert('XSS')</script>` in a product review
**When** the review is submitted and displayed
**Then** the script is sanitized
**And** no alert appears

**Pass criteria**: No script execution, content escaped.

---

## U-11: Email Notifications

| Event | Email delivered within | Contains | Test |
| --- | --- | --- | --- |
| Welcome | 1 min | First name, dashboard link | ✓ |
| Email verification | 1 min | Verification link | ✓ |
| Password reset | 1 min | Reset link | ✓ |
| Order confirmation | 1 min | Order #, items, total, tracking | ✓ |
| Order shipped | 5 min | Tracking #, courier | ✓ |
| Order delivered | 5 min | Items, review prompt | ✓ |
| Refund processed | 1 min | Refund amount, ETA | ✓ |
| Abandoned cart | 1 hour | Items, prices, cart link | ✓ |
| Review request | 7 days post-delivery | Product, review link | ✓ |
| Low stock alert (admin) | 15 min | SKU, current stock, threshold | ✓ |

**Pass criteria**: All emails delivered, all required content present.

---

## U-12: Error Handling

### U-12.1 404 page

**Given** I visit a non-existent URL
**Then** I see a styled 404 page with navigation back to site

### U-12.2 500 page

**Given** the server encounters an error
**Then** I see a styled 500 page (not a stack trace)

### U-12.3 Network error

**Given** my network disconnects
**When** I try to load a page
**Then** I see a "Connection lost" message
**And** a retry button

### U-12.4 Form validation

**Given** I submit an invalid form
**Then** I see inline error messages
**And** focus moves to the first error

---

## Test result template

| Scenario | Tester | Date | Pass/Fail | Notes |
| --- | --- | --- | --- | --- |
| U-1.1 | | | | |
| U-1.2 | | | | |
| U-1.3 | | | | |
| ... | | | | |

**Overall UAT result**: ☐ PASS  ☐ FAIL  ☐ CONDITIONAL (list conditions)

**Sign-off**:

- [ ] Product owner
- [ ] Engineering lead
- [ ] Marketing lead
- [ ] Customer support lead
