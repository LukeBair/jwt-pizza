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
- **Description:** CORS from a foreign origin. Sent a preflight and a GET with `Origin: https://evil.example`. Neither response included an `Access-Control-Allow-Origin` header (HTTP 204 and 200). A control request from the frontend origin received the full CORS header set, so the allowlist works as intended.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 2
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Injection
- **Severity:** 0 — Unsuccessful
- **Description:** SQL injection in login and profile update. Login: a single quote and a boolean-style payload in the email field both returned HTTP 404 "unknown user" with no SQL error. Profile update on test account `attack15@jwt.com` (user id 1465): a single quote in the name field returned HTTP 200 and was stored as plain text, a payload that would have rewritten the row was also stored as plain text, and a clean rename persisted. Only the login email and profile name fields were tested.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 3
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Stale token after password change. A token issued before a password change on the test account `attack15@jwt.com` returned HTTP 401 after the change.
- **Images:** None captured.
- **Corrections:** None needed based on this result. Optional: the password-change response returns the internal `token_version` field, which could be removed.

#### Attack 4
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Forged JWT. A token signed with a wrong key (HS256) and an `alg: none` token, both claiming the admin role, were each sent to `GET /api/user/me`. Both returned HTTP 401, so signature checks reject these forgeries. This does not test how strong the real secret is.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 5
- **Date:** 2026-12-09
- **Target:** https://pizza-service.bigbair.com
- **Classification:** Injection
- **Severity:** 0 — Unsuccessful
- **Description:** Pagination limit handling. With four franchises on the site, `limit=2` returned 2 rows with `more: true`. The SQL-style and non-numeric limits (`limit=abc`, `limit=1 OR 1=1`, `limit=1;--`) each returned HTTP 200 with all four franchises and no SQL error, so the value is parsed rather than passed to the database unchecked. Test franchises `pagtest1`, `pagtest2` and `pagtest3` were created on production for this test and are still there; cleanup is pending.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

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
- **Corrections:** None needed based on this result. The 401 for invalid tokens was already in place. On 2026-12-09 we also added token expiry, revocation and a token length cap (commit de2dc24 in jwt-pizza-service), which doesn't change this response.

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
- **Corrections:** On 2026-12-09 we added a CloudFront response headers policy to pizza.bigbair.com (commit 55ecaa6 in jwt-pizza). Live check: the frontend now sends Strict-Transport-Security, Content-Security-Policy, X-Content-Type-Options (nosniff), X-Frame-Options (DENY) and Referrer-Policy (no-referrer). The API (commit 70a6c08 in jwt-pizza-service) sends X-Content-Type-Options, X-Frame-Options and Referrer-Policy. Still open: the API does not send Strict-Transport-Security or Content-Security-Policy.

### Peer 2: Luke's tests against Fernando Messer's site

#### Attack 1
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Security Misconfiguration
- **Severity:** 2 — Medium
- **Description:** CORS from a foreign origin. A preflight and a GET with `Origin: https://evil.example` both returned HTTP 200 with `Access-Control-Allow-Origin: https://evil.example` and `Access-Control-Allow-Credentials: true`. A control request from his own frontend origin received the same headers, so any origin is reflected.
- **Images:** ../peer-cors-fernando.txt.png (rendered transcript of a re-run)
- **Corrections:** No correction reported. Recommended: only echo origins on an allowlist.

#### Attack 2
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Injection
- **Severity:** 3 — High
- **Description:** SQL injection in the profile update. A single quote in the name field returned HTTP 500 with a SQL syntax error and a stack trace. A second payload that used the WHERE clause to rewrite the name changed the test account's name, so the injected SQL ran. The test account `attack12@jwt.com` (user id 19) was created for this test, and only the name field was tested.
- **Images:** ../peer-sqli-profile-fernando.txt.png (rendered transcript of a re-run)
- **Corrections:** No correction reported. Recommended: use parameterised queries for the profile update, and return generic error responses.

#### Attack 3
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Identification and Authentication Failures
- **Severity:** 2 — Medium
- **Description:** Stale token after password change. On the test account `attack12@jwt.com`, a token issued before a password change returned HTTP 200 after the change. The password-change response has no token_version field, which suggests tokens are not revoked.
- **Images:** ../peer-stale-token-fernando.txt.png (rendered transcript of a re-run)
- **Corrections:** No correction reported. Recommended: store a token_version on each user, bump it on password or role change, and reject tokens whose version does not match.

#### Attack 4
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Identification and Authentication Failures
- **Severity:** 0 — Unsuccessful
- **Description:** Forged JWT. A token signed with a wrong key (HS256) and an `alg: none` token, both claiming the admin role, were each sent to `GET /api/user/me`. Both returned HTTP 401.
- **Images:** None captured.
- **Corrections:** None needed based on this result.

#### Attack 5
- **Date:** 2026-12-09
- **Target:** https://pizza-service.fernandomesser.click
- **Classification:** Injection
- **Severity:** 3 — High
- **Description:** Pagination limit handling. On the franchise list, `limit=abc` returned HTTP 500 with "Undeclared variable: abc1" in the stack trace, showing the value had "1" appended by string concatenation and reached the SQL. `limit=1 OR 1=1` returned HTTP 500 with a MySQL syntax error near "OR 1=11 OFFSET"; both responses included stack traces. Testing stopped there and no data was extracted.
- **Images:** ../peer-pagination-sqli-fernando.jpg (browser screenshot)
- **Corrections:** No correction reported. Recommended: validate and parse page and limit as bounded integers and reject other values, and return generic error responses.

## Combined summary of learnings

The tests showed that both services rejected requests to view orders when the request had no token or an invalid token. Both APIs returned stack traces for unknown-user login requests, exposing internal paths and code locations. Fernando's service returned a diner account and JWT after a no-password request; whether this is intended account creation or an authentication flaw needs confirmation. Both websites lacked the security headers checked. No code corrections were reported during these tests.

Harder issues were found during Lukes tests. SQL injection works through the profile name field and the franchise pagination limit, and both return SQL errors with stack traces. One profile test also changed a stored name. The API reflects any CORS origin and keeps tokens valid after a password change. Suggested fixes: parameterised queries for profile updates and pagination, generic error responses, a CORS allowlist, and a token version that is bumped on password change. Forged admin tokens were rejected on both sites. The no-password login that returned a JWT did not reproduce on Fernando's site (it returned 400), so it still needs confirming.
