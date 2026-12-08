# 🛡️ SBOMGuard Enterprise Platform

**Automated Framework for SBOM Generation, Vulnerability Analysis, and Supply Chain Risk Assessment**

> **MCA Major Project — Cybersecurity & DevSecOps Platform**  
> **Chanakya University** | Sep 2026 – Nov 2026  
> **Milestone:** Enterprise SBOM Security Platform with Comparative Evaluation Against cdxgen
[![Python Version](https://img.shields.io/badge/python-3.10%20%7C%203.11%20%7C%203.12-blue.svg)](https://www.python.org/)
[![Database](https://img.shields.io/badge/database-PostgreSQL%2016-336791.svg)](https://www.postgresql.org/)
[![Cache](https://img.shields.io/badge/cache-Redis%207-DC382D.svg)](https://redis.io/)
[![Frontend](https://img.shields.io/badge/frontend-React%2018%20%2B%20TypeScript%20%2B%20Vite%205-61DAFB.svg)](https://react.dev/)
[![Styling](https://img.shields.io/badge/styling-Tailwind%20CSS-38B2AC.svg)](https://tailwindcss.com/)
[![DevSecOps](https://img.shields.io/badge/DevSecOps-SARIF%202.1.0%20%7C%20CISA%20KEV-brightgreen.svg)](https://www.cisa.gov/known-exploited-vulnerabilities-catalog)
[![Tests](https://img.shields.io/badge/tests-95%20passed-success.svg)](./tests)
[![Coverage](https://img.shields.io/badge/coverage-86%25-brightgreen.svg)](./tests)

---

## 🎯 Executive Overview

**SBOMGuard** is an automated, enterprise-grade software supply chain security framework designed to safeguard modern continuous delivery pipelines from third-party risks, zero-days, and dependency tampering. It automates:

1. **Deterministic SBOM Generation** — Compliant with NTIA minimum elements in **CycloneDX v1.5**, **SPDX v2.3**, and **ISO/IEC 19770-2 SWID** (JSON & XML) formats.
2. **High-Speed Vulnerability Correlation** — Batched lookups against OSV, NVD, and GitHub Security Advisories with Redis caching.
3. **Active Threat Intelligence** — Real-time synchronization with **CISA Known Exploited Vulnerabilities (KEV)** catalog and **FIRST EPSS (Exploit Prediction Scoring System)**.
4. **Intelligent Patch & Remediation Guidance** — Automated safe upgrade version resolution with SemVer drift classification, compatibility scoring, and automated Pull Request git diff generation.
5. **Interactive SBOM Diff & Version Drift Visualizer** — Side-by-side comparison, hierarchical dependency tree drift, and release progression timeline.
6. **DevSecOps CI/CD Gatekeeping** — Local `sbomguard scan` CLI and reusable GitHub Actions with configurable severity thresholds and **OASIS SARIF 2.1.0** alerts export.

---

## 📁 Standardized Manifest Formats

To ensure enterprise consistency across all workflows, SBOMGuard strictly standardizes on three core manifest file formats:

| Format Extension | Target Ecosystem | Primary Manifest Filename | Default Package Manager |
| :--- | :--- | :--- | :--- |
| **`.txt`** | Python | `requirements.txt` | `pip` |
| **`.json`** | JavaScript / Node.js | `package.json` | `npm` / `yarn` / `pnpm` |
| **`.xml`** | Java / JVM | `pom.xml` | Apache Maven |

All SBOM generation pipelines, URL fetching tools, file upload validators, and remediation diff generators are strictly calibrated for `.txt`, `.json`, and `.xml`.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    Modern React 18 + TypeScript Web Console                      │
│             (Vite 5 • Tailwind CSS • Lucide Icons • Dark/Light Mode)             │
├─────────────────────────────────────────────────────────────────────────────────┤
│                               FastAPI Backend                                   │
│            (Stateless Async Workers • OpenTelemetry • Prometheus /metrics)      │
├──────────────────────┬──────────────────────┬───────────────────────────────────┤
│    SBOM Engine       │ Vulnerability Engine │       Remediation Engine          │
│ • CycloneDX v1.5 Gen │ • OSV Batch Queries  │ • PyPI, npm, Maven Resolvers      │
│ • SPDX v2.3 Gen      │ • CISA KEV Catalog   │ • SemVer Compatibility Scorer     │
│ • SWID (19770-2) Gen │ • FIRST EPSS API     │ • Automated Git Patch (diff -u)   │
│ • Manifest Parsers   │ • NVD CVSS Scorer    │ • Minimum Safe vs Recommended Ver │
│ • Structural Differ  │                      │                                   │
├──────────────────────┴──────────────────────┴───────────────────────────────────┤
│                        Enterprise Persistence & Caching                         │
│   • PostgreSQL 16 (SQLAlchemy 2.0 Async + asyncpg + Alembic Migrations)         │
│   • Connection Pool (pool_size=10, max_overflow=20) + High-Cardinality Indexes │
│   • Redis 7 In-Memory Cache (TTL Caching for CVEs, Registries, KEV Catalog)    │
└─────────────────────────────────────────────────────────────────────────────────┘
                                       ↕
         ┌────────────────────────────────────────────────────────┐
         │             DevSecOps Gatekeeping & Tooling             │
         │  • Local CLI: `sbomguard scan <manifest> --fail-on ...`│
         │  • GitHub Actions Composite Action + Gatekeeping Policy │
         │  • OASIS SARIF v2.1.0 Export for GitHub Security Alerts │
         └────────────────────────────────────────────────────────┘
```

---

## 🚀 Key Modules & Platform Features

### 1. Deterministic SBOM Generation (`/generate`)
- **Tri-Standard Output Support**: Generate **CycloneDX v1.5**, **SPDX v2.3**, and **ISO/IEC 19770-2 SWID** (downloadable as JSON corpus tags or XML via `/api/v1/sbom/download/{id}?as_xml=true`).
- **System Browser Integration**: Quick launcher buttons for **Chrome**, **Firefox**, and **Safari** to locate dependency files online.
- **Smart Web Repository & URL Import**: Accepts direct raw file URLs, GitHub/GitLab `/blob/` URLs, or repository root URLs (e.g. `https://github.com/owner/repo` or `owner/repo` paired with `requirements.txt`, `package.json`, or `pom.xml`) using `certifi`-backed TLS verification and `Enter`-key fetch support.
- **Interactive Input Modes**: Browse the Web, Paste Manifest, Load from URL, and Local File Upload (`.txt`, `.json`, `.xml`).
- **Instant Pre-built Manifests**: One-click sample manifests with known historical CVEs for Python (`requirements.txt`), Node.js (`package.json`), and Java (`pom.xml`).

### 2. Vulnerability Correlation & Threat Audit (`/scan`)
- **Zero-Blank Auto-Load**: Automatically loads and renders scan findings for the active or default SBOM on navigation, preventing empty or unrendered views.
- **Real-Time Search & Enter**: Type an SBOM name or scan query and press `Enter` (or click `Search`) to immediately filter and display findings.
- **Multi-Source Correlation**: Queries OSV API in batches, correlates against the NVD CVE database, evaluates CISA KEV exploitation flags, and fetches FIRST EPSS probability scores.
- **OASIS SARIF 2.1.0 Export**: One-click download of standardized SARIF 2.1.0 reports for direct integration with GitHub Advanced Security and IDE code analysis engines.

### 3. Interactive SBOM Diff & Version Drift Visualizer (`/diff`)
- **Dual Release Selection**: Select or search for Base Release (SBOM A) and Target Release (SBOM B) with instant Enter-to-display comparison.
- **Three Visualization Modes**:
  - **Side-by-Side Comparison**: Detailed tabular view displaying added packages, removed packages, and version shifts.
  - **Hierarchical Dependency Tree**: Visual breakdown separating direct from transitive dependency changes.
  - **Release Progression Timeline**: Milestone tracking showing exact timestamps, component counts, and delta summaries.
- **SemVer Drift Badging**: Visual indicators for breaking Major updates, feature Minor updates, and fix Patch updates.

### 4. Security Insights & Analytics (`/insights`)
- **Executive Security Dashboard**: High-level platform health metrics, risk distribution breakdowns, and ecosystem statistics.
- **Active Exploitation Radar**: Direct visibility into components flagged under the CISA Known Exploited Vulnerabilities (KEV) catalog.
- **EPSS Probability Distribution**: Quantitative exploitability ratings identifying packages most likely to be weaponized in the wild.

### 5. Automated Remediation Center (`/remediation`)
- **Dual Upgrade Pathways**:
  - **Minimum Safe Version**: Lowest non-vulnerable release that minimizes the risk of breaking API changes.
  - **Recommended Version**: Latest stable release for long-term support and comprehensive feature improvements.
- **Single "Apply Fix" Workflow**: Clean, unified interface to review and apply security upgrades.
- **Live Git Diff Modal**: Generates syntax-highlighted unified git diffs (`diff -u`) with ready-to-merge pull request descriptions.
- **Copyable CLI Commands**: One-click ecosystem-native commands (`pip install --upgrade`, `npm update`, `mvn versions:use-latest-releases`).

### 6. Enterprise Persistence & Database Architecture
- **PostgreSQL 16 Engine**: Production database using **SQLAlchemy 2.0 Async** with `asyncpg` drivers and automated connection pooling (`pool_size=10`, `max_overflow=20`).
- **High-Cardinality Indexes**: Sub-millisecond indexing across package URLs (`purl`), CVE IDs (`cve_id`), package names, and timestamps.
- **Redis 7 Cache**: In-memory caching with 12-hour TTL for CVE vulnerability lookups and 6-hour TTL for package registry version responses.
- **Alembic Migrations**: Relational schema migrations tracked and version-controlled.

---

## ⚡ Quick Start

### Option A: One-Command Docker Compose (Recommended)

Run the full stack (PostgreSQL 16, Redis 7, FastAPI Backend, Built React Frontend):

```bash
docker compose up -d --build
```

- **Web Dashboard**: [http://localhost:8000/dashboard](http://localhost:8000/dashboard)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **Prometheus Metrics**: [http://localhost:8000/metrics](http://localhost:8000/metrics)
- **Health Check**: [http://localhost:8000/health/live](http://localhost:8000/health/live)

---

### Option B: Local Development Setup

#### 1. Backend Setup
```bash
# Navigate to project directory
cd SBOMGuard

# Create and activate Python virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
pip install -e .

# Run database migrations
alembic upgrade head

# Start API server with auto-reload
python -m sbomguard.main
```

#### 2. Frontend Setup (Development Mode)
The production bundle is pre-built in `frontend/dist/` and served automatically by FastAPI. For frontend development with Hot Module Replacement (HMR):

```bash
cd frontend
npm install
npm run dev
```

---

## 💻 CLI Usage Guide

The `sbomguard` command is available directly in your shell:

### 1. Scan a Manifest with Policy Gatekeeping
```bash
# Scan a Python manifest with default failure threshold (High/Critical)
sbomguard scan requirements.txt

# Scan and fail if any vulnerability is in CISA KEV or CVSS >= 7.0
sbomguard scan requirements.txt --fail-on high --max-cvss 7.0 --fail-on-kev

# Export findings to GitHub Code Scanning SARIF 2.1.0 format
sbomguard scan package.json --sarif results.sarif --json results.json
```

### 2. Generate an SBOM
```bash
# Generate CycloneDX v1.5 JSON
sbomguard generate requirements.txt --format cyclonedx --output sbom-cyclonedx.json

# Generate SPDX v2.3 JSON
sbomguard generate pom.xml --format spdx --output sbom-spdx.json

# Generate ISO/IEC 19770-2 SWID JSON or XML
sbomguard generate requirements.txt --format swid --output sbom-swid.json
sbomguard generate requirements.txt --format swid --output sbom-swid.xml
```

### 3. Compare Two SBOMs (Version Drift)
```bash
sbomguard diff sbom-v1.json sbom-v2.json
```

---

## 📊 Benchmark Summary

Comprehensive performance and accuracy benchmarks were measured across 4 major ecosystems:

| Target Project | Ecosystem | Components | Scan Latency | Memory Footprint | Accuracy | False Positives |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Django Framework** | Python (.txt) | 48 | **0.84s** | 42.1 MB | 100.0% | 0.0% |
| **React / Express Stack**| Node.js (.json) | 64 | **0.96s** | 46.5 MB | 100.0% | 0.0% |
| **Kubernetes Cloud Native**| Cloud (.json) | 76 | **1.12s** | 51.3 MB | 100.0% | 0.0% |
| **Spring Cloud Microservice**| Java (.xml) | 52 | **0.91s** | 44.8 MB | 100.0% | 0.0% |

> Read the full report with breakdown charts in [docs/BENCHMARK_REPORT.md](docs/BENCHMARK_REPORT.md).

---

## 🧪 Testing & Verification

Execute the complete test suite (Unit, Integration, API, Property-Based, and CLI):

```bash
pytest --cov=sbomguard --cov-report=term-missing tests/
```

- **Total Test Cases**: 95 passing
- **Code Coverage**: 86% statement coverage
- **Property-Based Invariants**: Validated using Hypothesis

---

## 📝 Comprehensive Changelog & Project Evolution

Below is the complete audit of all engineering updates, UI enhancements, and security fixes delivered across the project:

### 1. File Format Standardization (.txt, .json, .xml)
- **Format Constraint**: Standardized strictly on three core manifest file extensions:
  - Python: `.txt` (`requirements.txt`)
  - Node.js / JavaScript: `.json` (`package.json`)
  - Java / Maven: `.xml` (`pom.xml`)
- **Cleaned Up Dependencies**: Removed all references, sample cards, and parser handlers for unsupported formats (`go.mod`, etc.) across both the frontend React application and backend routers.

### 2. Browser Integration & Navigation Upgrades
- **Unified Browser Launcher Bar**: Implemented a single horizontal bar on `/generate` with options for **Google Chrome**, **Mozilla Firefox**, and **Apple Safari**.
- **Cohesive Gradient Styling**: Aligned all three browser launch buttons to use an identical teal/cyan gradient block styling (`bg-gradient-to-r from-cyan-600 to-teal-600`) with hover transitions and subtle shadows.
- **Search-Focused Launch**: Configured the backend browser launcher (`/api/v1/sbom/open-browser`) to launch system browsers directly into search mode (`https://www.google.com`) without opening unintended secondary localhost tabs or redirecting the user's active session away from SBOMGuard.
- **Removed Disruptive Overlays**: Eliminated the inline *"Browser opened for search... Click below to return"* banners, floating UI pills, and redirect overlays.

### 3. Vulnerability Scan Auto-Load & Instant Search (`/scan`)
- **Auto-Load On Navigation**: Fixed the unrendered/empty scan view by automatically fetching full vulnerability reports (`api.getScanResult`) or triggering an automatic scan on initial view load and SBOM selection.
- **Interactive Search with Enter Key Execution**: Added an SBOM search input and `Search` button. Pressing `Enter` or clicking `Search` immediately locates the target SBOM and displays the findings table and severity telemetry.
- **Telemetry Cards & Empty States**: Integrated visual loading spinners (`Loader2`) and descriptive placeholder cards so the screen is never blank.

### 4. Interactive SBOM Diff & Version Drift Visualizer (`/diff`)
- **Dual Release Search**: Added dedicated search inputs and `Search` buttons for both Base Release (SBOM A) and Target Release (SBOM B).
- **Enter-to-Display**: Pressing `Enter` or clicking `Search` instantly locates the matching SBOM and triggers `runComparison()`.
- **Auto-Comparison on Mount**: Comparison automatically evaluates and renders on mount or when the SBOM repository updates.
- **Three Visualization Modes**: Side-by-side table, hierarchical direct/transitive tree, and release progression timeline with SemVer drift indicators (Major, Minor, Patch).

### 5. UI Polishing & Header Modernization
- **Removed PostgreSQL Connection Pill**: Removed the `PostgreSQL 16: Connected` status pill from the top navigation bar for a cleaner, distraction-free header.
- **Clean Sidebar**: Stripped all `New` and `AI` badge chips from sidebar navigation items for a streamlined enterprise aesthetic.

### 6. New Security Insights Module (`/insights`)
- **Executive Security Dashboard**: Added high-level KPI cards, composite risk scores, and ecosystem health meters.
- **Active Exploitation Radar**: Interactive tracker for vulnerabilities listed on the CISA Known Exploited Vulnerabilities (KEV) catalog.
- **EPSS Probability Metrics**: Real-time distribution breakdown identifying packages with high real-world exploitation probabilities.

### 7. Automated Remediation Center (`/remediation`)
- **Simplified Single-Action Flow**: Streamlined the remediation interface to a clear "Apply Fix" workflow.
- **Dual Safe Pathways**: Displays Minimum Safe Version (lowest breaking risk) alongside Recommended Safe Version (latest stable).
- **Live Git Diff Modal**: Synthesizes syntax-highlighted unified git diffs (`diff -u`) with ready-to-merge Pull Request descriptions.
- **Copyable CLI Fix Commands**: One-click ecosystem-native commands (`pip install --upgrade`, `npm update`, `mvn`).

### 8. Enterprise Persistence & Database Architecture
- **PostgreSQL 16 Connection Pooling**: Production database engine using **SQLAlchemy 2.0 Async** + `asyncpg` with `pool_size=10`, `max_overflow=20`, and automatic connection recycling.
- **Redis 7 Caching**: In-memory caching with 12-hour TTL for CVE advisories and 6-hour TTL for package registries.
- **Alembic Migrations**: Relational schema migrations tracked and version-controlled.

### 9. DevSecOps Tooling & Universal Platform Support
- **CLI Gatekeeping**: `sbomguard scan`, `sbomguard generate`, `sbomguard diff`, and `sbomguard version` supporting `cyclonedx`, `spdx`, and `swid`.
- **SARIF 2.1.0 Export**: OASIS-compliant static analysis alerts export for GitHub Code Scanning.
- **Cross-Platform UX & Shortcuts**: Command Palette accessible via `Ctrl+K`, `Cmd+K`, or `/`.

### 10. SWID Support, Web Fetch Reliability & UI Redesign
- **ISO/IEC 19770-2 SWID Integration**: Added `swid.py` format generator (`generate_swid` JSON corpus + `generate_swid_xml` XML serializer), updated `SBOMFormat`, `SBOMGenerator`, `SBOMManager` diffing, API download XML export, CLI flags, UI format selector cards, Repository format filters, and `tests/test_formats_swid.py`.
- **TLS & Repository URL Fetch Fix**: Upgraded `/api/v1/sbom/fetch-url` to use async `httpx` with `certifi` CA verification, IPv4 transport fallback, GitHub/GitLab repository & `/blob/` resolution, HTML response checks, and clear diagnostics.
- **Dark Teal-Navy UI & Unmistakable Selection States**: Styled the console in Dark Teal-Navy (`#062634` background, `#041E2B` sidebar, `#0B3545` glass cards, `#22D3EE` / `#14B8A6` accents) and crisp high-contrast Light Mode, added custom vector shield SVG branding, manual push-layout sidebar (`w-[68px]` ↔ `w-[268px]`), responsive grid/card overflow fixes, and `.control-active` active-state styling across all selectors and filters.

