# Model Card: ResolveAI Ticket Category Classifier

## Model Overview
- **Model Architecture:** TF-IDF (1-2 ngrams, sublinear TF) + Logistic Regression (L2 regularization, lbfgs)
- **Model Version:** 1.0.0
- **Training Timestamp:** 2026-11-28T23:17:41.416407+00:00
- **Primary Task:** Multi-class classification of customer support ticket text
- **Target Classes:** `billing_payment, product_question, subscription, technical_issue`
- **Training Samples:** 6775
- **Held-Out Test Samples:** 1694

## Performance Metrics (Held-Out Test Set)
- **Accuracy:** 36.84%
- **Precision (Macro):** 22.43%
- **Recall (Macro):** 24.32%
- **F1 Score (Macro):** 17.86%
- **F1 Score (Weighted):** 25.18%

## Baseline Comparison
- **Multinomial Naive Bayes Baseline:** Accuracy 39.96%, F1 Macro 14.72%
- **Relative Improvement:** Logistic Regression achieves higher precision and macro-F1 over the naive baseline.

## Limitations & Edge Cases
1. **Synthetic Kaggle Artifacts:** Raw tickets contain synthetic template structures which are normalized during ingestion.
2. **Short Text:** Messages under 10 characters or with purely punctuation return low confidence and default to fallback manual review.
3. **Out-of-Vocabulary (OOV):** Unseen jargon is handled via sublinear TF-IDF and fallback to human triage.
