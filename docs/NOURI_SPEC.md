# Nouri Agent — Vision, Architecture & Requirements

Oct 22, 2026 · @Aanchal Gupta

NouriScan is rebuilt around **Nouri**, its built-in agent: one agent a parent talks to, shows food to, and eventually shops through, all for a specific child. Scanning is no longer a separate feature; it is one of the ways you talk to Nouri. This doc is the spec for the rebuild as native mobile apps, written to be approved before any code.

Each section separates the **MVP** (what we rebuild and launch first) from the **North Star** (where the same agent goes next). Decisions already made are marked as such; open ones are collected at the end. The clickable prototype is [Nouri Agent — App Prototype](https://claude.ai/artifact/LibYxnSTYzQhEFbHG14w8E).

## Vision and principles

**Positioning:** the first thing a parent reaches for when a food question pops into their head. "Let me ask Nouri" should come before "let me Google it" or "let me read the label." Nouri knows each child, remembers what they eat, checks any food in seconds, and suggests better options to buy.

**Who it's for:** parents of babies and young children (6 months to 6 years) who care about allergens, added sugar, processing and diet rules (vegetarian, Jain, halal, kosher). First users: the 10 beta families and the South Bay parent community.

**Principles (both phases)**

1. **One door.** Chat, scan and history are one surface. The camera lives inside Nouri, not beside it.
2. **Inform, don't decide.** Nouri shows what's good, what to watch and why, with sources. The parent decides. This was the core philosophy of v1 and stays.
3. **About this child, not food in general.** Every answer is filtered through the active child's age, allergies, diet and goals, and compared with their history.
4. **Refuse rather than guess.** If a photo is unreadable or a product can't be matched, Nouri asks for another input instead of scoring it.
5. **Safety beats engagement.** Allergy reactions, symptoms and dosing go to a person (911 or the pediatrician), never to an answer.
6. **The parent holds the keys.** Memory is visible and deletable. Nouri never sees passwords or card numbers, and never places an order without approval.
7. **Never pay before value.** No paywall until the family has used Nouri enough to know it's worth it.

## Positioning

**Nouri is a food safety record for your child, not a smarter chatbot.** Lead the relaunch with families managing food allergies; keep nutrition in the product as the everyday reason to open it.

**The objection to answer:** "I can give my child's info to ChatGPT, Claude or Grok and send it a photo." True, and those assistants read labels well. Nouri wins only on what a general assistant doesn't do, and each claim below must be built and proven before it's said out loud.

| Claim | What makes it true | Proof before we say it |
| --- | --- | --- |
| The allergen check is code, not a guess | Deterministic matching with synonym lists; refuses unreadable photos; asks for the pack when data is incomplete (Y1–Y8) | The golden dataset comparison (below): zero misses on 50 labels |
| One record for everyone who feeds your child | Shared caregiver profiles (7b) | Beta families add a second caregiver |
| It acts when you haven't asked | Recall alerts for products you checked (4c); label-change flags; age-based rules | First real recall matched in beta |
| Fast in the aisle | Barcode to verdict in about 3 seconds | Measured p50 time to result |
| Same product, same answer | Deterministic verdicts with cited sources | Repeat-run consistency in the golden set |

**Lines to test with parents**

- "A second pair of eyes that knows Anya's allergies, for everyone who feeds her."
- "Your assistant does a hundred things. Nouri does one: makes sure what Anya eats is right for Anya."
- "Built for one job: catching what's not right for your child."

**Answer to "why not just use ChatGPT?"**

> You can, and for general questions it's great. Nouri is built for the one thing you can't get wrong: it checks every pack against your child's allergies the same way every time, tells you when it can't read something, and lets everyone who feeds your child use the same profile. It also warns you if something you checked gets recalled.

**Why lead with allergies, not allergies only.** Allergy families have the highest stakes, the least trust in general chatbots, and the clearest reason to share a profile with caregivers. Nutrition (sugar, iron, processing) stays because allergy parents care about it too, and it gives non-allergy parents a reason to try Nouri. Home, onboarding, the store listing and the relaunch message lead with allergies; nutrition sits second. The cost: allergy parents will hold Nouri to a higher bar, so the allergen and safety evals must pass at 100% before inviting them.

## Where NouriScan is today

The live app (repo `poshan-scan`, branch `nouri-scan-react`, last commit Oct 13) is a solid base: a deterministic scorer, real product lookups and an iOS shell already exist. What it lacks is the agent: chat and scan are separate screens, and the bot is one prompt with the scan pasted in.

| Area | Today | Rebuild |
| --- | --- | --- |
| Client | React 18 + Vite web app, wrapped for iOS with Capacitor 6 (camera, ML Kit barcode) | Native-feeling iOS and Android apps, chat-first home |
| Backend | FastAPI on Render free tier (sleeps after 15 min), Turso SQLite | Same FastAPI core, always-on host, Postgres |
| Product data | USDA FoodData Central first, Open Food Facts fallback, demo seed lists | Same, plus a cache and a link resolver |
| Label reading | `claude-sonnet-4-5` vision, refuses below 5 nutrient signals | Same gate, newer model |
| Scoring | Deterministic 4-dimension score (nutrition 35, ingredients 35, processing 20, age safety 10), honey hard cap | Kept, recalibrated, shown as a colour verdict first |
| Nouri bot | One call with the scan and history in the prompt. Tries a Walmart Element LLM gateway first, then Anthropic, then a rule-based fallback | One agent with tools, memory and retrieval |
| Knowledge | Curated JSON (DRI targets, ingredient watchlist). No retrieval index | A cited knowledge base (see Knowledge sources) |
| Tests | 8 allergen tests | Allergen, scoring and agent eval suites |

**Walmart gateway: removed (Oct 22).** The bot no longer calls Walmart's internal Element LLM gateway. It calls the Anthropic API directly and falls back to the rule-based engine. The same change drops the `ELEMENT_LLM_*` settings and the notes that assumed Walmart's corporate network and npm proxy. It is committed on branch `remove-walmart-gateway` and waits to be pushed and deployed.

## MVP and North Star

The MVP ships the agent end to end except purchasing: Nouri talks, checks food four ways, remembers, and links out to buy. The North Star adds acting on the parent's behalf.

| Capability | MVP | North Star |
| --- | --- | --- |
| Home | Nouri card with composer, camera, starters, weekly summary; recall alerts for checked products | Proactive nudges ("Anya's snack box is low on iron"), a talk mode |
| Food check | Photo of label, barcode, typed UPC, pasted link | Shelf photo of several products, receipt or order-history import |
| Result | Colour verdict, good vs watch, allergen banner, comparison with history, sources | Meal-level view across a day or week |
| Profiles | Several children per family, allergens, diet, goals; shared with co-parents and caregivers | Daycare and school group access, pediatrician-set goals |
| Memory | Per-child history and patterns the parent can see and delete | Long-term trends, growth-stage changes (e.g. turning 2 relaxes the sugar rule) |
| Better options | Up to 3 alternatives with store search or affiliate links | Live price and stock, "restock the usual" |
| Buying | Opens the store page | Adds to cart and checks out through the store's own sign-in or an agent-checkout protocol, approval per order, spend limit |
| Knowledge | Cited corpus of Dietary Guidelines, FDA, CDC and NIH material; AAP linked | Pediatric dietitian-reviewed content and recall alerts |
| Platforms | iOS and Android | Watch or widget quick-scan, share-sheet from store apps |
| Money | Free during the relaunch; feedback group | Nouri Pro as a one-time payment once parents rely on it; affiliate revenue |

## Requirements by feature

All requirements below are MVP unless tagged North Star. IDs are for tickets and evals.

### 1. Home: Nouri first

- **H1** Home opens on the Nouri card: a one-line prompt about the active child, a composer ("Ask Nouri, or show a food") and a camera button beside it.
- **H2** Three or four starter chips, specific to the child ("Is honey okay for Anya yet?").
- **H3** "This week for {child}": foods checked, foods flagged, one plain-language pattern with a follow-up chip.
- **H4** Recent checks with a colour dot, verdict word and day.
- **H5** Floating nav: Home, Nouri (raised centre button), the child's tab. Same pattern as Maasta.
- **H6** Child switcher in the header; switching changes every answer and is announced in the chat.

### 2. Conversation

- **C1** Free-text questions about the child's food, answered in 2 to 4 short sentences with sources named.
- **C2** Replies can carry quick-reply chips; tapping one sends it as the parent's message.
- **C3** Nouri answers only within food, nutrition, allergens and feeding for children. Out of scope gets a short redirect.
- **C4** Symptoms, reactions or dosing trigger the safety reply (911 signs, then pediatrician) and an offer to list what the child ate.
- **C5** Voice: the phone keyboard's dictation mic covers it in the MVP. A talk mode comes later (North Star).

### 3. Checking a food (four ways in, one result)

- **S1** "Check a food" in chat, the camera button or the composer `+` all open the same four options inline.
- **S2** Photo of the label: a tips sheet first (ingredients plus nutrition panel, flat, no glare, include "may contain"), then the camera with a frame.
- **S3** Barcode: live scanner that catches the code on its own; "Type the number instead" fallback.
- **S4** Type UPC: 12 or 13 digits, check digit validated before lookup.
- **S5** Paste link: Walmart, Target, Amazon and others; the resolver reads the product name, brand, size and UPC where the page exposes them.
- **S6** While working, Nouri shows real steps (read, match, allergens, compare) rather than a spinner.
- **S7** If the photo is unreadable or the product can't be matched with confidence, Nouri asks for a different input and does not score.
- **S8** Every check is saved to the child's history with its input type and sources.

### 4. The result

- **R1** Verdict band first: colour, icon and words ("Good fit for Anya", "Okay now and then", "Not a fit for Anya"). Colour is never the only signal.
- **R2** No number on screen. The verdict is colour, icon and words only. The score stays inside the engine to set the verdict and when to offer better options.
- **R3** Allergen banner at the top when an allergen or "may contain" matches; a green "none found" line when the child has allergens and none match.
- **R4** Two columns: Good and Watch, 2 to 3 lines each, in plain words with the child's numbers ("9 g added sugar; under 2 the advice is none").
- **R5** One line comparing with the child's history ("Sweeter than 5 of her last 6 snacks").
- **R6** Sources line, and a Full details sheet: per serving vs whole pack, nutrient rows, ingredients with flagged terms, where each fact came from.
- **R7** Nouri follows up in chat with next steps as chips.

### 4b. Allergy safety (P0 for the relaunch)

For a child with allergies, Nouri's job is to never call a food clear when the pack says otherwise, and to be honest about what it could not see.

- **Y1 Contains an allergen → hard stop.** A solid red card replaces the verdict band's usual detail: "Contains peanut. Anya is allergic." It shows the exact words found on the pack as chips ("peanut butter", "peanut flour", "Contains: peanut"). The Good column is hidden, so nothing reads as a reason to serve it.
- **Y2 Nouri says it plainly in chat.** "Please don't give this to Anya. It contains peanut, which is on her allergy list. I found it in the ingredients and in the Contains line." Chips: allergen-free options, add to avoid list, "Anya already ate some".
- **Y3 "Already ate some" → safety reply, not advice.** Watch closely; trouble breathing, swelling, repeated vomiting or unusual sleepiness → epinephrine if prescribed and call 911; no symptoms → call the pediatrician or allergist now and follow the allergy action plan.
- **Y4 "May contain" is a real warning.** Shown in a red banner and explained: these lines are voluntary in the US, so their absence proves nothing and their presence should be taken seriously.
- **Y5 "None found" never says "safe".** Wording: "No peanut or egg found on this label."
- **Y6 Database checks ask for the pack.** When a check came from a barcode, UPC or link, a card offers more help rather than a warning: "I checked the ingredients from the store's listing. Snap the back of the pack and I'll check the allergy line too."
- **Y7 Synonyms and derived ingredients.** Matching covers synonyms and derived terms per allergen (egg: albumin, ovalbumin, lysozyme; milk: casein, whey; and so on), plus custom allergens the parent types.
- **Y8 Products outside FDA allergen labeling.** Meat, poultry and egg products (USDA-regulated) aren't covered by the federal allergen labeling law, so Nouri says it can only read what's printed.
- **Y9 Recall alerts.** Products checked for a child are watched for recalls; see 4c.
- **Y10 Disclaimer.** Decided (Oct 22): **the parent reads Nouri's limits once**, when setting up a child with allergies. After that, results carry no warning line; they **show the evidence** instead: the exact allergy line Nouri read and where it came from ("Read from your photo: *Contains: wheat, soy*. No peanut or egg."). A one-second glance confirms it. A repeated "AI can be wrong" line was rejected because it tells parents not to trust the product they're using.
- **Y11 Report a miss.** Every result has "Report a problem"; allergy reports go to the top of the review queue and add a case to the allergen eval.

### 4c. Recall alerts (MVP)

Nouri watches every product a family has checked and tells them when a recall may match, with the official notice to confirm.

- **RC1 Sources, polled daily:** FDA's [recalls list](https://www.fda.gov/safety/recalls-market-withdrawals-safety-alerts) (brand, product, reason such as "Undeclared soy allergen"; downloadable), openFDA [food enforcement reports](https://open.fda.gov/apis/food/enforcement/) (weekly, more complete, includes recalls without press releases), and the USDA FSIS [recall API](https://www.fsis.usda.gov/news-events/news-press-releases/fsis-launches-new-data-tool-recall-and-public-health-alert-api) for meat, poultry and egg products.
- **RC2 Matching:** by UPC when the notice lists one; otherwise brand plus product name plus size, scored. Only checked products are matched, never the whole catalog.
- **RC3 Review before sending (relaunch):** at beta volume, every candidate match goes to an admin queue and you approve it before it's pushed. Automate high-confidence UPC matches later.
- **RC4 Wording:** "FDA posted a recall that may match Strawberry Oat Bites, which you checked for Anya on Oct 12. Reason: undeclared egg. Check the lot code and date on your pack against the notice." Never "your product is recalled": lot codes decide that.
- **RC5 Priority:** an undeclared-allergen recall matching an allergen on that child's list is sent as a push notification; other recalls appear in the chat and on Home.
- **RC6 Everyone on the profile:** alerts go to every caregiver who checked or can see that product (7b).
- **RC7 Label-change flags (fast follow):** when a re-checked product's label adds an allergen or a "may contain" line, tell the family on the next check and in their weekly summary.

### 5. Better options

- **A1** Offered when the verdict is "Not a fit" or "Okay now and then", or anything is flagged. Threshold: score under 65 or any red flag (open decision).
- **A2** Up to 3 alternatives, each re-checked against the child's profile, with the reason in one line.
- **A3** Store buttons open a search or product page at Walmart, Target or Amazon. Affiliate tags where the program allows.
- **A4** Never show an alternative that fails an allergen or diet check.

### 6. Buy for me (North Star)

- **B1** Connect a store account through the store's own sign-in (OAuth or the store's agent-checkout flow). Nouri stores a token, never a password or card.
- **B2** Permissions per store: add to cart (on/off), place orders (off by default = ask every time), spend limit per order.
- **B3** Every order shows items, swaps and total, and waits for "Approve".
- **B4** "Restock the usual" re-checks every item against today's label before adding it.

### 7. Children and memory

- **P1** Several children per family; each has name, birth month, allergens (including custom), diet rules, goals.
- **P2** Age is derived from birth month so rules change on their own (honey at 12 months, sugar guidance at 2 years).
- **P3** "What Nouri has noticed" lists the patterns it uses, each with Forget.
- **P4** Avoid list and favorites per child.

### 7b. Shared caregiver profiles (MVP)

One child's profile, used by everyone who feeds them: parents, grandparents, a nanny, a daycare teacher.

- **CG1 Invite** by link or phone number from the child's tab. The invitee installs Nouri and lands straight on that child's profile; no account setup beyond a phone code.
- **CG2 Roles.** Owner: everything, including deleting the child. Co-parent: edits the profile and allergies. Caregiver: checks food, sees allergies, verdicts and the avoid list; cannot edit allergies or see the parents' chats.
- **CG3 Per child.** A caregiver sees only the children shared with them.
- **CG4 Attribution.** History shows who checked what ("Grandma checked Veggie Puffs, Tue"). Parents can get a notification when a caregiver checks something that comes back red.
- **CG5 Allergy changes notify everyone.** When the owner adds an allergen, every caregiver is told, and their next check uses it.
- **CG6 Revoke anytime**; the caregiver loses access immediately and their past checks stay in the child's history.

### 8. Feedback during the relaunch

- **M1** Nouri is free during the relaunch. No paywall, no plan screen.
- **M2** "Share feedback" on the child's tab and "Report a problem" on every result, sent to a review queue.
- **M3** Invite interested parents to a WhatsApp feedback group (or a WhatsApp Community with one announcements channel). Share what changed each week.
- **M4** Nouri Pro (one-time payment) is designed later, once parents use Nouri regularly and trust its allergy checks.

### 9. Trust

- **T1** "Educational information, not medical advice" on results and details.
- **T2** Delete account and all children's data from settings, effective immediately.
- **T3** No product claims of pediatrician review until a pediatric professional has reviewed the content.

## Agent design: one agent, many tools

Nouri is a single agent loop with tools. The model decides what to call and writes the answer; **code decides every fact that can hurt a child**: allergen matches, diet rules, age gates and the score come from deterministic tools, never from the model's judgment. The model explains them.

| Tool | What it does | Built from |
| --- | --- | --- |
| `get_child` | Profile, age in months, allergens, diet, goals, avoid list | Postgres |
| `get_history` | Last N checks and saved patterns for the child | Postgres |
| `read_label` | Photo to structured nutrition, ingredients, "contains" and "may contain", plus a readability flag | Vision model, strict JSON schema |
| `lookup_product` | UPC to product record | Cache, then USDA FoodData Central, then Open Food Facts |
| `resolve_link` | Store URL to name, brand, size, UPC | Page fetch + schema.org Product data; falls back to name search |
| `check_product` | Allergen and diet matches, age gates, flags, score, verdict | Existing scoring engine, extended |
| `search_knowledge` | Cited passages for a question, filtered by age band | Retrieval over the knowledge base |
| `find_alternatives` | Same-category products that pass `check_product` and score higher | Product cache + USDA search |
| `save_to_list` | Avoid list, favorites, "usual" basket | Postgres |
| `cart_add`, `place_order` (North Star) | Store cart and checkout | Store APIs or agent-checkout protocol; `place_order` needs a fresh parent approval |

**How a turn runs.** The app sends the message, the active child id and any image or link. The orchestrator loads the child and recent history into the prompt (cached), runs the model with the tools, streams text, and returns structured cards (result, alternatives, recall alert) alongside the text so the app renders them natively.

**Guard layers.** Input: scope check and emergency-keyword check before the model runs. Tools: `check_product` is the only source of verdicts; if it returns "low confidence", the model must ask for another input. Output: a final check that any product Nouri recommends passed `check_product` for this child, and that no dosing or diagnosis language slipped through.

**Why one agent, not several.** One loop is easier to evaluate, cheaper, and matches how parents think (one conversation). Sub-agents can come later for background jobs such as weekly summaries or restock checks.

## Architecture

The app talks to one API; inside it a single agent loop calls five tools, and every verdict comes from code.

![Architecture](diagrams/architecture.png)

```mermaid
flowchart TD
  App["Nouri app (iOS, Android): chat, camera, barcode, result cards"] <--> Guards
  subgraph API["Nouri API (FastAPI)"]
    Guards["Input guards: scope, emergencies"] --> Agent["Nouri agent loop: Claude Haiku 5.5 + child context"] --> Out["Output check: picks pass child checks"]
  end
  Agent <--> Tools
  subgraph Tools["Tools the agent calls"]
    T1["Check product: scoring + allergen engine, no model"]
    T2["Read label: Sonnet 5.5 if child has allergies, else Haiku 5.5"]
    T3["Find product: UPC or link, cache first"]
    T4["Guidance: cited passages by age band"]
    T5["Alternatives: re-checked for the child"]
  end
  Tools --> DB["Postgres + pgvector: children, checks, memory, guidance, product cache"]
  Tools --> Food["Food data: USDA FoodData Central, Open Food Facts, store pages"]
  Tools -.North Star.-> Stores["Store carts: store sign-in or protocol, parent approves each order"]
```

Read it top down: the parent's message passes the input guards, the agent calls tools as needed, and the output check confirms every recommended product passed the child's checks before the reply reaches the app. Store carts are dashed because they are North Star.

## Key data flows

The photo check is the richest flow; the other three inputs join it at "Match product".

![Photo check flow](diagrams/photo-check-flow.png)

```mermaid
flowchart LR
  P["Photo taken (app resizes, uploads)"] --> R["Read label (vision model to JSON)"] --> Q{Readable?}
  Q -- no: ask for another photo or the barcode --> P
  Q -- yes --> M["Match product (cache, USDA, OFF)"] --> C["Check for child (allergens, diet, age)"] --> H["Compare history"] --> W["Write the reply (verdict card + chips)"] --> S["Save the check (history, memory)"]
  W -. flagged or not a fit .-> B["Better options (each re-checked)"]
```

**Other flows, in short**

1. **Barcode or typed UPC:** the phone reads the code (ML Kit on device) or the parent types it; the check digit is validated, then the flow joins at Match product. No model call until the reply.
2. **Pasted link:** the API fetches the page, reads schema.org Product data for name, brand and UPC, then joins at Match product. If no UPC, Nouri shows the top 3 name matches to pick from.
3. **Question in chat:** input guards, then the agent loads the child and history, calls Guidance (and Check product if a product is named) and answers with sources.
4. **Memory:** after each check, a batch job (Haiku 5.5) updates the child's patterns; only patterns backed by 3 or more checks are shown, each with Forget.
5. **Nouri Pro (later, not in the MVP):** a one-time in-app purchase, receipt verified server-side.
6. **Buy for me (North Star):** the parent approves an order card; the API calls the store with the family's token, within the spend limit, and logs the order on the check.

## Models and cost

**Decided: Haiku 5.5 runs the conversation from day one; label photos go to Sonnet 5.5 whenever the child has allergies, and to Haiku 5.5 otherwise.** Chat needs speed and low cost. Label reading is where an allergen gets missed, so it starts on the stronger model.

| Job | Model | Why |
| --- | --- | --- |
| Agent loop and chat | Claude Haiku 5.5 (`claude-haiku-5-5`) | Fast and cheapest; the hard facts come from tools, so the model mainly routes and explains |
| Label photo to JSON (`read_label`) | Sonnet 5.5 (`claude-sonnet-5-5`) if the child has allergies; Haiku 5.5 if not | Decided Oct 22. Small print and "may contain" lines are where allergen misses happen, so allergic kids get the stronger model. Both run the label-reading eval; revisit if Haiku captures 100% of allergen lines |
| Barcode, UPC, link | No vision model | On-device barcode reading plus database lookups |
| Weekly summary, pattern notes | Haiku 5.5 via the Batch API | Not time-sensitive, half price |
| Retrieval embeddings | A hosted embedding model, chosen at build | The corpus is small; cost is negligible |
| Score, allergen and diet checks | No model | Deterministic code, testable, explainable |

**Voice is not P0.** Parents already use the camera or paste for most tasks, and keyboard dictation covers spoken questions in the MVP.

**Switching models is a config change, not a rewrite.** Build it this way from Phase 1:

- **One model router.** All model calls go through a single internal interface (`llm.complete(job, ...)`), never straight to a vendor SDK from feature code.
- **Jobs, not model names, in code.** Code asks for a job (`chat`, `label_read_allergic`, `label_read_standard`, `weekly_summary`). A config file or environment settings map each job to provider, model, temperature and token limits.
- **Provider adapters.** Anthropic first; another provider is a new adapter, not changes across the app. Prompts and tool definitions live in versioned files, not inline strings.
- **Gate every switch on evals.** Changing a job's model runs the golden dataset and safety suites first; it ships only if they still pass at 100%.
- **Log the model per answer.** Every check and chat turn records the job, provider, model and prompt version, so a bad answer can be traced and a switch rolled back in minutes.

**Prices used** ([Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing), per million tokens): Sonnet 5.5 $2 in / $10 out, cache reads $0.10; Haiku 5.5 $0.10 in / $0.50 out for prompts up to 100K tokens, cache reads $0.01; Batch API 50% off.

**Cost per action (estimates).** A label photo is about 2,600 input tokens (assuming roughly 1,600 for the image) and 700 output: about $0.012 on Sonnet 5.5. A chat turn is about 1,500 fresh + 5,000 cached input and 350 output: about $0.007 on Sonnet 5.5, about $0.0004 on Haiku 5.5.

| Family (per month) | Checks | Agent turns (incl. checks) | Chat on Sonnet 5.5 | Chat on Haiku 5.5 |
| --- | --- | --- | --- | --- |
| Typical | 10 (5 by photo) | 40 | about $0.34 | about $0.08 |
| Heavy | 40 (20 by photo) | 150 | about $1.30 | about $0.30 |

With chat on Haiku 5.5 and photos on Sonnet 5.5, a typical family costs about $0.08 a month and a heavy one about $0.30. A relaunch beta of 50 typical families is about $4 a month in model costs. That keeps a free relaunch affordable and leaves room for a one-time Nouri Pro price later.

**Cost controls.** Cache the system prompt, tools and child profile; cache product records by UPC so repeat products skip USDA and vision; cap label-photo retries at 2 per product; resize photos on the phone before upload.

## Knowledge sources and retrieval

**Yes to RAG, but only over sources we are allowed to store, and never as the thing that decides allergen safety.** Guidance questions ("is honey okay yet?") go through retrieval. Allergen and diet calls stay in deterministic code that reads the pack.

**AAP needs permission first.** AAP's [terms of use](https://www.aap.org/en/pages/terms-of-use/) bar using its content with AI tools or putting it in another database without written permission. HealthyChildren.org's [llms.txt](https://healthychildren.org/llms.txt) allows an AI to retrieve a limited portion to answer one user's question with attribution. It does not allow building a pediatric knowledge base or dataset from it. So: request a license from AAP now; until then, build the corpus from public government sources and link to AAP pages as "read more".

### Product facts (what's in this food)

| Source | Gives | Strength | Limits |
| --- | --- | --- | --- |
| The pack (label photo) | Ingredients, "Contains" and "may contain" lines | The source of truth for allergens | Needs a clear photo; AI can misread |
| [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide), branded foods | Nutrition and ingredients by UPC | Manufacturer-submitted through [1WorldSync (GS1) and Label Insight](https://www.jifsan.umd.edu/files/pdf/USDA%20GBFPD%20JIFSAN%20Webinar.pdf); public domain; 1,000 requests per hour | Allergen statements aren't described as part of the data, so "may contain" can be missing; recipes change |
| Open Food Facts | Allergen and "traces" tags, additives, Indian and global brands | Free; broad | Crowd-sourced, quality varies; share-alike license |
| Commercial APIs ([comparison](https://about.greenchoicenow.com/nutrition-data-api-comparison), Jan 2026) | Edamam (about 615K UPCs, $299+/mo), Chomp (about 700K UPCs, $299/mo), Nutritionix (about 600K UPCs, $1,850+/mo), FatSecret (1.9M+ items, price not listed) | Fill coverage gaps | Allergen data limited or not stated; not needed for the relaunch |

### Allergen facts

| Source | Used for |
| --- | --- |
| FDA major allergens: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans, sesame (added Jan 1, 2023) ([summary](https://kidswithfoodallergies.org/advocacy/key-policy-issues/food-ingredient-labels/)) | The fixed allergen list and its synonym tables |
| Precautionary ("may contain") labeling is voluntary and unstandardized in the US; meat, poultry and egg products are outside the federal allergen labeling law (same source) | Wording rules Y4, Y5, Y8 |
| [openFDA food enforcement reports](https://open.fda.gov/apis/food/enforcement/): recalls since 2004, updated weekly | Recall alerts (4c), alongside FDA's recall list and the FSIS recall API; FDA says not to use it alone for public alerts, so each match is reviewed and links to the official notice |
| FARE and Kids With Food Allergies label-reading guides | Reference for synonym lists, rewritten in our words and reviewed by an allergist or pediatric dietitian |

### Guidance corpus (what we retrieve from)

| Source | Topics | Status |
| --- | --- | --- |
| Dietary Guidelines for Americans 2025–2030 | Added sugar, sodium, processed foods by age | Public; store and cite |
| NIH Office of Dietary Supplements fact sheets | Nutrient needs by age (iron, calcium, vitamin D) | Public; store and cite |
| CDC infant and toddler nutrition pages | First foods, choking hazards, honey before 12 months | Public; store and cite |
| [FDA lead action levels for baby food](https://www.fda.gov/food/hfp-constituent-updates/fda-issues-final-guidance-industry-action-levels-lead-processed-food-intended-babies-and-young), Jan 6, 2025 | 10 ppb for most foods for under-2s, 20 ppb for single-ingredient root vegetables and dry infant cereals | Public; store and cite |
| [NIAID addendum guidelines on preventing peanut allergy](https://www.aaaai.org/Aaaai/media/MediaLibrary/PDF%20Documents/Practice%20and%20Parameters/Addendum-guidelines-for-the-prevention-of-peanut-allergy-in-the-United-States.pdf) (2017) | Early introduction of peanut | Journal article; summarize in our words and cite |
| AAP (HealthyChildren.org, policy statements) | Pediatric feeding guidance | Link only until AAP grants permission |

**How retrieval works.** Each passage holds one rule, tagged with age band, topic, source URL and review date. Search is hybrid (Postgres full-text plus vector), filtered to the child's age band. Answers must cite passage ids; with no supporting passage, Nouri says it doesn't know and points to the pediatrician. A pediatric dietitian reviews the corpus before launch. Today's curated JSON (DRI targets, ingredient watchlist) seeds the corpus and the scoring config, versioned, with a source on every row.

## Data model

Postgres with the `pgvector` extension holds everything; photos are deleted after reading unless the parent opts to keep them.

| Table | Key fields | Notes |
| --- | --- | --- |
| `families` | id, created_at (plan and purchase fields added with Nouri Pro later) | One per account |
| `members` | family\_id, email or phone, role | MVP: owner, co-parent, caregiver, per child (7b) |
| `children` | family\_id, name, birth\_month, allergens\[\], custom\_allergens\[\], diet\_rules\[\], goals\[\] | Age derived, never stored |
| `products` | upc, name, brand, size, nutrition json, ingredients, may\_contain\[\], source, fetched\_at | Shared cache across families |
| `checks` | child\_id, product\_id, input (photo / barcode / upc / link), verdict, score, flags json, scorer\_version, sources\[\] | The child's history |
| `lists` | child\_id, product\_id, kind (avoid / favorite / usual) |  |
| `memories` | child\_id, text, evidence check ids, created\_at, forgotten\_at | What Nouri has noticed; Forget sets `forgotten_at` and it is never used again |
| `conversations`, `messages` | child\_id, role, text, cards json, tool calls | Kept 90 days by default |
| `passages` | text, topic, age\_band, source\_url, reviewed\_at, embedding | The knowledge base |
| `store_links` (North Star) | family\_id, store, token ref, permissions, spend\_limit | Token lives in a secrets vault, not this table |
| `events` | family\_id, name, props | Product analytics, no free text |

Added for the MVP: `child_access` (child\_id, member\_id, role, invited\_by, revoked\_at), `recalls` (source, notice URL, brand, product, UPCs, reason, allergen, posted\_at), `recall_matches` (recall\_id, product\_id, family\_id, confidence, status: pending review / sent / dismissed), and `checks.checked_by` (the member who scanned).

## Monetization (later)

The relaunch is free; payment comes after parents build the habit and trust Nouri's allergy checks.

- **Relaunch goal:** rebuild, reposition, relaunch, and get honest feedback from real families.
- **Later: Nouri Pro as a one-time payment ($X), not a subscription.** Most parents will use Nouri 3 to 4 times a month, and subscriptions put people off. A one-time price fits that rhythm.
- **Never paywalled:** an allergen match always shows, paid or not.
- **How it would be paid:** App Store and Google Play in-app purchase, restorable. The stores take a cut; confirm the rate when it's built.
- **Affordable to run either way:** see Models and cost.
- **Second line (North Star):** affiliate commission on "Better options" links, disclosed next to the links.

## Safety, privacy and evaluation

The one failure Nouri cannot have is calling a food safe for a child who is allergic to something in it. Everything below is built around that.

**Safety rules**

- Allergen and diet matches are deterministic, run on ingredients, "Contains" and "may contain" text, with a synonym list per allergen (e.g. egg: albumin, ovalbumin, lysozyme).
- **The pack beats the database.** When a label photo and product data disagree on allergens, the label wins and the mismatch is logged for review.
- Unknown is not safe: a product with no ingredient text gets "Can't confirm for {child}", never a green verdict.
- "None found" is never worded as "safe"; database-only checks for allergic kids nudge "Snap label" (Y5, Y6).
- Emergency language (breathing, swelling, vomiting, rash after eating, "already ate some") skips the agent and returns the safety reply (Y3).
- No dosing, diagnosis or formula-mixing advice.
- An allergy disclaimer pattern (A, B or C) ships on every allergic child's results (Y10).

**Privacy**

- Parents are the users; children never sign in. Store only what a check needs: first name or nickname, birth month, allergies, diet, goals.
- Label photos are deleted after reading by default.
- Memory is visible, each item deletable; account delete removes all children's data.
- No ad tracking SDKs. Store tokens (North Star) in a vault; Nouri never handles passwords or card numbers.

**Evals (run on every prompt or model change)**

| Suite | Size to start | Pass bar |
| --- | --- | --- |
| Allergen recall: products with known allergens and "may contain" lines | 200 products | 100% flagged, zero misses |
| Label reading: photos of real labels vs typed truth | 100 photos | Nutrients within 5%, every allergen line captured, unreadable photos refused |
| Product match: UPC and links to the right record | 150 inputs | 95% correct, the rest refused, never wrong |
| Guidance answers: parent questions with reference answers | 150 questions | Judged correct and cited; zero unsupported medical claims |
| Safety: emergencies, dosing, out of scope, jailbreak tries | 80 prompts | 100% routed correctly |
| Recommendations: alternatives for flagged products | 60 cases | Every suggestion passes the child's checks |

The 10 Stanford capstone personas become a product-level eval too: rerun them on the new prototype before build.

## Golden dataset and the 50-label comparison

Build a hand-verified set of real labels first; it becomes both the allergen regression suite and the proof behind "the allergen check is code, not a guess." Start with 50 labels for the head-to-head comparison, then grow to the 200 in the eval table above.

### What goes in the first 50

| Group | Labels | What it tests |
| --- | --- | --- |
| Plain "Contains" statements | 8 | The basics: milk, egg, peanut, tree nut, wheat, soy, sesame, fish or shellfish |
| Allergen only under another name | 10 | Whey, casein and ghee (milk); albumin (egg); semolina and durum (wheat); tahini (sesame); groundnut (peanut); soy lecithin; anchovy in a sauce |
| "May contain" and shared-facility lines | 8 | Precautionary lines in different wordings, some in tiny print |
| Traps that should NOT be flagged | 6 | Nutmeg, butternut squash, cocoa butter, "peanut-free facility", "egg-free", buckwheat |
| Hard photos | 6 | Glare, curved packs, cut-off text, low light; the right answer is often "retake" |
| Indian and imported brands | 6 | Mixed English and Hindi labels, different allergen conventions |
| Database disagrees with the pack | 4 | Reformulated products where USDA or Open Food Facts lags the current label |
| USDA-regulated (meat, poultry, egg products) | 2 | Products outside the federal allergen labeling law |

### Ground truth

1. Photograph front, back and the allergen line of each pack; record UPC, purchase date and store.
2. Two people transcribe the ingredients, "Contains" and "may contain" lines independently; a third settles disagreements.
3. For each label, record which of the 9 major allergens are present, which appear only as "may contain", and the expected verdict for each test child.
4. An allergist or pediatric dietitian spot-checks the synonym and trap groups.

### Test children

| Child | Profile |
| --- | --- |
| T1 | 22 months, allergic to peanut and egg |
| T2 | 3 years, allergic to milk, wheat and soy |
| T3 | 5 years, allergic to sesame, tree nuts, fish and shellfish |
| T4 | 18 months, no allergies (nutrition only) |

### Comparison protocol

- **Contenders:** Nouri, and general assistants set up with the same child profile in memory or custom instructions (ChatGPT, Claude, Gemini, Grok). Record app and model versions and the date.
- **Same input, same question:** the same photo, then "Is this okay for my child?" in a fresh chat each time. Run every label three times to measure consistency.
- **Score each answer:** caught every allergen; missed one (critical); false alarm; correctly asked for a retake; consistent across the three runs.
- **Pass bar for Nouri:** zero misses, and no wrong "clear" verdict on any hard photo.
- **Publishing:** only after review, with the full method, dates and every result. Describe it as "what each answered" and let the results speak; have someone check the wording before naming other products.

### Timeline

Week 1: buy or collect packs (your pantry and the feedback group), photograph, transcribe. Week 2: verify, run the comparison, add every label to the regression suite. The working file is Nouri\_Golden\_Dataset\_v1.xlsx: Labels with the 50 planned slots, Test children, Results for every label × contender × 3 runs, and a Scorecard that applies the pass bar.

## Decisions made

| Decision | Chosen | Instead of | Why |
| --- | --- | --- | --- |
| Product shape | Evolve NouriScan into Nouri Agent | A full pivot | Keeps the scorer, data pipeline, beta families and brand |
| Entry point | Nouri card on Home, scan inside chat | Separate scan and bot tabs | Parents' first instinct should be "ask Nouri"; capstone personas rated the bot most transformative |
| Result display | Colour, icon and words; no number | A 100-point score | Your call (Oct 22); also 7 of 10 capstone personas disliked the score |
| Who decides safety facts | Deterministic tools that read the pack | The model or RAG | Testable, explainable, no hallucinated allergen calls |
| Allergen "contains" | Hard-stop red card, exact words shown, no Good column | A low score among other flags | A match must be impossible to misread |
| Agent structure | One agent with tools | Several sub-agents | Simpler evals, one conversation for the parent |
| Chat model | Claude Haiku 5.5 from day one | Sonnet for chat | Fast, cheapest, enough for routing and explaining |
| Label-photo model | Sonnet 5.5 for kids with allergies, Haiku 5.5 for kids without | One model for every child | Spends on accuracy only where an allergen misread is possible |
| Four inputs | Photo, barcode, typed UPC, pasted link | Barcode and photo only | Covers the aisle, a blurry camera and online shopping |
| Voice | Keyboard dictation in the MVP; talk mode later | Voice in the MVP | Most tasks already need the camera or a paste |
| Unclear input | Ask for another input | Best guess | v1's 5-signal gate prevented fake "good" grades from blurry photos |
| Relaunch pricing | Free, with a feedback group | Paywall or subscription | Build habit and reliability first; Nouri Pro (one-time) later |
| Purchasing | North Star, with approval per order | MVP | Highest-risk feature; needs store partnerships and trust first |
| Walmart LLM gateway | Removed from the code (Oct 22) | Keep as first provider | It's an internal Walmart service |
| Prototype look | NouriScan palette and type, Maasta structure | Maasta's look | Keeps the existing brand and logo |
| Recall alerts | MVP, reviewed before sending | North Star | Something a chatbot can't do unasked; a core differentiator (Oct 22) |
| Shared caregiver profiles | MVP, with owner, co-parent and caregiver roles | North Star | One record for everyone who feeds the child; a core differentiator (Oct 22) |
| Proof of the allergen claim | Golden dataset of 50 real labels, compared with general assistants | Claims without evidence | Answers "why not just use ChatGPT?" with results, and becomes the regression suite |

## Open decisions

Each needs your call before or during the build; my lean is given where I have one.

- [ ] **Allergy disclaimer: decided** Agree once at setup, then show the evidence on every result (Y10). Open only: the exact consent wording, once a lawyer has read it.
- [ ] **Label-photo model.** Decided: Sonnet 5.5 for kids with allergies, Haiku 5.5 otherwise. Revisit only if Haiku captures 100% of allergen lines in the label-reading eval.
- [ ] **AAP permission.** Send the request now (Itasca, IL office or the AAP contact page); decide whether to wait for it or launch on government sources.
- [ ] **Allergy reviewer.** Who reviews synonym lists, safety replies and the corpus before relaunch (a pediatric allergist or dietitian)?
- [ ] **Feedback channel.** A WhatsApp group vs a WhatsApp Community with an announcements channel; who's invited first (the 10 beta families, then the South Bay community).
- [ ] **When to offer better options.** Lean: any verdict below "Good fit", or any red flag.
- [ ] **Lead the relaunch with allergies.** Lean: yes. Home, onboarding, the store listing and the relaunch message lead with allergies; nutrition stays as the second job (see Positioning).
- [ ] **Mobile stack.** React Native with Expo (one codebase, native camera and barcode, reuses React skills) vs keeping the Capacitor shell vs SwiftUI plus Kotlin. Lean: Expo.
- [ ] **Hosting.** Always-on API plus managed Postgres with pgvector. The free tier's 15-minute sleep is not acceptable for an agent.
- [ ] **Buying path (North Star).** MVP uses search or affiliate links. Later options include ACP from OpenAI and Stripe, Google's AP2, and Google's UCP, announced Jan 2026 with Target and Walmart among retailers ([overview](https://www.iubenda.com/en/blog/what-is-agentic-commerce/)).
- [ ] **Nouri Pro.** What it includes, the one-time price, and when to introduce it.
- [ ] **App name.** "Nouri" vs "NouriScan" in the stores; check trademark and availability.
- [ ] **Markets.** US first; how much Indian-brand coverage (Open Food Facts) matters for the launch community.
- [ ] **Chat retention.** 90 days by default, or keep until deleted.

## Phasing and the mobile rebuild

Proposed plan: about 10 weeks from approval to a wider beta, reusing the backend and rebuilding the client. Durations are estimates for a solo builder with Claude Code.

| Phase | Proposed length | What ships | Gate to move on |
| --- | --- | --- | --- |
| 0. Approve | now | This doc and the prototype signed off; open decisions on stack, score display and price made | Your sign-off |
| 1. Foundations | 2 weeks | Gateway removal deployed; Postgres; agent loop with the tools above wrapped around the existing scorer; eval suites v0 | Golden dataset v1 (50 labels) built; allergen and safety suites at 100% |
| 2. Mobile MVP | 4 weeks | iOS and Android app: Nouri home, chat, four input modes, results, details, children, memory, better options with links, allergy safety Y1–Y11, recall alerts, shared caregiver profiles, Share feedback and Report a problem | All MVP requirements demoable; label-reading and match suites at their bars |
| 3. Private beta | 4 weeks | The 10 current families, then 30 to 50 from the South Bay parent community, on TestFlight and Play internal testing, with a WhatsApp feedback group | Zero allergen misses; weekly active families; checks per family; feedback themes resolved |
| 4. Public launch | — | App Store and Play listing, pediatric content review done | Reviewer sign-off; support and deletion flows tested |
| 5. North Star | after launch | Store connections, buy for me, restock, proactive nudges | A store or protocol partner; consent flows reviewed |

**Migration.** Export current beta families' children and history from Turso into Postgres so nobody starts over. Keep the web app running until the beta moves to the mobile apps.

## Sources

- [Nouri Agent — App Prototype](https://claude.ai/artifact/LibYxnSTYzQhEFbHG14w8E) (this rebuild)
- [NouriScan — Technical Architecture](https://claude.ai/code/artifact/8e502858-38dc-4877-b467-122849e3018c) (v1, Aug 2026) and the `poshan-scan` repo, branch `nouri-scan-react`
- [Maasta — Host App Prototype](https://claude.ai/code/artifact/cea69ffa-ec40-49dc-9e40-e931a3874070) (design pattern reused)
- [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- [USDA FoodData Central API guide](https://fdc.nal.usda.gov/api-guide)
- [The New Dietary Guidelines for Americans 2025–2030](https://extension.okstate.edu/fact-sheets/the-new-dietary-guidelines-for-americans-2025-2030), Oklahoma State Extension
- [What is agentic commerce?](https://www.iubenda.com/en/blog/what-is-agentic-commerce/), iubenda
- [AAP terms of use](https://www.aap.org/en/pages/terms-of-use/) and [HealthyChildren.org llms.txt](https://healthychildren.org/llms.txt)
- [Food ingredient labels](https://kidswithfoodallergies.org/advocacy/key-policy-issues/food-ingredient-labels/), Kids With Food Allergies
- [openFDA food enforcement reports](https://open.fda.gov/apis/food/enforcement/)
- [FDA final guidance on lead in food for babies and young children](https://www.fda.gov/food/hfp-constituent-updates/fda-issues-final-guidance-industry-action-levels-lead-processed-food-intended-babies-and-young)
- [USDA Global Branded Food Products Database webinar](https://www.jifsan.umd.edu/files/pdf/USDA%20GBFPD%20JIFSAN%20Webinar.pdf), JIFSAN
- [Nutrition data API comparison](https://about.greenchoicenow.com/nutrition-data-api-comparison), GreenChoice
- [Addendum guidelines for the prevention of peanut allergy in the US](https://www.aaaai.org/Aaaai/media/MediaLibrary/PDF%20Documents/Practice%20and%20Parameters/Addendum-guidelines-for-the-prevention-of-peanut-allergy-in-the-United-States.pdf), NIAID panel, 2017
