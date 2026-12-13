# PayFlow webhooks: integration notes

Copied from the PayFlow developer docs (API version `2025-06-01`), trimmed to what this service uses.

## Delivery

- PayFlow sends `POST` requests with a JSON body to the endpoint configured in the dashboard.
- **Timeout:** the endpoint must answer within **10 seconds**. A slower answer counts as a failure.
- **Success:** any `2xx` status. Anything else (including `4xx`) counts as a failure.
- **Retries:** failed deliveries are retried with exponential backoff for up to **72 hours**. After that the event is marked failed in the dashboard and no longer sent.
- **Resend:** a failed event can be resent from the dashboard (Developers, Events, Resend) for up to 30 days. A resent event has the same `id` and body as the original and a new signature.
- **At least once:** the same event (same `id`) can be delivered more than once, including at the same time from different delivery workers.
- **No ordering guarantee:** events are not guaranteed to arrive in the order they were created. Use `data.object.version` to tell which state is newer. `version` increases by one with every change to the object.

## Headers

| Header | Meaning |
|---|---|
| `PayFlow-Signature` | `t=<unix time>,v1=<signature>` (see below) |
| `PayFlow-Delivery-Attempt` | `1` for the first try, `2` for the first retry, and so on |

## Signatures

```
PayFlow-Signature: t=1764748800,v1=5257a869e7ecebeda32affa62cdca3fa51cad7e77a0e56ff536d0ce8e108d8bd
```

- `t` is the Unix time at which PayFlow signed the event.
- `v1` is `HMAC-SHA256(secret, "<t>.<request body>")`, hex encoded. During secret rotation there can be more than one `v1`.
- Test vector: secret `whsec_doc_example`, `t=1764748800`, body `{"id":"evt_test"}` gives `v1=9fdcee65e75fb021a87f942f7052e7a7ab1e99933b244faf4af32b75af4d53e2`.

## Event types used by this service

| Type | Meaning | Ledger effect |
|---|---|---|
| `payment.created` | Payment intent created (`pending`) | none |
| `payment.updated` | Status change (`requires_action`, `processing`) | none |
| `payment.captured` | Funds captured (`succeeded`) | credit `amount` |
| `payment.refunded` | Refund issued (`refunded` / `partially_refunded`) | debit `amount_refunded` |
| `payment.failed` | Payment failed (`failed`) | none |

## Payments report

Dashboard, Payments, Export. One row per payment as PayFlow sees it at export time: `captured_minor`, `refunded_minor`, `net_minor` (captured minus refunded) and `status`. Amounts are in minor units (kobo for NGN).

## Retrieve a payment

`GET https://api.payflow.example/v1/payments/{id}` returns the current payment object, including `version`.
Rate limit: 25 requests per second per account. p95 latency: about 900 ms.
