---
title: Space-object tracking for ISRO NETRA
summary: ISRO-sponsored internship, Jun to Jul 2026
order: 1
---
*AI/ML Research Intern, PES University Research Foundation. June to July 2026.*

- **simulator:** Rust baseline with JPDA, SGP4 and OSPA. Scales to 100,000+ objects and runs on live CelesTrak satellite data.
- **pipeline:** Two-stage association in PyTorch: embeddings, an ANN gate, then a GNN classifier.
- **result:** 100% correct matches on 56,000+ simulated detections.
- **debugging:** Caught circular validation and an undersized validation split that hid overfitting, then rebuilt the training data from the live matching loop.
- **paper:** Co-authored.
