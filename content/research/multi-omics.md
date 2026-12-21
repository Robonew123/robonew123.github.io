---
title: Conditional relationships in multi-omics data
summary: What does methylation tell us about gene expression once other measurements are available?
status: Ongoing
date: 2026-12-13
---
If a gene’s measured expression is 8 and the model predicts 5, the residual is 3. Is that large? For a gene whose predictions are routinely off by 4, probably not. For one usually predicted within 0.2, it deserves a closer look.

In our ongoing study, we compared predictions for 16,257 genes across two TCGA cohorts. We fitted models with and without a given measurement on the same training folds and compared their mean squared errors on held-out patients.

For example, suppose the training-mean baseline has an error of 100, the model without local methylation has an error of 60, and adding it reduces the error to 54. The gain in percentage points of baseline error is

$$
100\frac{60-54}{100}=6.
$$

In the tuned ridge analysis, the average gain from adding local methylation last was 6.09 percentage points larger in breast invasive carcinoma than in lower-grade glioma. The size of the gain depended on regularisation and which other measurements were available. These preliminary comparisons describe prediction, and cannot establish causal regulation.

We also investigated whether molecular measurements could help us anticipate larger prediction errors. Adaptive intervals narrowed the coverage gap between low- and high-uncertainty groups, with modest improvements in overall interval scores.

[CODS 2026 symposium poster (PDF)](/yrs.pdf) · [Conference notes](/posts/cods-2026/)
