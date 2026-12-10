# JWT Pizza Penetration Test Report

## Participants

- Peer 1: Fernando Messer
- Peer 2: Luke

## Self attacks

### Peer 1: Fernando Messer — tests against Fernando's site

#### Attack 1
- **Date:** 2026-12-08
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Broken Access Control
- **Severity:** 0 — Unsuccessful
- **Description:** Requested GET /api/order without an authorization token. The service returned HTTP 401 with "unauthorized" and no order data.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 2
- **Date:** 2026-12-08
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Requested GET /api/order with an invalid bearer token. The service returned HTTP 401 with "unauthorized" and no order data.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 3
- **Date:** 2026-12-08
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Mishandled Exceptions
- **Severity:** 1 — Low
- **Description:** Sent a login request for an unrecognized test email with a password. The service returned HTTP 404 with "unknown user" and a stack trace containing internal file paths and code locations.
- **Images:** None captured.
- **Corrections:** Updated the service error handler to omit stack traces in production and return a generic message for server errors. This change is in `jwt-pizza-service/src/service.js`; deployment and live recheck are still pending.

#### Attack 4
- **Date:** 2026-12-08
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Insecure Design — provisional
- **Severity:** 1 — Low, provisional
- **Description:** Sent a login request for the test email without a password. The service returned HTTP 200 with a diner account and a JWT. A previous request for that email with a password returned "unknown user." This may be intended account creation or passwordless behavior; access to another person's account was not demonstrated. The JWT is omitted.
- **Images:** None captured.
- **Corrections:** Updated login validation to require a non-empty email and password, and updated credential verification so a missing password cannot issue a JWT. Unknown email and incorrect password now receive the same HTTP 401 response. Changes are in `jwt-pizza-service/src/routes/authRouter.js` and `jwt-pizza-service/src/database/database.js`; deployment and live recheck are still pending.

#### Attack 5
- **Date:** 2026-12-08
- **Target:** https://pizza.fernandomesser.click
- **Classification:** Security Misconfiguration
- **Severity:** 1 — Low
- **Description:** Inspected the website's response headers. The response did not include the checked headers Strict-Transport-Security, Content-Security-Policy, or X-Content-Type-Options. No exploit impact was demonstrated. The same header request was run twice; it is recorded as one test.
- **Images:** None captured.
- **Corrections:** Added `X-Content-Type-Options: nosniff`, a baseline Content-Security-Policy, and production-only Strict-Transport-Security headers in `jwt-pizza-service/src/service.js`. Deployment and live header recheck are still pending.

### Peer 2: Luke — self attacks against Luke's site

#### Attack 1
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Security Misconfiguration
- **Severity:** 0 — Unsuccessful
- **Description:** CORS from a foreign origin. Requests with `Origin: https://evil.example` got no `Access-Control-Allow-Origin` header; the real frontend origin did.
- **Images:** None captured.
- **Corrections:** None needed.

#### Attack 2
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Injection
- **Severity:** 0 — Unsuccessful
- **Description:** SQL injection on test account `attack15@jwt.com`. Payloads in the login email returned 404 with no SQL error; payloads in the profile name were stored as plain text.
- **Images:** None captured.
- **Corrections:** None needed.

#### Attack 3
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Stale token. A token issued before a password change returned 401 afterwards.
- **Images:** None captured.
- **Corrections:** None needed.

#### Attack 4
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Forged JWT. A wrong-key HS256 token and an `alg: none` token, both claiming admin, returned 401.
- **Images:** None captured.
- **Corrections:** None needed.

#### Attack 5
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Injection
- **Severity:** 0 — Unsuccessful
- **Description:** Pagination limit. `limit=abc`, `limit=1 OR 1=1` and `limit=1;--` returned 200 with no SQL error, so the value is parsed first.
- **Images:** None captured.
- **Corrections:** None needed.

## Peer attacks

### Peer 1: Fernando Messer's tests against Luke's site

#### Attack 1
- **Date:** 2026-12-08
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Broken Access Control
- **Severity:** 0 — Unsuccessful
- **Description:** Requested GET /api/order without a token. The service returned HTTP 401 with "unauthorized" and no order data.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 2
- **Date:** 2026-12-08
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Requested GET /api/order with an invalid bearer token. The service returned HTTP 401 with "unauthorized" and no order data.
- **Images:** None captured.
- **Corrections:** None needed. Token expiry and revocation were added later (jwt-pizza-service de2dc24).

#### Attack 3
- **Date:** 2026-12-08
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Mishandled Exceptions
- **Severity:** 1 — Low
- **Description:** Sent a login request for an unrecognized test email with a password. The service returned HTTP 404 with "unknown user" and a stack trace containing internal file paths and code locations. This showed information disclosure; it did not demonstrate a password bypass.
- **Images:** None captured.
- **Corrections:** No correction reported. Recommended: hide stack traces and internal implementation details in production responses.

#### Attack 4
- **Date:** 2026-12-08
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Sent a login request without a password. The service returned HTTP 400 with "email and password are required."
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 5
- **Date:** 2026-12-08
- **Target:** https://pizza.bigbair.com
- **Classification:** Security Misconfiguration
- **Severity:** 1 — Low
- **Description:** Inspected the website's response headers. The response did not include the checked headers Strict-Transport-Security, Content-Security-Policy, or X-Content-Type-Options. No exploit impact was demonstrated. The same header request was run twice; it is recorded as one test.
- **Images:** None captured.
- **Corrections:** Fixed 2026-12-09: a CloudFront headers policy now sends HSTS, CSP and nosniff on the frontend (jwt-pizza 55ecaa6). The API still lacks HSTS and CSP.

### Peer 2: Luke's tests against Fernando Messer's site

#### Attack 1
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Security Misconfiguration
- **Severity:** 2 — Medium
- **Description:** CORS from a foreign origin. Requests with `Origin: https://evil.example` got that origin back in `Access-Control-Allow-Origin` with `Allow-Credentials: true`, so any origin is trusted.
- **Images:** ![CORS](../peer-cors-fernando.txt.png)
- **Corrections:** No correction reported. Recommended: an origin allowlist.

#### Attack 2
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Injection
- **Severity:** 3 — High
- **Description:** SQL injection in the profile update (test account `attack12@jwt.com`). A quote in the name returned 500 with a MySQL syntax error. In the first run a WHERE-clause payload changed the stored name; the re-run in the image got 401.
- **Images:** ![SQL injection](../peer-sqli-profile-fernando.txt.png)
- **Corrections:** No correction reported. Recommended: parameterised queries.

#### Attack 3
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Identification and Authentication Failures
- **Severity:** 2 — Medium
- **Description:** Stale token. A token issued before a password change still returned 200 afterwards.
- **Images:** ![Stale token](../peer-stale-token-fernando.txt.png)
- **Corrections:** No correction reported. Recommended: a per-user token version bumped on password change.

#### Attack 4
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Forged JWT. A wrong-key HS256 token and an `alg: none` token, both claiming admin, returned 401.
- **Images:** None captured.
- **Corrections:** None needed.

#### Attack 5
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Injection
- **Severity:** 3 — High
- **Description:** Pagination limit. `limit=abc` returned 500 with "Undeclared variable: abc1" and `limit=1 OR 1=1` a MySQL syntax error, so the value is concatenated into the SQL. No data was extracted.
- **Images:** ![Pagination](../peer-pagination-sqli-fernando.jpg)
- **Corrections:** No correction reported. Recommended: parse limit as a bounded integer.

## Combined summary of learnings

Both services rejected order requests with no token, a bad token or a forged admin token. Both APIs leaked stack traces on unknown-user logins, and neither website sent the security headers we checked. Fernando's service issued a JWT for a login with no password, which still needs confirming. Luke's tests found the most serious problems on Fernando's API: SQL injection in the profile name and pagination limit, CORS that trusts any origin, and tokens that survive a password change.

Key takeaways:
- Never build SQL from strings; parameterised queries and integer parsing stop both injections.
- Production errors should be generic. Stack traces showed file paths and SQL that pointed to the next attack.
- Defaults are the weak spot. CORS, headers and token revocation must be set on purpose and checked on the deployed site.
