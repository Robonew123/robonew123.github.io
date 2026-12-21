---
title: Clustering cells from gene expression
summary: How should a model weigh a cell’s own measurements against information from similar cells?
status: Published · scDEAN
date: 2026-09-28
---
Single-cell RNA sequencing gives us a noisy, sparse picture of each cell. A graph of similar cells can help, but averaging over neighbours risks obscuring differences that matter.

In scDEAN, one encoder learns from expression counts and another from a graph of cell similarities. A learned gate combines their representations at successive layers. We evaluated the resulting clusters against reference cell labels.

[scDEAN article and citation](/publications/scdean/)

[RAIT 2025 conference paper](/publications/rait/)
