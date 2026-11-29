import React, { useState, useEffect } from "react";
import {
  ShieldAlert,
  TrendingUp,
  AlertTriangle,
  Clock,
  Flame,
  CheckCircle2,
  ArrowUpRight,
  BarChart3,
  Activity,
  Eye,
  RefreshCw,
  Loader2,
} from "lucide-react";
import { DashboardStats, ScanResult } from "../types";
import { api } from "../services/api";

interface SecurityInsightsProps {
  stats: DashboardStats | null;
  scans: ScanResult[];
  onNavigate: (view: string) => void;
}

export const SecurityInsightsView: React.FC<SecurityInsightsProps> = ({ stats, scans, onNavigate }) => {
  const [loading, setLoading] = useState(false);

  if (!stats) {
    return (
      <div className="text-center py-20 text-slate-500 dark:text-slate-400 font-mono text-sm animate-pulse">
        Loading security intelligence data...
      </div>
    );
  }

  const totalVulns = stats.total_vulnerabilities;
  const severityData = [
    { label: "Critical", count: stats.critical_vulns, color: "bg-rose-500", textColor: "text-rose-600 dark:text-rose-400", bgCard: "bg-rose-50 dark:bg-rose-950/40", borderCard: "border-rose-200 dark:border-rose-900/60" },
    { label: "High", count: stats.high_vulns, color: "bg-amber-500", textColor: "text-amber-600 dark:text-amber-400", bgCard: "bg-amber-50 dark:bg-amber-950/40", borderCard: "border-amber-200 dark:border-amber-900/60" },
    { label: "Medium", count: stats.medium_vulns, color: "bg-yellow-500", textColor: "text-yellow-600 dark:text-yellow-400", bgCard: "bg-yellow-50 dark:bg-yellow-950/40", borderCard: "border-yellow-200 dark:border-yellow-900/60" },
    { label: "Low", count: stats.low_vulns, color: "bg-blue-500", textColor: "text-blue-600 dark:text-blue-400", bgCard: "bg-blue-50 dark:bg-blue-950/40", borderCard: "border-blue-200 dark:border-blue-900/60" },
  ];

  // Compute risk level category
  const riskLevel = stats.avg_risk_score >= 70 ? "Critical" : stats.avg_risk_score >= 50 ? "High" : stats.avg_risk_score >= 25 ? "Moderate" : "Low";
  const riskColor = stats.avg_risk_score >= 70 ? "text-rose-500" : stats.avg_risk_score >= 50 ? "text-amber-500" : stats.avg_risk_score >= 25 ? "text-yellow-500" : "text-emerald-500";

  // Find scans with KEV items
  const kevScans = scans.filter(s =>
    s.risk_assessments?.some(r => r.vulnerabilities?.some(v => v.in_kev))
  );
  const kevVulns: Array<{ id: string; component: string; severity: string; cvss: number }> = [];
  scans.forEach(s => {
    s.risk_assessments?.forEach(r => {
      r.vulnerabilities?.forEach(v => {
        if (v.in_kev && !kevVulns.find(k => k.id === v.id)) {
          kevVulns.push({ id: v.id, component: v.affected_component, severity: v.severity, cvss: v.cvss_score });
        }
      });
    });
  });

  // Recent scans for timeline
  const recentScans = [...(stats.recent_scans || [])].sort((a, b) =>
    new Date(b.scanned_at).getTime() - new Date(a.scanned_at).getTime()
  ).slice(0, 8);

  // Max bar for severity chart
  const maxSeverity = Math.max(...severityData.map(d => d.count), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Eye className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Security Insights & Risk Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Aggregated security posture, threat signals, and vulnerability trends across all scanned SBOMs.
          </p>
        </div>
        <button
          onClick={() => onNavigate("remediation")}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-xs hover:from-indigo-500 hover:to-purple-500 transition shadow-lg shadow-indigo-500/20 cursor-pointer"
        >
          <ShieldAlert className="w-4 h-4" />
          Open Remediation Center
        </button>
      </div>

      {/* Top-Level Risk Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Overall Risk Level</span>
            <div className="p-2 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-extrabold font-mono ${riskColor}`}>{riskLevel}</span>
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
            Score: {stats.avg_risk_score}/100 (Weighted EPSS)
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Vulnerabilities</span>
            <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-rose-600 dark:text-rose-400">{totalVulns}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">across {stats.total_scans} scans</span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">SBOMs Analyzed</span>
            <div className="p-2 rounded-xl bg-cyan-100 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800/50 text-cyan-600 dark:text-cyan-400">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-slate-900 dark:text-white">{stats.total_sboms}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">{stats.total_components} components</span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">CISA KEV Alerts</span>
            <div className="p-2 rounded-xl bg-orange-100 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800/50 text-orange-600 dark:text-orange-400">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-extrabold font-mono text-orange-600 dark:text-orange-400">{kevVulns.length}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">actively exploited</span>
          </div>
        </div>
      </div>

      {/* Severity Distribution Chart + Top Vulnerable Components */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Severity Bar Chart */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 space-y-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Severity Distribution
          </h3>
          <div className="space-y-3">
            {severityData.map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className={`font-semibold ${item.textColor}`}>{item.label}</span>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{item.count}</span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`${item.color} h-full rounded-full transition-all duration-700`}
                    style={{ width: `${(item.count / maxSeverity) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 text-center font-mono">
              Total: {totalVulns} vulnerabilities identified
            </div>
          </div>
        </div>

        {/* Top 5 Critical Vulnerable Components */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              Top 5 Most Critical Components
            </h3>
            <button
              onClick={() => onNavigate("remediation")}
              className="text-xs text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              Remediate All <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {stats.top_vulnerable_components.length > 0 ? (
            <div className="space-y-2.5">
              {stats.top_vulnerable_components.slice(0, 5).map((comp, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 hover:border-rose-300 dark:hover:border-rose-700/50 transition"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg bg-rose-100 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 flex items-center justify-center text-rose-600 dark:text-rose-400 text-xs font-bold">
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white font-mono">{comp.affected_component}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {comp.vuln_count} vulnerabilities found
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-mono">
                      CVSS {comp.max_cvss}
                    </span>
                    <button
                      onClick={() => onNavigate("remediation")}
                      className="px-3 py-1.5 rounded-lg bg-purple-100 dark:bg-purple-950/80 hover:bg-purple-200 dark:hover:bg-purple-900 border border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 text-[11px] font-semibold transition cursor-pointer"
                    >
                      Fix
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">No critical components detected</p>
            </div>
          )}
        </div>
      </div>

      {/* CISA KEV Alerts + Recent Scan Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CISA KEV Alerts */}
        <div className="lg:col-span-5 glass-card rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-500" />
            CISA Known Exploited Vulnerabilities
          </h3>
          {kevVulns.length > 0 ? (
            <div className="space-y-2">
              {kevVulns.slice(0, 6).map((kev, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-xl bg-orange-50/50 dark:bg-orange-950/20 border border-orange-200/60 dark:border-orange-800/40"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white font-mono">{kev.id}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{kev.component}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      kev.severity === "critical" ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                      : "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                    }`}>
                      {kev.severity}
                    </span>
                    <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">{kev.cvss}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">No CISA KEV alerts in current scan results</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">All components are clear of known actively exploited vulnerabilities.</p>
            </div>
          )}
        </div>

        {/* Recent Scan Timeline */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              Recent Scan Timeline
            </h3>
            <button
              onClick={() => onNavigate("scan")}
              className="text-xs text-cyan-600 dark:text-cyan-400 hover:text-cyan-700 dark:hover:text-cyan-300 flex items-center gap-1 font-semibold cursor-pointer"
            >
              View All Scans <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentScans.length > 0 ? (
            <div className="relative">
              {/* Timeline Line */}
              <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-800" />

              <div className="space-y-3">
                {recentScans.map((scan, idx) => {
                  const riskColor =
                    scan.overall_risk_level === "critical" ? "bg-rose-500"
                    : scan.overall_risk_level === "high" ? "bg-amber-500"
                    : scan.overall_risk_level === "medium" ? "bg-yellow-500"
                    : "bg-emerald-500";
                  return (
                    <div key={idx} className="flex items-start gap-4 pl-1 relative">
                      <div className={`w-3 h-3 rounded-full ${riskColor} mt-1.5 ring-4 ring-white dark:ring-[#0B0F19] z-10 shrink-0 relative left-[6px]`} />
                      <div className="flex-1 p-3 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 ml-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{scan.sbom_name || "SBOM Scan"}</span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(scan.scanned_at).toLocaleDateString()} {new Date(scan.scanned_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            {scan.total_vulnerabilities} vulns
                          </span>
                          <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                            scan.overall_risk_level === "critical" ? "bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400"
                            : scan.overall_risk_level === "high" ? "bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400"
                            : scan.overall_risk_level === "medium" ? "bg-yellow-100 dark:bg-yellow-950 text-yellow-700 dark:text-yellow-400"
                            : "bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400"
                          }`}>
                            {scan.overall_risk_level}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400">
                            Risk: {scan.overall_risk_score}/100
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <Clock className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
              <p className="text-xs text-slate-500 dark:text-slate-400">No scans recorded yet. Run your first vulnerability scan to see timeline data.</p>
            </div>
          )}
        </div>
      </div>

      {/* Ecosystem Breakdown */}
      <div className="glass-card rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          Supply Chain Ecosystem Breakdown
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(stats.ecosystem_distribution).map(([eco, count], idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-center">
              <div className="text-lg font-extrabold text-cyan-600 dark:text-cyan-400 font-mono">{count}</div>
              <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mt-1 capitalize">{eco}</div>
              <div className="text-[10px] text-slate-400 dark:text-slate-500">packages</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
