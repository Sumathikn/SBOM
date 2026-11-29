import React, { useState, useEffect } from "react";
import {
  Wrench,
  Flame,
  CheckCircle2,
  AlertTriangle,
  GitPullRequest,
  Check,
  Copy,
  ArrowRight,
  ShieldAlert,
  X,
  FileCode,
  Terminal,
  ChevronDown,
  Loader2,
  Package,
  ArrowUpCircle,
} from "lucide-react";
import { ScanResult, RemediationGuidance, PatchResult } from "../types";
import { api } from "../services/api";

interface RemediationProps {
  scans: ScanResult[];
}

export const RemediationGuidanceView: React.FC<RemediationProps> = ({ scans }) => {
  const [selectedScanId, setSelectedScanId] = useState<string>(
    scans.length > 0 ? scans[0].id : ""
  );
  const [guidanceList, setGuidanceList] = useState<RemediationGuidance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fix panel state
  const [activeFixIdx, setActiveFixIdx] = useState<number | null>(null);
  const [patchResult, setPatchResult] = useState<PatchResult | null>(null);
  const [generatingPatch, setGeneratingPatch] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState<number | null>(null);
  const [copiedDiff, setCopiedDiff] = useState(false);
  const [copiedUpgrade, setCopiedUpgrade] = useState(false);

  // Filter state
  const [severityFilter, setSeverityFilter] = useState<string>("all");

  useEffect(() => {
    if (selectedScanId) {
      loadGuidance(selectedScanId);
    }
  }, [selectedScanId]);

  const loadGuidance = async (scanId: string) => {
    setLoading(true);
    setError(null);
    setActiveFixIdx(null);
    setPatchResult(null);
    try {
      const data = await api.getRemediationPlan(scanId);
      const list = Array.isArray(data)
        ? data
        : ((data as any)?.guidances || (data as any)?.data || []);
      setGuidanceList(list);
      if (list.length === 0) {
        const raw = data as any;
        if (raw?.errors?.length > 0) {
          setError(`Remediation engine encountered errors: ${raw.errors.slice(0, 3).join("; ")}`);
        }
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || err.message || "Failed to load remediation guidance");
      setGuidanceList([]);
    } finally {
      setLoading(false);
    }
  };

  const copyText = (text: string, setter: (v: boolean) => void) => {
    navigator.clipboard.writeText(text);
    setter(true);
    setTimeout(() => setter(false), 2000);
  };

  const handleApplyFix = async (idx: number) => {
    setActiveFixIdx(idx);
    setPatchResult(null);
  };

  const handleGeneratePatch = async (item: RemediationGuidance) => {
    setGeneratingPatch(true);
    try {
      const filename = item.ecosystem === "pypi" ? "requirements.txt" : item.ecosystem === "npm" ? "package.json" : item.ecosystem === "maven" ? "pom.xml" : "manifest.txt";
      const content = `${item.component_name}==${item.current_version}`;
      const res = await api.generateManifestPatch(selectedScanId, filename, content);
      setPatchResult(res);
    } catch (err: any) {
      setError("Failed to generate patch: " + (err?.message || "Unknown error"));
    } finally {
      setGeneratingPatch(false);
    }
  };

  const selectedScan = scans.find(s => s.id === selectedScanId);

  // Severity of guidance item
  const getGuidanceSeverity = (item: RemediationGuidance): string => {
    if (item.has_cisa_kev) return "critical";
    if (item.max_epss_score >= 0.5) return "critical";
    if (item.max_epss_score >= 0.25) return "high";
    if (item.breaking_change_risk === "high") return "high";
    if (item.breaking_change_risk === "medium") return "medium";
    return "low";
  };

  const getSeverityBadge = (item: RemediationGuidance) => {
    const sev = getGuidanceSeverity(item);
    const styles: Record<string, string> = {
      critical: "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 border-rose-300 dark:border-rose-800",
      high: "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-800",
      medium: "bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400 border-yellow-300 dark:border-yellow-800",
      low: "bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-800",
    };
    return (
      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${styles[sev] || styles.low}`}>
        {sev}
      </span>
    );
  };

  const filteredGuidance = severityFilter === "all"
    ? guidanceList
    : guidanceList.filter(item => getGuidanceSeverity(item) === severityFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Wrench className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          Fix Recommendations
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Select a scan, review vulnerable packages, and apply fixes with one click.
        </p>
      </div>

      {/* Scan Selector */}
      <div className="glass-card p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 space-y-3">
        <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Select Scan:</label>
        <div className="relative">
          <select
            value={selectedScanId}
            onChange={(e) => setSelectedScanId(e.target.value)}
            className="w-full bg-white dark:bg-slate-900/90 text-sm text-slate-900 dark:text-slate-100 rounded-xl px-4 py-3 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-purple-500 font-mono appearance-none pr-10"
          >
            {scans.length > 0 ? (
              scans.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.sbom_name || "SBOM Scan"} — {new Date(s.scanned_at).toLocaleDateString()} — {s.total_vulnerabilities} vulnerabilities
                </option>
              ))
            ) : (
              <option value="">No scans available — run a vulnerability scan first</option>
            )}
          </select>
          <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {selectedScan && (
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono pt-1">
            <span className="text-slate-500 dark:text-slate-400">
              Total: <strong className="text-slate-900 dark:text-white">{selectedScan.total_vulnerabilities}</strong> vulnerabilities
            </span>
            {selectedScan.critical_count > 0 && (
              <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 font-bold">
                {selectedScan.critical_count} Critical
              </span>
            )}
            {selectedScan.high_count > 0 && (
              <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 font-bold">
                {selectedScan.high_count} High
              </span>
            )}
            {selectedScan.medium_count > 0 && (
              <span className="px-2 py-0.5 rounded bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400 border border-yellow-200 dark:border-yellow-800 font-bold">
                {selectedScan.medium_count} Medium
              </span>
            )}
          </div>
        )}
      </div>

      {/* Severity Filter Chips */}
      {guidanceList.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Filter:</span>
          {["all", "critical", "high", "medium", "low"].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                severityFilter === sev
                  ? "bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-800"
                  : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
              }`}
            >
              {sev === "all" ? `All (${guidanceList.length})` : sev.charAt(0).toUpperCase() + sev.slice(1)}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="text-center py-12 text-slate-500 dark:text-slate-400 font-mono text-sm flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          Loading fix recommendations...
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Vulnerable Package Cards */}
      {!loading && filteredGuidance.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGuidance.map((item, idx) => {
            const originalIdx = guidanceList.indexOf(item);
            const isActive = activeFixIdx === originalIdx;

            return (
              <div
                key={idx}
                className={`rounded-2xl border transition-all ${
                  item.has_cisa_kev
                    ? "border-rose-300 dark:border-rose-800/80 bg-white dark:bg-slate-900/60 shadow-md shadow-rose-100/50 dark:shadow-none"
                    : isActive
                    ? "border-purple-400 dark:border-purple-600 bg-white dark:bg-slate-900/80 shadow-md shadow-purple-100/50 dark:shadow-none"
                    : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-purple-300 dark:hover:border-purple-700/50"
                }`}
              >
                {/* Card Header */}
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Package className="w-4 h-4 text-purple-500 dark:text-purple-400 shrink-0" />
                        <span className="text-sm font-bold text-slate-900 dark:text-white font-mono truncate">{item.component_name}</span>
                        {item.has_cisa_kev && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-800 flex items-center gap-0.5">
                            <Flame className="w-2.5 h-2.5" /> KEV
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.ecosystem} • {item.vulnerabilities_count} CVE(s) fixed
                      </div>
                    </div>
                    {getSeverityBadge(item)}
                  </div>

                  {/* Version Info */}
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      v{item.current_version}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400 shrink-0" />
                    <span className="px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                      v{item.recommended_version}
                    </span>
                  </div>

                  {/* Apply Fix Button */}
                  <button
                    onClick={() => handleApplyFix(originalIdx)}
                    className={`w-full py-2.5 rounded-xl font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-2 ${
                      isActive
                        ? "bg-purple-600 text-white hover:bg-purple-500 shadow-lg shadow-purple-500/20"
                        : "bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-200 dark:hover:bg-purple-900"
                    }`}
                  >
                    <ArrowUpCircle className="w-4 h-4" />
                    {isActive ? "Fix Panel Open ↓" : "Apply Fix"}
                  </button>
                </div>

                {/* Expanded Fix Panel */}
                {isActive && (
                  <div className="border-t border-purple-200 dark:border-purple-800/60 p-4 space-y-3 bg-purple-50/30 dark:bg-purple-950/10">
                    {/* Upgrade Command */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider">Upgrade Command</label>
                      <div className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs">
                        <code className="text-slate-800 dark:text-slate-300 overflow-x-auto whitespace-nowrap pr-2">
                          {item.upgrade_command}
                        </code>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(item.upgrade_command);
                            setCopiedUpgrade(true);
                            setTimeout(() => setCopiedUpgrade(false), 2000);
                          }}
                          className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-transparent transition shrink-0 cursor-pointer"
                          title="Copy upgrade command"
                        >
                          {copiedUpgrade ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    {/* Generate Patch */}
                    <button
                      onClick={() => handleGeneratePatch(item)}
                      disabled={generatingPatch}
                      className="w-full py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-2 hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50"
                    >
                      {generatingPatch ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Generating Diff...
                        </>
                      ) : (
                        <>
                          <GitPullRequest className="w-3.5 h-3.5" />
                          Generate Git Diff
                        </>
                      )}
                    </button>

                    {/* Patch Result */}
                    {patchResult && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <FileCode className="w-3 h-3" /> Unified Diff
                          </span>
                          <button
                            onClick={() => copyText(patchResult.unified_diff, setCopiedDiff)}
                            className="text-[10px] text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 flex items-center gap-1 font-mono cursor-pointer"
                          >
                            {copiedDiff ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            {copiedDiff ? "Copied!" : "Copy Diff"}
                          </button>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-900 text-slate-200 dark:bg-slate-950 font-mono text-[11px] border border-slate-700 dark:border-slate-800 max-h-40 overflow-y-auto">
                          <pre className="text-slate-300 whitespace-pre">
                            {patchResult.unified_diff.split("\n").map((line, i) => {
                              let color = "text-slate-400";
                              if (line.startsWith("+")) color = "text-emerald-400 font-bold";
                              if (line.startsWith("-")) color = "text-rose-400 font-bold";
                              if (line.startsWith("@")) color = "text-cyan-400";
                              return <div key={i} className={color}>{line}</div>;
                            })}
                          </pre>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-2">
                          <Terminal className="w-3 h-3" />
                          Apply locally: <code className="text-cyan-600 dark:text-cyan-400 font-mono">git apply patch.diff</code>
                        </div>
                      </div>
                    )}

                    {/* Close panel */}
                    <button
                      onClick={() => { setActiveFixIdx(null); setPatchResult(null); }}
                      className="w-full py-1.5 rounded-lg text-[10px] text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition cursor-pointer"
                    >
                      Close Fix Panel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!loading && guidanceList.length === 0 && (
        <div className="glass-card rounded-2xl p-12 text-center border border-slate-200/90 dark:border-slate-800 space-y-3">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 dark:text-emerald-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">All Clear — No Vulnerable Components</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            All components in the selected scan meet security policy standards. No remediation patches are currently required.
          </p>
        </div>
      )}
    </div>
  );
};
