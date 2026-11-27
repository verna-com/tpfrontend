# API conventions

REST over HTTPS, JSON camelCase, ISO UTC wire timestamps, IST display, integer paise and decimal quantity strings. Scope headers are validated by the server. Collections support cursor pagination, stable sorting, filters, sparse fields and documented expansions. Unsafe writes require Idempotency-Key and mutable resources use ETag/If-Match. Errors use RFC 9457 problem+json with machine codes and correlation IDs. Long jobs return 202 job resources. `/v1/meta` exposes version, build, server clock and flags.
