<!--
  The only source of facts for the site and the chat. Replace every TODO with a verified, public fact.
  A project is served only once its title, status, summary, stack and "What I built" hold no TODO.
  "Verified results" and "Links" may be left as TODO: they are then left out, and the chat says it does not know.
  Status is "done" or "in progress". Links take the form "- Label: https://...".
  Never put confidential employer or client details here: this file is public.
-->

# About

I'm Victor Odunsi, a backend and AI/ML engineer. I build the systems that LLM applications run on (APIs, queues, auth, databases), and I take machine learning models through to production. I trained as a medical laboratory scientist, so I care about rigour and about a system still working once real traffic reaches it.

# Project: pidgin-sentiment-llm

## Title
Pidgin Sentiment LLM

## Status
in progress

## Summary
A small open model (Qwen3-4B) fine-tuned to classify the sentiment of Nigerian Pidgin tweets and return structured JSON. It is for teams that need Pidgin text understood, which most language models handle poorly. It uses public AfriSenti data and an Apache 2.0 base model. Final test-set scoring, serving and serving benchmarks are planned and not done yet. The planned serving tools are vLLM, FastAPI, Docker, Prometheus, Grafana and AWS EC2.

## Stack
- Python
- PyTorch
- Hugging Face Transformers
- PEFT
- TRL
- bitsandbytes
- Weights & Biases
- scikit-learn
- pytest

## What I built
- A reproducible data pipeline, pinned to a commit and checked against SHA-256 hashes.
- A data audit that found train and dev tweets leaking into the test set. The leaks were removed from train and dev, and the test set was left untouched.
- A shared evaluation harness: strict JSON parsing, valid-JSON rate, accuracy, macro F1 and per-class scores.
- Three baselines: TF-IDF with logistic regression, a zero-shot prompt and a few-shot prompt.
- QLoRA fine-tuning on a free Colab T4, with 33M trainable LoRA parameters (0.8% of the model) and loss on the answer tokens only.

## Verified results
- These are development-set results, not final numbers. The held-out test set has not been scored yet.
- Fine-tuned model: 72.3% accuracy, macro F1 0.465, valid JSON 100%.
- Baselines: 66.5% accuracy for TF-IDF with logistic regression, and 57.2% for the zero-shot prompted model.
- Known weakness: neutral tweets are unsolved, with a dev F1 of 0 for that class.
- The audit found about 1,000 train tweets and 266 dev tweets that also appear in the test set. 124 of the overlapping train tweets carry a different label there.

## Links
- Source: https://github.com/Victor-Odunsi/pidgin-sentiment-llm
- Project page: https://victor-odunsi.pages.dev/projects/pidgin-sentiment-llm/

# Project: iso-15189-assistant

## Title
ISO 15189 QMS Assistant

## Status
done

## Summary
A grounded assistant over the ISO 15189:2022 laboratory standard, for lab quality staff. It answers from the document with page-level citations rather than from model memory.

## Stack
- Python
- LangChain
- PostgreSQL with pgvector
- BM25
- Reciprocal Rank Fusion
- Cross-encoder re-ranking
- FastAPI
- AWS Lambda (container images, SAM)
- SQS
- Next.js
- Server-Sent Events

## What I built
- Hybrid retrieval: dense and BM25 search, fused with Reciprocal Rank Fusion and re-ranked with a cross-encoder.
- An LLM step that rewrites follow-up questions into standalone ones and routes them by intent.
- A streaming FastAPI service on AWS Lambda and an SQS ingestion worker.
- The Next.js frontend.
- An evaluation harness for faithfulness, retrieval hit rate, MRR and abstention on out-of-domain questions. No scores are published.

## Links
- Source: https://github.com/Victor-Odunsi/ISO15189Chatbot
- Live demo: https://iso-15189-chatbot.vercel.app

# Project: plasmoscan

## Title
PlasmoScan (malaria parasite detection)

## Status
done

## Summary
Detects malaria parasites in microscopy images and shows detection overlays, aimed at lab diagnostics.

## Stack
- YOLOv11n
- LabelImg
- ONNX
- FastAPI
- React
- Docker
- CI/CD
- Prometheus
- Grafana
- Weights & Biases
- Render
- Vercel

## What I built
- Labelled the microscopy images by hand in LabelImg.
- Fine-tuned the detection model, tracking experiments in Weights & Biases.
- Exported it to ONNX for CPU inference and served it from FastAPI, with Prometheus and Grafana monitoring.
- The React frontend, containerisation, automated model fetching and CI.

## Links
- Source: https://github.com/Victor-Odunsi/Malaria-parasite-detection
- Live demo: https://malaria-parasite-detection-ecru.vercel.app

# Project: animematch

## Title
AnimeMatch

## Status
done

## Summary
A content-based anime recommender for viewers looking for similar titles.

## Stack
- Python
- TF-IDF
- Cosine similarity
- Jikan API
- GitHub Actions
- Hugging Face
- Render

## What I built
- TF-IDF vectors from synopsis, genre and theme, ranked by cosine similarity.
- A weekly GitHub Actions job that refreshes the data, recomputes the similarity matrix and pulls trending titles.
- Deployment on Render, with the vectors stored on Hugging Face.

## Links
- Source: https://github.com/Victor-Odunsi/Anime-Recommender

# Project: world-mortality-analysis

## Title
World Mortality Analysis

## Status
done

## Summary
An exploratory analysis of global mortality data with an interactive dashboard, for anyone exploring causes of death globally and in Nigeria.

## Stack
- SQL
- Power Query
- Tableau

## What I built
- The SQL queries and aggregation.
- The Power Query reshaping.
- The Tableau dashboard.

## Verified results
- A finding rather than a performance metric: the analysis covers the leading causes of death globally and in Nigeria, and shows a clear rise in deaths from drug use disorders.

## Links
- Write-up: https://medium.com/@Victor_Odunsi/sql-and-tableau-project-exploratory-data-analysis-on-world-death-data-5e3549f1cafc

# Project: nashville-housing-cleanup

## Title
Nashville Housing Cleanup

## Status
done

## Summary
End-to-end SQL cleaning of a real estate dataset to make it ready for analysis.

## Stack
- SQL
- CTEs
- Window functions

## What I built
- Standardised dates.
- Recovered missing addresses with self joins.
- Split composite address fields.
- Normalised categorical values.
- Removed duplicates.

## Links
- Source: https://github.com/Victor-Odunsi/SQL-data-cleaning

# Project: meeting-follow-up

## Title
Meeting follow-up automation

## Status
done

## Summary
Contract work. Records meetings, summarises them, extracts action items, assigns owners and sends reminders, for a team that was writing up and chasing action items by hand.

## Stack
- Python
- FastAPI
- GCP serverless containers
- Managed message queue
- Document database
- LLM
- CI

## What I built
- Designed and built it end to end.
- Verified webhooks, with a queue that keeps AI work off the request path.
- Atomic locks so each meeting is processed once, plus capped retries and checkpointing.
- Structured logging and monitoring metrics.
- An owner accept or reject step before tasks are saved.
- A hand-labelled golden dataset, an LLM judge calibrated against it, and back-translation checks that catch invented tasks.

## Verified results
- Removed manual follow-up.
- Over 100 unit tests run in CI against mocked external services.

# Project: reporting-automation

## Title
Marketing analytics and AI reporting platform

## Status
done

## Summary
Contract work. Pulls advertising, search and analytics data into a warehouse on a schedule and generates client reports on request, for agency analysts who were building reports by hand.

## Stack
- GCP
- Python
- dbt
- LangGraph
- LangSmith
- MCP
- sqlglot

## What I built
- Audited the manual process and built the automation in stages, from a script-based MVP to an MCP server over the warehouse and a slide renderer.
- An idempotent ETL pipeline and layered dbt project, fixing pagination truncation, schema drift and a KPI weighting error.
- A LangGraph multi-agent layer for analyst questions, with separate intent, text-to-SQL and validation stages.

## Verified results
- Analysts no longer pull data by hand to build reports.

# Project: data-isolation

## Title
Per-client data isolation for an LLM agent

## Status
done

## Summary
Contract work, part of the reporting platform. Stops an LLM reporting agent from reading one client's data while working on another's report, even under prompt injection or a plain model mistake.

## Stack
- sqlglot
- IAM and data-layer permissions
- LangSmith

## What I built
- Redesigned isolation out of the prompt and into three layers: AST-validated queries, session-scoped access and per-client permissions on the data layer.
- An adversarial eval suite that tries to cross client boundaries.

## Verified results
- Isolation is enforced by the system rather than the prompt, and the adversarial suite checks that every crossing attempt is refused.

# Project: anomaly-alerting

## Title
Performance anomaly alerting

## Status
done

## Summary
Contract work, built with an analytics team. Flags unusual changes in each client's web analytics, so analysts do not have to watch every dashboard.

## Stack
- Python
- Z-scores
- Team messaging alerts

## What I built
- Built with the analytics team: each day is compared with the same weekday a week earlier, and a z-score beyond 2 in either direction sends an alert.

## Verified results
- When signups declined on one account, the team was alerted the day after the decline began, before the client noticed.

# Project: workflow-automation

## Title
Self-hosted workflow automation

## Status
done

## Summary
Contract work. Connects website forms, a CRM, calendar bookings and team alerts for an agency.

## Stack
- n8n
- Docker Compose
- PostgreSQL
- nginx
- GCP
- Webhooks

## What I built
- Self-hosted the n8n instance and wired the integrations.

# Project: turnaround-time-reporting

## Title
Turnaround time reporting

## Status
done

## Summary
Built while working in a medical laboratory. Turns raw lab-system Excel exports into a turnaround-time report by department and then by site, for lab stakeholders.

## Stack
- Python
- pandas
- seaborn
- PDF export

## What I built
- The full pipeline: parse and clean, calculate turnaround time per sample, aggregate, chart and export to PDF.

## Verified results
- The report is generated automatically and was used for weekly strategic decisions.

## Links
- Case study: https://victor-odunsi.pages.dev/work/turnaround-time-reporting/

# Project: document-expiry-alerts

## Title
Document expiry alerts

## Status
done

## Summary
Built while working in a medical laboratory. Emails the quality team two days before any controlled quality-system document expires.

## Stack
- Python
- pandas
- smtplib

## What I built
- The script that reads every document's expiry date, checks it daily and sends the alert.

## Verified results
- Replaced hand-tracking of almost 50 document expiry dates.

## Links
- Case study: https://victor-odunsi.pages.dev/work/document-expiry-alerts/
