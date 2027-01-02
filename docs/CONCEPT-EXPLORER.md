# Concept Explorer & Multi-model AI

## User workflow

1. Open an existing saved mind map and select a concept on the canvas or in the Concept selector.
2. Use Collapse branch / Expand branch to navigate a large map. Focus branch isolates a concept and its descendants; Show all restores the full view.
   These view-only actions never mutate the persisted graph.
3. Choose Explore concept. The service returns a contextual explanation, practical example and up to five new child concepts.
4. Select useful children and add them. The editor automatically lays out the updated map. Save graph persists the additions using the original optimistic-lock version.
5. To explore a newly added child, save first. Existing node notes and quizzes remain available.
   The explanation preview is transient; the existing study-notes feature creates a persistent note.

## Routing and launch configuration

- Auto mode prefers Gemini Flash (`gemini-3.8-flash`) if a Gemini API key is configured. Otherwise it uses the existing Groq model.
- Flash/Groq support structured output; application validation still checks the results.
- With fallback enabled, the router tries a configured alternate Flash/Groq provider after a provider failure. It never upgrades to paid Pro on failure.
- Set `GEMINI_PRO_ENABLED=true` only if the deployment owner accepts paid API consumption. In Auto, Pro is then preferred for concept exploration only. Explicitly selecting `AI_PROVIDER=gemini-pro` requires enabling Pro.
- Set model IDs in server environment variables; model availability and quota depend on the specific AI Studio project. Verify the live API before using the deployment for a demo.
- Keep credentials server-side. Never commit keys. No database migration is needed for this feature.

Official references: [Gemini models](https://ai.google.dev/gemini-api/docs/models), [pricing](https://ai.google.dev/gemini-api/docs/pricing).

## Security and test scope

Expansion preview uses authenticated ownership, validates node membership and expected graph version, and is covered by the production AI request limiter. It does not write to the database.
Generated suggestions are bounded and duplicate concepts are discarded. The editor preserves existing nodes and IDs when saving, and the existing graph-save conflict behavior remains in place.
The added backend unit tests exercise provider request construction, Markdown normalization, routing/fallback, ownership, version conflicts and invalid generated output. The new Playwright suite uses intercepted responses to test collapse, selection, add/save and retry; live AI quality, quota and deployment verification are separate checks.
