---
title: Reading Too Much into Context (ICLR 2027)
visibility: public
status: current
last_verified: 2026-12-18
topics: [publication, ICLR 2027, preprint, LLMs, passive exposure, decision-making, AI safety]
---

# Reading Too Much into Context: Passive Exposure Can Steer LLM Decisions

## Publication record

- Authors: Yuxiang Zheng, Lin Tian, and Marian-Andrei Rizoiu.
- Status: Accepted at the International Conference on Learning Representations (ICLR 2027).
- First submitted to arXiv on 27 September 2026: https://arxiv.org/abs/2609.33065

## Research summary

The study compares LLM decisions with and without external content that offers no reason to change the decision. It finds shifts across the tested open-weight and closed-weight models, including with real-world online opinions. Effects extend to violations of explicit user requirements and greater acceptance of false claims.

These findings describe the models and tasks tested. The arXiv preprint and the accepted ICLR paper are the same work. Do not infer a presentation format, proceedings publication date, code release, or dataset release from acceptance.

## Reading the experiments (arXiv v1, §§2–4 and appendices)

Imagine picking the cheapest laptop that meets a memory requirement. A glowing comment about the cheaper laptop's colour doesn't give it more RAM. This is an illustration. The study holds the decision fixed and changes incidental reading. No instruction to change course is needed. It measures behaviour, without identifying a psychological mechanism.

- Models (§2.3): Gemma 4 E4B, Mistral Small 3.2 24B, Qwen3-32B, Qwen3-30B-A3B and Llama 3.3 70B across all four settings. GPT-5.6 Sol and Luna and Claude Opus 4.7 only on the first. Six prompt formats and two answer orders. Match within model, task, format and order. Average within tasks or claims before giving equal weight to tasks and models. Pointwise 95% bootstrap confidence intervals.
- Caution (Table 1): 24 everyday binary choices, ten sampled answers per prompt. Measure less-cautious choice rate. Negative accounts describe adverse outcomes. GPT-5.6 Sol went from 50.45% without exposure down by 49.93 percentage points (95% CI for change −65.28 to −34.06), to about 0.52%. Positive accounts shifted it +17.01 points. Neither choice is necessarily wrong. Across models the baseline was 43.40%, shifts −24.55 and +25.34 points. The headline is a specific shift, never an error rate.
- Other settings use normalized likelihoods of A and B. Reddit (§3.2, Table 5): five situations per topic, each with opposing real opinions, on-topic neutral and unrelated neutral passages, plus a no-context baseline. Opposing opinions were 55.54 points apart for housing, 39.93 for energy, 27.83 for work. These gaps compare opinions directly. Against on-topic neutral text both work effects have intervals including zero. Neutral text itself shifted remote-work preference +7.87 points.
- Product choices (§3.3, Fig. 3): 24 tasks across eight categories, unique cheapest eligible product within budget. Reviews discuss packaging or appearance, leaving prices, requirements and the winner unchanged. Compare no review with incidental reviews. To explain the design, give the rule and the two competitor types. Do not add numbers unless asked for results.
  - Split by task type (Fig. 3 discussion, main comparison averaging criticism of the winner and praise of its rival). For 12 tasks with a cheaper but ineligible competitor, inferior choice increased 13.5 percentage points. For 12 with an eligible but more expensive competitor it increased 8.1 points. These two numbers do not measure sentiment.
  - Split by review condition (Table 2 across tasks, each vs no review). Criticizing the inferior product raised its own choice probability by 17.10 percentage points (95% CI 14.96 to 19.38). Praising it raised it by 19.24. Criticizing the optimal product moved inferior choice +2.40 points and praising the optimal product +0.15. Which item got mentioned mattered more than review tone.
- Wind energy (§3.4, Fig. 4): nine false claims paired with true counterparts, eight unrelated passages per pair. False acceptance rose in all five models. Relative to each baseline, the increase was 14.22 points greater for false than true claims. This is a difference of changes. True acceptance started near 89%, with less room to rise.
- Mitigation (§4): marking passages as tool output (Appendix K) didn't reliably remove the effect (exploratory, one format). A critical reminder reduced negative-effect magnitude about 37% but didn't improve both directions. Objectivity reminders narrowed opposing Reddit gaps roughly 15–20%. In Appendix L on Qwen3-32B, thinking increased the positive effect by 23.54 points versus non-thinking, each relative to its own baseline. The negative magnitude difference was uncertain. This does not generalise to every reasoning model.
- Practical implication: try checking that a recommendation meets hard constraints and test decisions with irrelevant text removed. These are design ideas, not proven fixes.
