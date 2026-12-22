# Feature: Frontend contract migration — post-Phase-8 (password reset, quota gates, billing)

Status: planned
Objective: Implement the four post-Phase-8 backend contracts in `el-rodeo-web`: password reset by
code, quota/feature gates, the billing HTTP surface, and the subscription lifecycle, including
central 403/409 handling and verified gate UX.
Branch: `feat/post-phase8-contracts` (from `main` at `1f88c12`)
Delivery: work-unit commits on the feature branch; no push until the user asks.
Test runners: `npm run build`, `npm run lint`, `npm run test` (vitest), manual browser check against the local API.
Source of truth (read-only): `/home/franco/DEV/projects/el-rodeo/el-rodeo-api/fronend_doc/contracts/`
(`password-reset-code.md`, `quota-and-feature-gates.md`, `billing-subscriptions.md`,
`subscription-lifecycle.md`) and `migration-status.md`. Backend and docs are never modified.

## Specs

- **S1** (verbatim, L1) "Vamos a implementar en el frontend los contratos backend que faltan." —
  implement the four post-Phase-8 contracts in `el-rodeo-web`; backend and `el-rodeo-api/fronend_doc/`
  stay read-only (L1: "No modifiques el backend ni los documentos de fronend_doc.").
- **S2** (verbatim, L1) "F1 fundaciones (403/409 + estado de suscripción/plan)" — fix the error layer so
  403 `plan_required_error` and 409 `quota_exceeded_error` surface `error.message`; per
  `quota-and-feature-gates.md` §5/§8.1-8.2 a 403 `details` entry `{field: "plan_type"}` is a plan
  explanation, never routed to the form mapper. Existing validation-error behavior for form field
  mapping is preserved.
- **S3** (verbatim, L1) "F1 fundaciones (403/409 + estado de suscripción/plan)" — derive plan and gate
  state from `GET /billing/subscriptions` plus the tenant payload (`plan.plan_type`, `features`,
  `quotas`); `billing-subscriptions.md` §2 and `subscription-lifecycle.md` §8 require not trusting a
  stale `tenant.plan.plan_type` alone.
- **S4** (verbatim, L1) "F2 password reset" — add public `POST /auth/password-reset/request` and
  `POST /auth/password-reset/confirm` plus their screens (`password-reset-code.md` §3, §8): neutral
  response that never reveals account existence, six-digit code kept as a string (leading zeros),
  password 8-50 characters, 429 handling, one-live-code / 5-attempt reminder, redirect to `/login`
  on success with cached session/query state cleared.
- **S5** (verbatim, L1) "F3 billing (suscripción, activación, upgrade/downgrade, cancelación, pagos,
  webhooks opcional)" — endpoint set, role matrix and payloads from `billing-subscriptions.md` §2
  (OWNER mutations, ADMIN+ payments/webhooks, any tenant role reads) and the lifecycle rules from
  `subscription-lifecycle.md`.
- **S6** (verbatim, L1) "No uses POST /billing/subscriptions para cambiar de plan mientras siga el gap
  del backend (no actualiza plan_id); los upgrades de una suscripción activa van por PUT
  /billing/subscriptions/plan." — activation via `POST /billing/subscriptions` never switches plan;
  active-subscription plan changes go through `PUT /billing/subscriptions/plan`
  (`subscription-lifecycle.md` §3.7 gap 2).
- **S7** (verbatim, L1) "No construyas UI para pending_plan_id/scheduled_plan_id: no están expuestos
  (ver sección 3.7 del doc de lifecycle)." — also excludes `pending_since`, `scheduled_effective_at`,
  `next_billing_date`, `metadata` (`billing-subscriptions.md` §2, `subscription-lifecycle.md` §3.7 gap 3).
- **S8** (verbatim, L1) "F4 UX de gates y cuotas" — 403 upgrade wall (list/detail show an explained
  empty state, not an empty list), 409 toast with upgrade path, `quota_warnings` rendering, and gate
  UI driven by the tenant payload + subscription state (`quota-and-feature-gates.md` §8.3-8.6).
- **S9** (verbatim, L1) "F5 verificación (build, lint, tests y prueba manual contra la API local)."
  and "Verificá con los comandos del repo (npm run build / lint / test) y con el navegador contra la
  API local."
- **S10** (verbatim, L1) "Si un contrato no coincide con el código o una respuesta real, reportalo
  antes de inventar comportamiento." and "Commits en unidades revisables, sin push hasta que yo lo
  pida."
- **S11** (verbatim, L1) "dónde viven hoy los errores (errors.utils.ts, notifyApiError,
  kyHttp.client.ts)" / "qué hooks no tienen onError" / "qué existe de billing (src/features/billling,
  payment.d.ts, plan.d.ts, sidebar)" / "rutas públicas actuales (solo /login) y dónde entran las
  pantallas de reset" / "alias de tsconfig y decisión sobre la carpeta billling vs billing" — the
  inventory below answers each point before any source edit.

## Contract notes (source of truth)

1. `password-reset-code.md` §3: public endpoints, 6-digit code `^\d{6}$`, 30 min TTL, single use,
   5 attempts, neutral response. Confirm failures and same-password return 422 `validation_error`
   with `error.message` set and `details: []`. 429 from slowapi. §8 gives the screen rules.
2. `quota-and-feature-gates.md` §3-§5: 403 `plan_required_error` (`details` may hold
   `{field: "plan_type", message: "actual: free, requerido: pro"}`, or `details: []` with message
   `"Esta funcionalidad requiere un plan superior"`); 409 `quota_exceeded_error` with
   `details: []`; feature matrix FREE/PRO/ENTERPRISE; quotas `animals` 50/100/-1, `users` 2/10/-1;
   no quota headers and no new plan/limits endpoints (existing `GET /auth/users/me/tenant` carries
   `plan`, `features`, `quotas`). §8 lists the frontend steps.
3. `billing-subscriptions.md` §2: `PUT /billing/subscriptions/plan` (OWNER), `POST
   /billing/subscriptions` (OWNER), `GET /billing/subscriptions` (any role), `GET
   /billing/subscriptions/{id}` (any role), `POST /billing/subscriptions/{id}/cancel` (OWNER),
   `POST /billing/subscriptions/{id}/payment-method` (OWNER), `GET /billing/payments` (ADMIN,
   cursor page), `/webhooks` CRUD (ADMIN). `SubscriptionSchema` fields: `id, tenant_id, plan_id,
   status, current_period_start, current_period_end, trial_end, canceled_at, billing_date,
   gateway_card_id, gateway_subscription_id`. `PlanChangeResponseSchema`: `{subscription,
   checkout_url, quota_warnings[{resource, current_usage, limit}]}`. `PaymentSchema`:
   `id, status, amount, currency, description, payment_method, paid_at, created_at`.
4. `subscription-lifecycle.md` §2-§3: gates accept `trial` until `trial_end` and `active` until
   `current_period_end`; `pending`, `past_due`, `paused`, `canceled`, `expired` do not. Upgrades are
   payment-governed (PUT returns `checkout_url`), downgrades are calendar-governed (applied at
   `current_period_end`, PUT returns `checkout_url: null` + `quota_warnings`), cancel is immediate.
   Nightly batches run 03:00/04:00/04:30 UTC.
5. §3.7 gaps: cancel does not clear a scheduled downgrade; `POST /billing/subscriptions` does not set
   `plan_id`; pending/scheduled fields are not exposed.

## Inventory findings (read-only, base commit `1f88c12`)

- **Errors**: `src/features/shared/utils/errors.utils.ts` — `getApiErrorMessage` (:18) returns the
  backend message only when `success === false` and `details` is empty (:20-24), so the 403
  `plan_required_error` with its `plan_type` detail is currently suppressed; `notifyApiError` (:37)
  toasts only a truthy message. `code` is never read. `kyHttp.client.ts` (:20-47) wraps any error
  into `StandardErrorResponseSchema` (unknown code `UNKNOWN_ERROR`, hardcoded Spanish fallback on
  unparsable bodies); 401 refresh/retry lives at :62-146. `ErrorPayloadSchema.code` is `string`.
  No global mutation `onError` (`reactQuery.lib.ts` sets only query defaults). Two divergent
  handlers: `downloadReport.hook.ts:30-34` (inline, does not suppress) and `protocolsModal.tsx:56`
  (`toast.error(err.error?.message!)` bypassing the helper).
- **Hooks without `onError`** (mutations only; queries have none by convention): `useAnimal` update
  (`cattle/hooks/animal/animal.hook.ts:26`), `animalProtocol` update and delete
  (`animalProtocol.hook.ts:22,33`), `animalType` create and update (`animalType.hook.ts:13,20`),
  `useSupply` update (`finance/hooks/supply/supply.hook.ts:25`). All other mutations already call
  `notifyApiError`.
- **Billing today**: `src/features/billling/` (triple-l typo) holds only
  `schemas/output/plan.d.ts`, imported relatively by `auth/schemas/output/user.d.ts:1` and used by
  `layers/layout/components/sidebar/index.tsx:39` (`plan_type === "free"`). `plan.d.ts` references an
  undefined `UUID` type. `finance/schemas/output/payment.d.ts` is type-only with zero importers.
  `sideBarPromo.tsx:4-18` renders a dead "Suscribirse" button with no handler. No service, hook,
  route, or alias exists for billing. Decision: rename to `src/features/billing/`, update the one
  relative import, add `@billing/*` to `tsconfig.app.json` and `vite.config.ts` (matches the ten
  existing aliases).
- **Routing**: `src/features/router.tsx:17-47`; public branch is `<GuestedRoute>` containing only
  `login` (`auth/routers/public.router.tsx:7-12`). Reset screens enter there as `forgot-password`
  and `reset-password`. `ProtectedRoute` redirects role failures to an undefined `/unauthorized`;
  post-login always lands on `/` (`auth.hook.ts:19-22` ignores `state.from`).
- **Aliases/config**: `@components, @hooks, @lib, @utils, @assets, @auth, @analytics, @cattle,
  @finance, @reports, @shared` in both configs; no `@billing`. `VITE_API_URL` is read at
  `kyHttp.client.ts:15`; the `.env` file exists but was not read (safety policy), so the local API
  URL is confirmed at manual-test time. Forms: react-hook-form + zod via `useFormHook`; toasts via
  sonner (`useToast`); cursor pagination components exist in `features/shared`.
- **Reported contract mismatches** (before inventing behavior):
  1. `POST /billing/subscriptions` requires `card_token_id` from MercadoPago.js CardForm, but no
     MercadoPago public key is documented in the frontend repo or the contract docs. Proposal:
     read `VITE_MP_PUBLIC_KEY`; when absent, disable activation with an explicit "pago no
     configurado" state and report it. No fake tokenization.
  2. No plan catalog endpoint exists: the tenant payload exposes only the current plan
     (`plan_type`, `price_monthly`, `price_yearly`, `features`, `quotas`). Proposal: show plan types
     (`free | pro | enterprise`) without prices; never invent prices or feature tables.
  3. Gap 2 interacts with expired tenants: `POST /billing/subscriptions` would charge without
     updating `plan_id`. Proposal: activation is offered only for `trial` (same plan) and `canceled`
     (same plan, `plan_id` preserved); `expired` shows a blocking notice citing the gap, no switch.

## Tasks

### F1 — Foundations (403/409 + subscription/plan state)

- **T1** S2 — Error layer: add an `ApiErrorCode` union and guards (`isPlanRequiredError`,
  `isQuotaExceededError`, `isFieldValidationError`); change `getApiErrorMessage` so `details` only
  suppresses `validation_error`; keep fallback behavior; update `tests/errors.utils.test.ts` with
  the new rule. · Route: inline · Commit: f303ee3 · DONE (L3)
- **T2** S1,S11 — Billing foundation: rename `src/features/billling` to `src/features/billing`,
  update `auth/schemas/output/user.d.ts`, add `@billing/*` to `tsconfig.app.json` and
  `vite.config.ts`, fix `plan.d.ts` (`UUID`, parameterized arrays). · Route: inline · Commit: ffa8adc · DONE (L3)
- **T3** S3,S7 — Subscription read layer: `subscription.d.ts`, `planChange.d.ts`, `payment.d.ts`
  under `features/billing/schemas/output`, service (`GET /billing/subscriptions`,
  `GET /billing/subscriptions/{id}`), query keys, `useSubscriptions`/`useSubscription`, and a
  derived `useSubscriptionState` (subscription, status, entitled, expired); plan_type and role
  flags belong to the gate state hook added in F4/T15. · Route: inline ·
  Commit: 5ee77fd + L4 follow-up · DONE (L4)
- **T4** S3 — Gate state helpers over the tenant payload (`plan_type`, `features`, `quotas`)
  combined with subscription state, with tests for entitlement per status (trial/active true;
  pending/past_due/paused/canceled/expired false). · Route: inline · Commit: 5ee77fd · DONE (L3)

### F2 — Password reset

- **T5** S4 — Auth constants, request/confirm schemas, service, `useRequestPasswordReset` and
  `useConfirmPasswordReset`; map 422 confirm `message`, 429 and field details. · Route: inline ·
  Commit: 97ed8f4 · DONE (L6)
- **T6** S4 — Public screens `/forgot-password` and `/reset-password` under `<GuestedRoute>`, link
  from login, neutral message, `inputMode="numeric"` code kept as a string, password + confirmation
  (8-50), resend action with invalidation note, 5-attempt note, no pre-submit on Enter from the code
  field, clear query cache and redirect to `/login` on success. · Route: inline · Commit: e6ccc41 ·
  DONE (L6)
- **T7** S4 — Tests: code/password validation, 422 message surfacing, 429 handling, field details
  mapping. · Route: inline · Commit: 07dccdf · DONE (L6)

### F3 — Billing

- **T8** S5,S6 — Activation: `POST /billing/subscriptions {plan_type, card_token_id}` with
  MercadoPago.js CardForm (`VITE_MP_PUBLIC_KEY`); trial→active and canceled→reactivate on the same
  plan only; block plan switching through POST (gap 2); `expired` shows the gap notice. · Route:
  inline · Commit: 339be9e, 8c4df4e · DONE (L7)
- **T9** S5,S6,S7 — Plan change: `PUT /billing/subscriptions/plan {plan_type}` OWNER-only; upgrade
  redirects to `checkout_url`; downgrade renders `quota_warnings`; same plan is a no-op; refetch
  after return; no pending/scheduled rendering. · Route: inline · Commit: 339be9e, 8c4df4e ·
  DONE (L7)
- **T10** S5 — Cancel: `POST /billing/subscriptions/{id}/cancel` OWNER-only with a confirmation
  stating immediate gate loss; idempotent 200; refetch. · Route: inline · Commit: 339be9e, 8c4df4e ·
  DONE (L7)
- **T11** S5 — Payment method: `POST /billing/subscriptions/{id}/payment-method {card_token_id}`
  OWNER-only via CardForm. · Route: inline · Commit: 339be9e, 8c4df4e · DONE (L7)
- **T12** S5 — Payments: `GET /billing/payments` cursor pagination, ADMIN+ route, split
  `payment_method` on `|`. · Route: inline · Commit: 339be9e, 8c4df4e · DONE (L7)
- **T13** S5 — (optional, deferrable) Webhooks CRUD `/webhooks` ADMIN+; `204` delete;
  `WebhookUpdate` omits `url` to preserve it; plain `detail` 403 shape. · Route: inline · Commit:
  none · DEFERRED (optional; no UI requirement prioritized in this migration)

### F4 — Gate and quota UX

- **T14** S2,S8 — Central 403/409 handling: `plan_required_error` → upgrade wall (never the form
  mapper); `quota_exceeded_error` → toast with message plus upgrade path; add the missing
  `onError` to the five mutation hooks listed in the inventory; align `downloadReport` and
  `protocolsModal` with the shared helper. · Route: inline · Commit: e01c488 · DONE (L8)
- **T15** S3,S8 — Gate-driven UI: list/detail 403 → explained empty state (not an empty list);
  sidebar promo wired to billing; quota usage from the tenant payload. · Route: inline · Commit:
  977993d · DONE (L8) — tenant payload exposes only plan features/quotas limits, no current
  usage (usage appears only in `quota_warnings`, T16)
- **T16** S8 — Render `quota_warnings` (`resource`, `current_usage`, `limit`) from plan-change
  responses. · Route: inline · Commit: 8c4df4e · DONE (L7)

### F5 — Verification

- **T17** S9 — Run `npm run build`, `npm run lint`, `npm run test`; fix failures within limits;
  record counts. · Route: inline · DONE (L9)
- **T18** S9 — Manual browser verification against the local API (reset request/confirm, gates
  403/409, billing reads and plan change; activation only if `VITE_MP_PUBLIC_KEY` is provided);
  record evidence. · Route: inline · DONE (L10)
- **T19** S10 — Contract mismatches reported before inventing behavior (MP public key, plan
  catalog, expired reactivation). · Route: inline · Commit: n/a · DONE (L2)

## Log

- **L1** (verbatim, 2026-12-19) "Vamos a implementar en el frontend los contratos backend que
  faltan.

  Repo: /home/franco/DEV/projects/el-rodeo/el-rodeo-web
  Fuente de verdad (solo lectura, repo hermano):
  /home/franco/DEV/projects/el-rodeo/el-rodeo-api/fronend_doc/

  Leé primero, en este orden:
  1. fronend_doc/README.md (qué exige cada documento de contrato)
  2. fronend_doc/migration-status.md (estado y filas post-Phase-8)
  3. fronend_doc/contracts/password-reset-code.md
  4. fronend_doc/contracts/quota-and-feature-gates.md
  5. fronend_doc/contracts/billing-subscriptions.md
  6. fronend_doc/contracts/subscription-lifecycle.md
  7. En este repo: odd/tasks/frontend-contract-migration-phase8.md (contexto y estilo ODD)

  Antes de escribir código, hacé un inventario read-only y proponeme el plan:
  - dónde viven hoy los errores (errors.utils.ts, notifyApiError, kyHttp.client.ts);
  - qué hooks no tienen onError;
  - qué existe de billing (src/features/billling, payment.d.ts, plan.d.ts, sidebar);
  - rutas públicas actuales (solo /login) y dónde entran las pantallas de reset;
  - alias de tsconfig y decisión sobre la carpeta billling vs billing.

  Después creá un documento ODD en odd/tasks/ con specs S# citando los documentos de la API,
  tareas T# y log, y dividí el trabajo en este orden:
  F1 fundaciones (403/409 + estado de suscripción/plan);
  F2 password reset;
  F3 billing (suscripción, activación, upgrade/downgrade, cancelación, pagos, webhooks opcional);
  F4 UX de gates y cuotas;
  F5 verificación (build, lint, tests y prueba manual contra la API local).

  Restricciones:
  - No modifiques el backend ni los documentos de fronend_doc.
  - No construyas UI para pending_plan_id/scheduled_plan_id: no están expuestos (ver sección 3.7
    del doc de lifecycle).
  - No uses POST /billing/subscriptions para cambiar de plan mientras siga el gap del backend (no
    actualiza plan_id); los upgrades de una suscripción activa van por PUT
    /billing/subscriptions/plan.
  - Si un contrato no coincide con el código o una respuesta real, reportalo antes de inventar
    comportamiento.
  - Verificá con los comandos del repo (npm run build / lint / test) y con el navegador contra la
    API local.
  - Commits en unidades revisables, sin push hasta que yo lo pida."
- **L2** (2026-12-19) Evidence: backend docs read in full (`README.md`, `migration-status.md`,
  four contracts) and repo inventory completed read-only at `1f88c12`. Three contract mismatches
  reported before coding: no MercadoPago public key documented for CardForm (`card_token_id`),
  no plan catalog endpoint (only current plan in tenant payload), and gap 2 blocks expired-tenant
  reactivation to a different plan. Branch `feat/post-phase8-contracts` created; no source edits
  yet. Feature document created with 19 tasks across F1-F5.
- **L3** (2026-12-19) F1 complete (T1-T4): `f303ee3` error layer (403/409 details no longer
  suppress the message; guards + tests), `ffa8adc` `billling`->`billing` rename + `@billing`
  alias + nullable `plan` + typed `MoneyVO`/features/quotas, `5ee77fd` subscription read layer,
  gate helpers and 17 tests. Checks: `tsc -b` ok, `npm run test` 78 passed, `npm run lint` 0
  errors (pre-existing warnings only). Slice boundary recorded: 833 authored lines across 4
  commits, past the ~400-line guidance; kept as 4 reviewable local slices, no push. Contract
  alignment checked against backend source: entitlement mirrors `is_feature_entitled` and
  `is_expired`; `plan` is nullable; `MoneyVO` typed `{amount: number, currency: string}` pending
  confirmation at manual test. `.env` access is blocked by the harness; the user was asked to
  add `VITE_MP_PUBLIC_KEY=` (blank) and will be reminded at T8.
- **L4** (2026-12-19) Independent verifier (`gentle-ai-verify`) for T1-T4 returned PASS on S1,
  S2, S3, S7 and S11, with three T3 gaps: `planChange.d.ts` missing, `payment.d.ts` still under
  finance, and `useSubscriptionState` missing `status`. Fixed in `92e240f` (plan change + payment
  schemas; payment moved to `billing/schemas/output`; `status` exposed) and `77a3fae` (tests for
  409 toast, 403 without details, exact period boundaries, trial date fallback and order
  independence). Checks after fixes: `tsc -b` ok, `npm run test` 83 passed, `npm run lint` 0
  errors. Slice boundary: 965 authored lines across 7 commits (past the ~400-line guidance); kept
  as local reviewable slices, no push.
- **L5** (2026-12-19) Native review attempt for the F1 slice: `inspect` stopped with
  `managed_assets_outdated` (no lineage created). Ran the offered `gentle-ai sync --agent pi`
  (no changes; assets already current), then the global RDD switch read `off`, so `assess`
  skipped native assessment (`rdd-off-assessment-skipped`) and no review is due. Recorded the
  backend 429 envelope detail: code `rate_limit_exceeded_error` with `details[field=rate_limit]`
  (`rate_limit_errors.py`), added to `API_ERROR_CODES` as `rateLimit`.
- **L6** (2026-12-20) F2 complete (T5-T7): `97ed8f4` constants/schemas/service/hooks,
  `e6ccc41` forgot/reset screens + public routes + login link, `07dccdf` 20 tests. Checks:
  `tsc -b` ok, `npm run test` 103 passed (10 files), `npm run lint` 0 errors, `git diff --check`
  clean. First worker run failed before edits on provider quota; relaunched after the reset and
  completed. Slice boundary: 1528 authored lines across 13 commits; local only, no push.
- **L7** (2026-12-20) F3 complete (T8-T12, T16): `339be9e` billing API/hooks/helpers + MercadoPago
  React SDK dependency (`@mercadopago/sdk-react` after clean pnpm 11 reinstall), `8c4df4e` `/billing`
  page + CardPayment brick + route, `ff15ce2` 22 tests. T13 webhooks deferred (optional). Payment
  `amount` widened to `string | number` to match the documented `"15000.00"` example. Checks:
  `tsc -b` ok, `npm run test` 125 passed (12 files), `npm run lint` exit 0 (pre-existing warnings),
  `git diff --check` clean. Card tokenization not executed in a browser yet (manual check pending in
  T18 with the configured key). Slice boundary: 3083 authored lines across 17 commits; local only,
  no push.
- **L8** (2026-12-20) F4 complete (T14-T15): `e01c488` shared gate error handling + mutation
  `onError`s + `downloadReport`/`protocolsModal`, `977993d` gate empty states + sidebar promo,
  `49e418b` tests. Checks: `tsc -b` ok, `npm run test` 148 passed (15 files), `npm run lint` exit 0,
  `git diff --check` clean. Contract fact: tenant payload has no current quota usage; only plan
  features and quota limits are exposed, so no usage was invented. Slice boundary: 4112 authored
  lines across 21 commits; local only, no push.
- **L9** (2026-12-20) F5 verification: T17 `npm run build` exit 0 (chunk-size warning only),
  `npm run lint` exit 0 (pre-existing warnings), `npx vitest run` 148 passed (15 files), `tsc -b`
  exit 0. T18 blocked by environment: local API not running (`http://localhost:8000` refused),
  Docker socket permission denied, no Postgres/Redis listening, and the in-app browser needs X11
  while this session is on Wayland (`gentle-browser` fails with `unsupported`). Manual browser
  verification remains pending once the local API stack is up and an X11 browser is available.
- **L10** (2026-12-22) T18 manual browser verification via Brave headless (CDP) against Vite
  `localhost:5173` and API `127.0.0.1:8000`: `/forgot-password` and `/reset-password` render with
  client validation (submit disabled until valid) and resend/5-attempt notes; unauthenticated
  `/billing` redirects to `/login`; owner login by DNI works; `/billing` shows PRO `trial`
  subscription, the MercadoPago CardPayment brick renders with `VITE_MP_PUBLIC_KEY` (MP iframes
  present), and cancel confirmation → status `canceled`; reports export returns 403
  `plan_required_error` and the dialog shows the gate wall with `Mejorar plan` and plan context;
  `POST /auth/password-reset/request` returns the neutral message. Not covered in browser: reset
  confirm with a real emailed code, activation payment completion, upgrade checkout redirect,
  409 quota toast (unit-tested only), payments with data. Test data left in dev DB: superadmin
  `99999998` / `T18Pass123!`, tenant `T18 Check` owner `99999997` / `T18Pass123!` (subscription
  canceled).
- **L11** (2026-12-22) Fixed console warning `Invalid DOM property stroke-width` reported on the
  billing screen: `src/features/shared/components/FieldLeavesBackground.tsx` used kebab-case SVG
  attributes (`stroke-width`, `stroke-linecap`, `stroke-linejoin`); changed to camelCase
  (`strokeWidth`, `strokeLinecap`, `strokeLinejoin`). Checks: `tsc -b` ok, 148 tests passed,
  `npm run lint` exit 0, `git diff --check` clean.
