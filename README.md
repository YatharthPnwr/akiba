# Akiba

Work in progress. Akiba is a free tool that shows teams how much they could save on LLM API spend: describe your workload, get a cost breakdown, cheaper models that meet your quality bar, and the pricing levers you're missing.

## Quick start

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test       # unit tests
pnpm lint && pnpm typecheck
```

## Known gaps

- **No email is sent.** The brief asks for a transactional email with a link to the report after the lead form. Sending to arbitrary addresses needs a verified domain, which this project doesn't have, so the report link is shown on screen right after the form instead, and the lead is stored for Meterline to follow up. Adding a domain and an email provider is the fix; the lead flow wouldn't change.
