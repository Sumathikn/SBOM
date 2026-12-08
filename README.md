# 🛡️ SBOMGuard Enterprise Platform

**Automated Framework for SBOM Generation, Vulnerability Analysis, and Supply Chain Risk Assessment**

> **MCA Major Project — Cybersecurity & DevSecOps Platform**  
> **Chanakya University** | Sep 2026 – Nov 2026  
> **Milestone:** Production-Ready Enterprise Platform  

Please refer to the complete platform documentation and source code in the [`SBOMGuard/`](./SBOMGuard) directory:

- 📖 **Comprehensive Architecture & Deployment Guide**: [SBOMGuard/README.md](./SBOMGuard/README.md)
- 📊 **Benchmark Performance & Accuracy Report**: [SBOMGuard/docs/BENCHMARK_REPORT.md](./SBOMGuard/docs/BENCHMARK_REPORT.md)
- 🐳 **One-Command Docker Setup**: `docker compose up -d`
- 🧪 **Test Suite**: Unit, integration, format (CycloneDX, SPDX, SWID), API, and CLI tests (`pytest tests/`)
- 📁 **Standardized Manifest & Output Formats**: Manifests `.txt`, `.json`, `.xml` → **CycloneDX v1.5**, **SPDX v2.3**, and **SWID (ISO/IEC 19770-2)** JSON/XML

---

## 📝 Recent Platform Enhancements
1. **ISO/IEC 19770-2 SWID Support**: Full SWID JSON corpus tag and XML generation (`generate_swid`, `generate_swid_xml`), CLI `--format swid`, API export (`/api/v1/sbom/download/{id}?as_xml=true`), UI format selector, and Repository filtering across the platform.
2. **Reliable Web Manifest Fetcher**: Supports repository root URLs (`https://github.com/owner/repo`), GitHub/GitLab `/blob/` URLs, and raw links using `certifi`-backed TLS verification, `Enter`-key submission, and HTML-response validation.
3. **Dark Teal-Navy & Crisp Light UI**: High-contrast dark teal-navy theme (`#062634`) and high-contrast light theme with unmistakable active selection styling (`.control-active`), custom vector SVG logo, responsive card layouts, and cross-platform Command Palette (`Ctrl+K`, `Cmd+K`, `/`).
4. **Streamlined Navigation**: Manual push-layout collapsible sidebar (`w-[68px]` ↔ `w-[268px]`), clean top bar, and distraction-free module views across Dashboard, Generate SBOM, Repository, Vulnerability Scan, Diff & Version Drift, Security Insights, and Remediation Center.
5. **Universal Platform Neutrality**: Full cross-platform shortcut support and clean platform-neutral documentation.
