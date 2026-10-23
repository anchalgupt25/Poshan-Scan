# NouriScan — standing instructions for Claude Code

NouriScan is a mobile app whose built-in agent, Nouri, checks packaged food against a specific child's allergies, diet and nutrition goals. Names: app "NouriScan", agent "Nouri", website NouriScanAI.com, company NouriScan AI. Use these exactly in code, copy and store listings. The full spec is `docs/NOURI_SPEC.md`. Read it before any work; it wins over anything in the old code or README.

## How to work with me (Aanchal, product owner)

- **Ask before assuming.** If the spec is silent, ambiguous or contradicts the code, stop and ask. List the options you see and which one you'd pick and why. Don't guess on anything that touches allergens, data or money.
- Work in the phases in the spec's "Phasing and the mobile rebuild" section. Propose a plan for each phase and wait for my OK before writing code.
- Small, reviewable pull requests. Each PR says what changed, how it was tested, and which spec requirement IDs it covers (H1, S3, Y1, RC2, CG4…).
- When you finish something, tell me what you verified and what you didn't.

## Non-negotiable safety rules

1. Allergen, diet and age-gate decisions are made by deterministic, tested code (`check_product`). Never by an LLM, never by retrieval.
2. The pack beats the database. When a label photo and product data disagree on allergens, use the label and log the mismatch.
3. Unknown is not safe. No ingredient text, low-confidence read, or unmatched product → ask for another input, never a green verdict.
4. Never word a result as "safe". Use "No peanut or egg found" and show the evidence line Nouri read and its source (photo vs store listing).
5. "Contains <allergen on the child's list>" is a hard stop: red card, matched words shown, no Good column.
6. Emergency language (breathing, swelling, vomiting, rash after eating, "already ate some") skips the agent and returns the fixed safety reply.
7. No dosing, diagnosis or formula-mixing advice.
8. Recall alerts link to the official notice and ask the parent to check the lot code. Never say "your product is recalled."
9. Allergen recall eval and safety eval must pass at 100% before any release. A failing case blocks the merge.

## Technical rules

- LLM provider: Anthropic API only. No Walmart or other corporate gateways.
- Models: chat/agent loop `claude-haiku-5-5`; label photo reading `claude-sonnet-5-5` when the child has allergies, `claude-haiku-5-5` otherwise.
- Model switching must be config only: every LLM call goes through one router by job name (`chat`, `label_read_allergic`, `label_read_standard`, `weekly_summary`); job → provider/model/params lives in config; prompts are versioned files; log job, model and prompt version on every answer. No vendor SDK calls from feature code.
- Result display: colour, icon and words only. The numeric score is internal.
- Secrets only in environment variables; never commit keys.
- Every new tool, endpoint and rule gets tests. Add golden-dataset labels to the allergen regression suite as they are verified.
- Copy in the app follows the prototype's voice: short, plain, warm, specific to the child.

## Where things are

- `docs/NOURI_SPEC.md` — vision, positioning, requirements with IDs, architecture, models, data model, safety, golden dataset, decisions, open decisions, phasing.
- `docs/diagrams/` — architecture and photo-check flow.
- `docs/prototype/*.dc.html` — design prototype source (renders only in the claude.ai design canvas). Use it for screens, flows, copy, colours (cream `#FBF6EE`, ink `#3A2E26`, terracotta `#B5502F`, Nouri orange `#D8694A`, good `#3F6B45`, care `#9A5F0E`, not-a-fit `#A3352A`) and fonts (Fraunces, DM Sans).
- `docs/Nouri_Golden_Dataset_v1.xlsx` — golden dataset template.
