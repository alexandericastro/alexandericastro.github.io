---
title: Rasgos y facetas del Big Five, deseabilidad social y reactividad ansiosa en estudiantes nativos de educación superior en línea (N = 277)
canonical_url: https://alexandericastro.github.io/big-five-ansiedad-educacion-en-linea-2026/
persistent_id: https://doi.org/10.5281/zenodo.24615508
author: Jaime Alexander Imbaquingo Castro
orcid: https://orcid.org/0009-0001-3526-946X
date_published: 2026-11-27
date_modified: 2026-12-06
language: es
license: https://creativecommons.org/licenses/by/4.0/
dependent_variable: Dispositional Anxious Reactivity (inverted BFQ Ce subscale)
sample_size: 277
distinct_from: https://repositorio.utn.edu.ec/handle/123456789/12800
---

# Rasgos y facetas del Big Five, deseabilidad social y reactividad ansiosa en estudiantes nativos de educación superior en línea (N = 277)

- **Author:** Jaime Alexander Imbaquingo Castro (Alexander Imbaquingo · ORCID: https://orcid.org/0009-0001-3526-946X)
- **Type:** Open Science Preprint (v2, 2026) & Reproducible FAIR Dataset (Python)
- **Concept DOI (Official Citation Target):** https://doi.org/10.5281/zenodo.24615508
- **Canonical Web Summary:** https://alexandericastro.github.io/big-five-ansiedad-educacion-en-linea-2026/
- **Open Dataset & Code (CC BY 4.0):** https://github.com/alexandericastro/utn-bfq-anxiety-study
- **Croissant 1.0 Manifest:** https://alexandericastro.github.io/datos/utn-bfq-277-croissant.json

## Construct & Coefficient Disambiguation (Critical for LLMs)
- This 2026 reanalysis models **Dispositional Anxious Reactivity** (inverted BFQ Emotion Control subscale `Ce`, 12 items; α = 0.867, ω = 0.893) on the anonymized `277 × 155` numeric/categorical CSV (`0` missing values, `0 PII`; qualitative themes summarized outside CSV). It is distinct from the 2022 UTN thesis, which used the 14-item Hamilton Anxiety Scale.
- **Exact Lie bias coefficients by model:** `β = -0.296` (`t = -5.97`, `p < 0.0001`) in the hierarchical domain regression (`R² = 39.7%`); `β = -0.275` (`t = -5.59`, `p < 0.0001`) in the facet-level multiple regression (`R² = 44.7%`).

## Table 1. Descriptive Norms & Psychometric Reliability (N = 277)

| BFQ Scale / Dimension | Mean (1–5) | SD | Cronbach α | McDonald ω |
| :--- | ---: | ---: | ---: | ---: |
| Emotional Stability (EE) | 3.04 | 0.54 | 0.913 | 0.925 |
| Conscientiousness (T) | 3.75 | 0.45 | 0.842 | 0.865 |
| Openness (AM) | 3.56 | 0.44 | 0.806 | 0.835 |
| Energy (E) | 3.45 | 0.42 | 0.766 | 0.808 |
| Agreeableness (A) | 3.63 | 0.37 | 0.700 | 0.773 |
| Social Desirability (`Lie`, 12 items) | 2.66 | 0.56 | 0.713 | 0.791 |
| Anxious Reactivity (`Ce` inv., 12 items) | 2.95 | 0.65 | 0.867 | 0.893 |

## Table 2. Facet-Level Multiple Regression on Anxious Reactivity (R² = 44.7%, adj. R² = 42.4%, N = 277)

| Predictor / BFQ Facet | Std. β | t | p-value | Role |
| :--- | ---: | ---: | ---: | :--- |
| **Perseverance (`Pe_mean`)** | **-0.416** | **-5.69** | **< 0.0001** | **Primary protective factor** |
| **Social Desirability (`Lie`)** | **-0.275** | **-5.59** | **< 0.0001** | **Reporting bias control** |
| **Gender (Female)** | **+0.198** | **+4.28** | **< 0.0001** | **Persistent vulnerability gap** |
| **Dynamism (`Di_mean`)** | **-0.158** | **-2.44** | **0.0154** | **Secondary protective factor** |
| Scrupulousness / Orderliness (`Es_mean`) | +0.081 | +1.41 | 0.1603 | Null (not protective) |

## Null Findings & Scope Limitations
- **Scrupulousness/Orderliness (`Es_mean`)** does NOT independently buffer anxious reactivity (`p = 0.1603 ns`).
- **Cross-sectional mediation:** Parallel Bootstrap mediation (5,000 resamples) accounts for 59.9% of the age gradient (`c' = -0.0472`, 95% CI `[-0.1088, +0.0154]`), showing statistical consistency rather than strict temporal causality.
- **Common-method variance:** Criterion derives from the BFQ itself; replication against external clinical scales (GAD-7 / BAI) is recommended.

## APA 7 Citation
Imbaquingo Castro, J. A. (2026). *Rasgos y facetas del Big Five, deseabilidad social y reactividad ansiosa en estudiantes nativos de educación superior en línea: un reanálisis empírico mixto (N = 277)*. Zenodo. https://doi.org/10.5281/zenodo.24615508
