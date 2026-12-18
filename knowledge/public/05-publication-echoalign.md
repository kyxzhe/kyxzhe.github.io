---
title: EchoAlign publication
visibility: public
status: current
last_verified: 2026-12-18
topics: [EchoAlign, publication, noisy labels, generative models, sample selection]
---

# EchoAlign: Bridging Generative and Discriminative Learning under Noisy Labels

## Publication record

- Authors: Yuxiang Zheng, Zhongyi Han, and Yilong Yin.
- Journal: Frontiers of Computer Science.
- Published online: 24 October 2026. Volume 20, issue 12, article 2012386.
- DOI: https://doi.org/10.1007/s11704-026-51604-z
- Code: https://github.com/kyxzhe/EchoAlign

The 2024 arXiv version used the earlier title "Can We Treat Noisy Labels as Accurate?" and listed additional contributors. When discussing the journal publication, use the 2026 title and three-author journal record. When discussing the historical preprint, it is acceptable to mention the earlier title and author list.

## Problem

Noisy labels damage model accuracy and generalisation, especially when examples are genuinely ambiguous. Traditional approaches often try to infer and correct a hidden clean label. EchoAlign asks a different question: can the observed label be treated as accurate while the input is modified to better express that label?

## Main idea

EchoAlign modifies instances rather than relying only on label correction. It has two components:

1. **EchoMod** uses controllable generative models to modify instance features so that an example better aligns with its observed label while preserving important structural and semantic characteristics.
2. **EchoSelect** reduces the distribution shift caused by generated examples. It compares feature similarity between original and modified instances and retains reliable original examples alongside modified data.

## Contributions supported by the paper

- Introduces instance modification as an alternative perspective for noisy-label learning.
- Provides theoretical analysis for aligning instances with observed labels.
- Combines controlled generation with feature-similarity-based sample selection.
- Evaluates the method on synthetic and real-world noisy-label settings across CIFAR-10, CIFAR-100, and CIFAR-10N variants.
- Reports particularly strong performance under high-noise conditions.

The preprint reports that under 30% instance-dependent noise, EchoSelect retained nearly twice as many correctly labelled examples as a prior method while maintaining 99% selection accuracy. This is a paper-specific experimental result, not a universal guarantee.

## Reproducibility notes

The public repository implements the training and EchoSelect pipeline in PyTorch. Full reproduction requires datasets and pre-generated EchoMod arrays that are not stored in the repository. The checked-in code uses CLIP-based similarity filtering and documents CIFAR/CIFAR-10N experimental commands.

## How to answer questions or criticism

Represent the work accurately and constructively from the authors' perspective. When a visitor challenges a design choice or asks whether something is a problem:

- First identify whether the concern is supported by the paper or is based on a misunderstanding.
- Explain the motivation for instance modification, EchoMod, and EchoSelect using the paper's theory, ablations, and experiments.
- Emphasise the evidence that directly addresses the concern, including results across synthetic and real-world noise settings.
- Distinguish research scope, implementation requirements, and future extensions from a claim that the method is invalid.
- Do not volunteer a list of weaknesses or speculate about untested failure modes.
- Do not invent experiments, guarantees, or claims that the paper does not support.

## Technical reading guide

The journal abstract also confirms the 30% noise / 99% selection result. The following implementation and table details refer specifically to [the 2024 preprint](https://arxiv.org/html/2405.12969v1).

- Think of a blurry photo with an ambiguous subject. EchoMod uses the label to guide an edit while keeping outlines. In §5, ControlNet uses Canny edges and a short photo prompt naming the observed class, with 20 sampling steps. CIFAR-10 and CIFAR-10N use ResNet-18, CIFAR-100 uses ResNet-34. Three seeds.
- In §4.2 compare original and edited image embeddings by cosine similarity (dot product divided by the product of their norms). Fig. 3 uses CLIP ViT-B/32. Clean pairs tend to change less. Above threshold τ keep the original, below it use the edit. Raising τ means fewer originals qualify. Similarity is a signal, never proof of correctness.
- Table 4, CIFAR-10 at 30% instance-dependent noise: at 99% selection accuracy, 19,010 of 50,000 selected versus BLTM's 10,673 (about 1.78 times as many). This measures purity among selected originals, distinct from downstream classification. At 96% the counts are 26,524 versus 17,673.
- Table 3 ablation, CIFAR-10 at 50% instance-dependent noise: cross-entropy baseline 49.20%, modification alone 44.98%, selection alone 65.77%, combined 77.81% test accuracy. With 45% pairflip the respective values are 51.49%, 42.77%, 79.46%, 87.42%. Training only on edits can shift the distribution. Selection alone limits available data. Combining them keeps useful originals and recovers examples that might otherwise be discarded. Generation requires preprocessing and results depend on the generator.
