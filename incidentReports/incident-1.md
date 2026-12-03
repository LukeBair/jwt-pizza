# Incident: 2026-12-03 15-13-01

## Summary

Between 15:13 and 15:20 UTC (08:13–08:20 MST) on 2026-12-03, every pizza order placed through the JWT Pizza service failed. The third-party JWT Pizza Factory began returning `HTTP 500 {"message": "chaos monkey"}` for every order request. The JWT Pizza service passed the failure on to diners as `500 Failed to fulfill order at factory`.

The incident was detected by the Grafana alert rule Pizza creation failures elevated, which notified me via the Grafana app. The factory logs in Grafana Loki showed the error and a support `reportUrl` included in every failed response. Opening that URL ended the chaos, and orders succeeded again from 15:20:06 UTC.

This was a high-severity incident: 100% of order attempts failed for about 7 minutes. No code or infrastructure change was needed to resolve it.

## Detection

The incident was detected at 15:17:54 UTC when the Grafana alert Pizza creation failures elevated (`sum(rate(pizza_failures_total[3m]))*60 > 2` for 2m) fired. It went to Grafana IRM, which sent an urgent mobile notification. A second alert, Pizza sales stopped (pizzas sold < 1/min over 5m), fired at 15:19:57 UTC.

Time to detection was about 5 minutes after the first failed order (15:13:01 UTC). Most of that delay came from how the alert is built: the 3-minute rate window plus the 2-minute pending period, the delay was implemented to avoid false positives. The factory failed instantly (17–21 ms) instead of slowing down, so none of the latency alerts would have caught this incident. One problem with the setup is if failures are too intermittent it would bypass some or all of the alerts.

How to cut time-to-detection in half:
- Add an alert on the failure ratio (`pizza_failures / (pizza_failures + pizza_orders)`) over a 1-minute window with a 1-minute pending period. Every order failing would then page in about 2 minutes.
- Add a Loki alert on factory responses with a non-200 status, which fires on the first few failures.

## Impact

For 7 minutes between 15:13:01 and 15:20:06 UTC on 12/03/26, every attempt to order a pizza failed.

- 18/18 orders failed. All came from a simulated traffic generator (diner account `d@jwt.com`, 1 pizza per order every ~20 seconds). No pizzas were sold and no revenue was recorded during the window.
- Diners received `500 Failed to fulfill order at factory`.
- Login, logout, registration, menu and franchise endpoints were not affected. Request latency stayed normal (factory responses took 17–21 ms).

## Timeline

All times are UTC (MST = UTC−7).

- _2026-12-03 06:36_ – Alert rules, email contact point, Grafana IRM integration and escalation chain set up. The traffic generator was changed to remove a 21-pizza order loop that caused false latency and failure alerts.
- _2026-12-03 06:52_ – Security fixes deployed to the JWT Pizza service (version `20261203.064321`). End-to-end alert test: a manual 21-pizza order triggered a page, which was received on the phone.
- _2026-12-03 10:40_ – Unrelated false alarm: the laptop running the traffic generator went to sleep when its lid was closed. Pizza sales stopped (10:46) and Service traffic down (10:52) fired. They resolved by 10:54 once the laptop was reopened and traffic resumed.
- _15:12:40_ – Last successful order before the incident.
- _15:13:01_ – Chaos starts: The factory returns `500 "chaos monkey"` for every order. Creation failures appear on the dashboard and pizzas sold drop to 0.
- _15:17:54_ – Pizza creation failures elevated fires. Grafana IRM pushes mobile notification.
- _15:19_ – I check the Pizza Dashboard and the factory logs in Loki (`{component="jwt-pizza-service", type="factory"}`). Every failed factory call shows `statusCode: 500`, `message: "chaos monkey"`, and the same support `reportUrl`.
- _15:19:45_ – Last failed order. Opened `reportUrl`, which ended the chaos.
- _15:19:57_ – Pizza sales stopped fires. It lags because of its 5-minute window.
- _15:20:06_ – Impact ends. First successful order (200, 29 ms). Every order after that succeeds.
- _15:20:45–15:20:51_ – Both IRM alert groups are resolved.
- _~15:25_ – All Grafana alert rules are back to normal. The incident is closed.

## Response

The page arrived as an IRM mobile push at 15:17:54 UTC. The on-call engineer (me) started investigating immediately, using the Pizza Dashboard and logs to figure out what the problem was.

The factory call log (`logger.factoryLogger` in `orderRouter.js`) records the request, status code, latency and the factory's response body. Those entries made the diagnosis quick: every failure was a `500` with the message `chaos monkey` and a `reportUrl`. The JWT Pizza service also returns that URL as `followLinkToEndChaos`.

The issue was mitigated within about 2 minutes of the page. There were no escalations, and nothing slowed the response down.

## Root cause

A chaos test that had been scheduled was injected into the JWT Pizza Factory, the outside dependency that fulfills orders. While it was active, the factory rejected every order request with `HTTP 500 {"message": "chaos monkey"}`.

The JWT Pizza service depends completely on the factory to place an order and has no fallback. The service and its infrastructure (ECS, Aurora, ALB) worked correctly the whole time.

## Resolution

The service was restored by opening the factory support `reportUrl` (`https://pizza-factory.cs329.click/api/support/<vendor-id>/report/<report-id>`), which the factory included in every failed response. This acknowledged the incident with the factory and ended the chaos injection. No code change, deploy or rollback was needed.

The incident was declared over when:
1. Factory logs showed `200` responses for every order after 15:20:06 UTC.
2. The Pizzas sold / min panel went back to its baseline (~2–4/min) and Creation failures / min returned to 0.
3. Both IRM alert groups resolved and all Grafana alert rules went back to normal.

How to improve time to mitigation: detection took ~5 minutes and the fix took ~2. The biggest gain is faster detection (see *Detection*).

## Prevention

There have been no earlier production incidents with this root cause (an outside factory failure). This incident did expose several monitoring gaps that I fixed in the hours before the test window:

- No alerting existed. Grafana had zero alert rules and no contact points. I added seven alert rules, an email contact point and Grafana IRM (OnCall) mobile push. (I considered sms but after finding the mobile push decided against it)
- Broken dashboard panels. The *Latency* and *Memory* panels queried metric names that don't exist (missing the `_ratio` suffix), so they were blank. I fixed both queries.
- Noisy traffic generator. The traffic script sent a 21-pizza order every minute. Each one took ~32 s and failed at the factory ("oven is full"), so the latency and failure alerts were going off all the time. I removed that loop so real failures stand out.
- Traffic generator stopped by laptop sleep. Closing the lid stopped the traffic and caused a false alarm. The no-traffic alerts correctly caught it.
- Public dashboard. The Grafana dashboard was publicly shared, including service logs. I turned off public sharing. It was public for an earlier deliverable; I turned sharing off ahead of the attack testing.

## Action items

1. Done – Create Grafana alert rules (folder *JWT Pizza Alerts*, group *jwt-pizza*, evaluated every 1m), routed to email and Grafana IRM mobile push:

   | Alert | Condition | Severity |
   |---|---|---|
   | Pizza creation failures elevated | failures > 2/min (3m rate) for 2m | critical |
   | Pizza sales stopped | pizzas sold < 1/min (5m rate) for 3m; no data = alerting | critical |
   | Pizza factory latency high | max factory latency > 3s (3m) for 2m | critical |
   | Endpoint latency high | max endpoint latency > 2s (3m) for 3m | warning |
   | Service traffic down / no data | requests < 10/min (5m rate) for 5m; no data = alerting | critical |
   | Error log spike | > 40 error logs per 5m for 2m | warning |
   | CPU high | CPU > 80% for 5m | warning |

2. Done – Grafana IRM: *JWT Pizza alerts* integration and *JWT Pizza on-call* escalation chain. Personal notification rules: mobile push, then email.
3. Done – Fix the dashboard *Latency* and *Memory* panel queries (`*_ratio` metric names).
4. Done – Remove the 21-pizza loop from `generateTraffic.sh` (jwt-pizza-service commit `26d686b`).
5. Done – Turn off public sharing of the Grafana dashboard.
6. To do – Add a failure-ratio alert with a short window, and a Loki alert on non-200 factory responses, to cut time-to-detection to about 2 minutes.
7. To do – Run the traffic generator somewhere that doesn't sleep (for example a small cloud runner) instead of a laptop.
8. To do – Fix the remaining security findings from the pre-test review: stop logging DB query parameters (they contain session token signatures and password hashes), and parameterize the `limit`/`offset` values in the franchise and user list queries.
