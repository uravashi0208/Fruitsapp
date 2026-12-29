# ADR 0006 — Structured logs, in-process metrics, optional Sentry

**Status:** accepted

* **pino + pino-http**: JSON logs, request id, redaction of secrets; silent under tests.
* **Metrics** are a small in-process ring buffer exposed on `/health` — enough for a single instance and a portfolio, with no extra infrastructure. For multiple instances replace with Prometheus (`prom-client`) and scrape `/metrics`.
* **Sentry** loads only when `SENTRY_DSN` is set, and only 5xx / unexpected errors are reported.
* `/health` is cheap liveness; `/health/ready` touches Firestore and is what a load balancer should probe.
