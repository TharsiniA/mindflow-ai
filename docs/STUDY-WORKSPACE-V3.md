# Study workspace v3

## Features
- Account security: signed-in password changes plus optional email recovery. The new login link checks delivery configuration and does not falsely claim emails have been sent when it is disabled. Recovery uses a 256-bit random token, SHA-256 storage, 20-minute expiration, single use, per-address/global bounds and per-account cooldown. The lookup and delivery happen in a bounded background queue to avoid exposing whether an account exists. Password changes invalidate previous JWT sessions.
- Flashcards: generate 5–12 validated and distinct question/answer cards on a topic using the existing AI provider router. Decks are stored per authenticated user; review progress is session-only.
- Study Assistant: lexical retrieval-augmented generation (RAG) across at most 50 recently updated notes belonging to the signed-in user. Rank overlapping bounded excerpts, pass at most four to the provider only when the user consents, require known source IDs, and return navigable note links. This is not embedding/vector search or a guarantee of factual correctness.
- Dashboard: personalized next-step recommendations based on actual learning metrics, new tool navigation, and direct links to recent resources.

## Production configuration
The existing Gemini Flash-Lite / Groq configuration is unchanged. Do not enable paid AI services. The additional endpoints share the existing per-account AI generation limit.

Password delivery is *disabled* unless the backend has:
- `RESEND_API_KEY` – a sending-only key from the verified mail provider account
- `PASSWORD_RESET_FROM` – authorized sender identity, e.g. `MindFlow AI <support@YOUR_VERIFIED_DOMAIN>`
- `PASSWORD_RESET_FRONTEND_URL` – trusted frontend origin (production defaults to the existing Vercel URL)

Use only a verified sender/domain and a synthetic test mailbox for delivery verification. Keep the API key in Render environment variables. Do not log tokens, expose tokens from API responses, or enable real delivery until sender verification is complete. No additional paid service is required for the software itself; email provider usage limits may apply. Local recovery is optional. Authenticated password changes work without an email provider.

The additive database migrations V3 and V4 must be applied before production Hibernate validation. Production already enables Flyway. No existing records are deleted.

## Test scope
Backend integration tests cover session revocation, expiry, single-use, unavailable email config, ownership isolation, generation validation and citation validation. Browser regression tests check the recovery screen, dashboard recommendations, flashcard interactions and the no-notes assistant state. Production email delivery requires separate configuration and verification. Use only new QA records for testing.

## Further advanced work
PDF ingestion, chunked document storage, semantic vector retrieval and persistent spaced-repetition scheduling are separate increments; the present release is deliberately bounded for free hosting.
