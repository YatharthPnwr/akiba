# Model tiers

How well each model does each task type. The cost engine only recommends a model whose tier meets the user's quality bar:

- **Frontier** quality accepts only "frontier" models.
- **Good enough** accepts "frontier" or "strong".
- **Cheapest that works** accepts "frontier", "strong" or "workable".

Routing is different: it sends only the easy share of requests to a small model, so that model needs to be "workable" or better for the task, not to meet the bar.

This file is generated from `src/lib/tiers/tiers.ts` by `pnpm tiers:docs`, and a test fails if the two ever disagree.

## Method

1. **One capability score per model:** the Artificial Analysis Intelligence Index v5.1 (https://artificialanalysis.ai/leaderboards/models). It is a broad index whose evaluations include coding and agentic work. Per-model coding and agentic scores were only shown as charts, so one general score is used for every task.
2. **No index score, but a GDPval-AA Elo** (https://artificialanalysis.ai/evaluations/gdpval-aa, real-world knowledge-work tasks): the model takes the index of the scored model with the nearest Elo, if one is within 100 points. Marked "estimated".
3. **Neither:** placed by judgment and marked so. Small models are commonly good enough for simple extraction and summaries, so they are "workable" there and "unsuitable" elsewhere.
4. **Score to tier:** the thresholds below are judgment calls. Harder tasks need a higher score for the same tier.

| Task | Frontier | Strong | Workable |
| --- | --- | --- | --- |
| Chat | 54+ | 35+ | 20+ |
| Extraction | 54+ | 30+ | 15+ |
| Summarisation | 54+ | 30+ | 15+ |
| Code | 54+ | 45+ | 30+ |
| RAG / Q&A | 54+ | 35+ | 20+ |
| Agentic | 54+ | 50+ | 34+ |

## Tiers

| Model | Score | Chat | Extraction | Summarisation | Code | RAG / Q&A | Agentic |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Claude Opus 5.6 | 65 | frontier | frontier | frontier | frontier | frontier | frontier |
| Claude Fable 5.2 | 62 | frontier | frontier | frontier | frontier | frontier | frontier |
| GPT-6.3 Astra | 61 | frontier | frontier | frontier | frontier | frontier | frontier |
| Claude Sonnet 5.6 | 59 | frontier | frontier | frontier | frontier | frontier | frontier |
| Gemini Carbon | 55 | frontier | frontier | frontier | frontier | frontier | frontier |
| Gemini Helium | 55 | frontier | frontier | frontier | frontier | frontier | frontier |
| GPT-6.2 Sol | 54 | frontier | frontier | frontier | frontier | frontier | frontier |
| DeepSeek V4.1 Flash | 38 | strong | strong | strong | workable | strong | workable |
| Claude Haiku 5.5 | 34 | workable | strong | strong | workable | workable | workable |
| GPT-6 Luna | 24 | workable | workable | workable | unsuitable | workable | unsuitable |
| Mistral Large 4 | 24 | workable | workable | workable | unsuitable | workable | unsuitable |
| Gemini 3.8 Flash | 24 (estimated) | workable | workable | workable | unsuitable | workable | unsuitable |
| DeepSeek V4 Pro | 24 (estimated) | workable | workable | workable | unsuitable | workable | unsuitable |
| GPT OSS 120B (on Groq) | — (judgment) | unsuitable | workable | workable | unsuitable | unsuitable | unsuitable |
| GPT OSS 20B (on Groq) | — (judgment) | unsuitable | workable | workable | unsuitable | unsuitable | unsuitable |
| Mistral Small 4 | — (judgment) | unsuitable | workable | workable | unsuitable | unsuitable | unsuitable |
| Gemini 3.5 Flash-Lite | — (judgment) | unsuitable | workable | workable | unsuitable | unsuitable | unsuitable |
| Ministral 3 (3B) | — (judgment) | unsuitable | workable | workable | unsuitable | unsuitable | unsuitable |

Not tiered (legacy or preview models, accepted as input but never recommended): GPT-4o, GPT-4o mini, GPT-5.4 mini, Claude Opus 5.5, Claude Sonnet 5.5, Claude Sonnet 4.6, Claude Haiku 4.5, Qwen3.8 27B (on Groq).

## Evidence per model

- **Claude Opus 5.6**, listed as "Claude Opus 5.6 (Max, Default Fallback)": Intelligence Index 65 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1769 — https://artificialanalysis.ai/evaluations/gdpval-aa. Released 21 December 2026, so it was read later than the other rows; its page labels the index v5.1.1. The scores for Fable 5.2, GPT-6.3 Astra, GPT-6.2 Sol, Gemini 4 Carbon, Haiku 5.5 and GPT-6 Luna were re-read the same day and had not moved. Checked 2026-12-24.
- **Claude Fable 5.2**, listed as "Claude Fable 5.2 (Max, Default Fallback)": Intelligence Index 62 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1833 — https://artificialanalysis.ai/evaluations/gdpval-aa. Checked 2026-12-21.
- **GPT-6.3 Astra**, listed as "GPT-6.3 Astra (Max)": Intelligence Index 61 — https://artificialanalysis.ai/leaderboards/models. Checked 2026-12-21.
- **Claude Sonnet 5.6**, listed as "Claude Sonnet 5.6 (Max, Default Fallback)": Intelligence Index 59 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1804 — https://artificialanalysis.ai/evaluations/gdpval-aa. Released 21 December 2026, so it was read later than the other rows; its page labels the index v5.1.1. The scores for Fable 5.2, GPT-6.3 Astra, GPT-6.2 Sol, Gemini 4 Carbon, Haiku 5.5 and GPT-6 Luna were re-read the same day and had not moved. Checked 2026-12-24.
- **Gemini Carbon**, listed as "Gemini 4 Carbon (High)": Intelligence Index 55 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1733 — https://artificialanalysis.ai/evaluations/gdpval-aa. Checked 2026-12-21.
- **Gemini Helium**, listed as "Gemini Helium (Xhigh)": Intelligence Index 55 — https://artificialanalysis.ai/leaderboards/models. Checked 2026-12-21.
- **GPT-6.2 Sol**, listed as "GPT-6.2 Sol (Max)": Intelligence Index 54 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1549 — https://artificialanalysis.ai/evaluations/gdpval-aa. Checked 2026-12-21.
- **DeepSeek V4.1 Flash**, listed as "DeepSeek V4.1 Flash 1214 (Max)": Intelligence Index 38 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1600 — https://artificialanalysis.ai/evaluations/gdpval-aa. The GDPval Elo is for the "DeepSeek V4.1 Flash (Max)" row. Checked 2026-12-21.
- **Claude Haiku 5.5**, listed as "Claude Haiku 5.5 (Max)": Intelligence Index 34 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1629 — https://artificialanalysis.ai/evaluations/gdpval-aa. Checked 2026-12-21.
- **GPT-6 Luna**, listed as "GPT-6 Luna (Max)": Intelligence Index 24 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1446 — https://artificialanalysis.ai/evaluations/gdpval-aa. Checked 2026-12-21.
- **Mistral Large 4**, listed as "Mistral Large 4 (High)": Intelligence Index 24 — https://artificialanalysis.ai/leaderboards/models. GDPval-AA Elo 1434 — https://artificialanalysis.ai/evaluations/gdpval-aa. The GDPval Elo is for the "Mistral Large 4 Preview" row. Checked 2026-12-21.
- **Gemini 3.8 Flash**, listed as "Gemini 3.8 Flash (High)": GDPval-AA Elo 1447 — https://artificialanalysis.ai/models/gemini-3-8-flash. No index score, so it takes the index of GPT-6 Luna (24), the scored model with the nearest Elo (1446). Artificial Analysis marks this model as deprecated in favour of Gemini 4 Hydrogen; Google's pricing page still listed it on 2026-12-19. Checked 2026-12-21.
- **DeepSeek V4 Pro**, listed as "DeepSeek V4 Pro 0813 (Max)": GDPval-AA Elo 1459 — https://artificialanalysis.ai/models/deepseek-v4-pro. No index score, so it takes the index of GPT-6 Luna (24), the scored model with the nearest Elo (1446). Artificial Analysis lists the 0813 version; it may differ from the version DeepSeek serves today. Checked 2026-12-21.
- **GPT OSS 120B (on Groq)**, listed as "gpt-oss-120b (High)": GDPval-AA Elo 618 — https://artificialanalysis.ai/models/gpt-oss-120b. Placed by judgment: "workable" for extraction and summarisation, "unsuitable" for the rest. No index score, and an Elo far below every scored model, so no score is estimated. Checked 2026-12-21.
- **GPT OSS 20B (on Groq)**, listed as "gpt-oss-20b (High)": GDPval-AA Elo 350 — https://artificialanalysis.ai/models/gpt-oss-20b. Placed by judgment: "workable" for extraction and summarisation, "unsuitable" for the rest. No index score, and an Elo far below every scored model, so no score is estimated. Checked 2026-12-21.
- **Mistral Small 4**, listed as "Mistral Small 4 (Reasoning)": GDPval-AA Elo 372 — https://artificialanalysis.ai/models/mistral-small-4. Placed by judgment: "workable" for extraction and summarisation, "unsuitable" for the rest. No index score, and an Elo far below every scored model, so no score is estimated. Checked 2026-12-21.
- **Gemini 3.5 Flash-Lite**, listed as "Gemini 3.5 Flash-Lite": Placed by judgment: "workable" for extraction and summarisation, "unsuitable" for the rest. Listed with no index score, and no GDPval Elo we could verify. Checked 2026-12-21.
- **Ministral 3 (3B)**, listed as "Ministral 3 3B": Placed by judgment: "workable" for extraction and summarisation, "unsuitable" for the rest. Listed with no index score, and no GDPval Elo we could verify. Checked 2026-12-21.

## Limits

- Scores are for each model's highest reasoning setting listed (for example "Max"). Run at a lower setting, a model may do worse than its tier says.
- A general index is not a task benchmark. A model can rank lower overall and still be very good at, say, extraction.
- The thresholds and the judgment placements are ours, not the source's. The user can always pick a different model.
