# 🛡️ SBOMGuard Enterprise Platform

**Automated Framework for SBOM Generation, Vulnerability Analysis, and Supply Chain Risk Assessment**

> **MCA Major Project — Cybersecurity & DevSecOps Platform**  
> **Chanakya University** | Sep 2026 – Nov 2026  
> **Milestone:** Production-Ready Enterprise Platform  

Please refer to the complete platform documentation and source code in the [`SBOMGuard/`](./SBOMGuard) directory:

- 📖 **Comprehensive Architecture & Deployment Guide**: [SBOMGuard/README.md](./SBOMGuard/README.md)
- 📊 **Benchmark Performance & Accuracy Report**: [SBOMGuard/docs/BENCHMARK_REPORT.md](./SBOMGuard/docs/BENCHMARK_REPORT.md)
- 🐳 **One-Command Docker Setup**: `docker compose up -d`
- 🧪 **Test Suite**: 95 tests passing with 86% statement coverage (`pytest tests/`)
- 📁 **Standardized Manifest Formats**: Python (`.txt`), Node.js (`.json`), Java (`.xml`)

---

## 📝 Recent Platform Enhancements
1. **Manifest Standardization**: Standardized strictly on `.txt` (`requirements.txt`), `.json` (`package.json`), and `.xml` (`pom.xml`).
2. **Browser Launcher**: Single horizontal bar on Generate SBOM with Chrome, Firefox, and Safari in matching teal block styling.
3. **Vulnerability Scan Auto-Load & Search**: Auto-loads scans on mount, real-time search with instant `Enter` key execution.
4. **Interactive Diff & Version Drift**: Real-time search with `Enter` key execution for Base and Target releases with auto-comparison.
5. **Security Insights Module**: Dedicated dashboard for CISA KEV exploitation radar, FIRST EPSS probabilities, and risk metrics.
6. **Remediation Center**: Simplified single "Apply Fix" flow, copyable CLI commands, and live syntax-highlighted git diff.
7. **Cleaned Header & Navigation**: Removed database status pill from navbar and badge tags from sidebar items.
8. **Universal Platform Neutrality**: Full platform independence with zero platform-specific references.
