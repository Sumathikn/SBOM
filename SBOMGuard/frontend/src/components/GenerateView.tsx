import React, { useState, useRef, useCallback } from "react";
import {
  UploadCloud,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Download,
  ClipboardPaste,
  FileUp,
  Globe,
  Zap,
  Loader2,
  FileText,
  Package,
  Coffee,
  Hexagon,
  ExternalLink,
  Search,
  Compass,
  ArrowRight,
  Code2,
  Laptop,
  ArrowLeft,
  X,
  Copy,
  Check,
} from "lucide-react";
import { api } from "../services/api";

interface GenerateViewProps {
  onSuccess: () => void;
  onNavigateToScan: (sbomId: string) => void;
}

type InputMode = "web" | "paste" | "url" | "upload";

const SAMPLE_MANIFESTS: Record<string, { filename: string; label: string; icon: React.ReactNode; content: string }> = {
  python: {
    filename: "requirements.txt",
    label: "Python",
    icon: <FileText className="w-4 h-4" />,
    content: `flask==2.3.0
requests==2.28.1
numpy==1.24.0
django==4.2.1
pillow==10.3.0
cryptography==41.0.3
sqlalchemy==2.0.20
celery==5.3.1
redis==4.6.0
gunicorn==21.2.0`,
  },
  nodejs: {
    filename: "package.json",
    label: "Node.js",
    icon: <Package className="w-4 h-4" />,
    content: JSON.stringify(
      {
        name: "sample-app",
        version: "1.0.0",
        dependencies: {
          express: "^4.18.2",
          axios: "^1.6.5",
          lodash: "^4.17.21",
          jsonwebtoken: "^9.0.0",
          mongoose: "^7.4.0",
          cors: "^2.8.5",
          dotenv: "^16.3.1",
          bcryptjs: "^2.4.3",
          helmet: "^7.0.0",
          "socket.io": "^4.7.2",
        },
      },
      null,
      2
    ),
  },
  java: {
    filename: "pom.xml",
    label: "Java",
    icon: <Coffee className="w-4 h-4" />,
    content: `<dependencies>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-web</artifactId>
    <version>3.1.2</version>
  </dependency>
  <dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-security</artifactId>
    <version>3.1.2</version>
  </dependency>
  <dependency>
    <groupId>com.fasterxml.jackson.core</groupId>
    <artifactId>jackson-databind</artifactId>
    <version>2.15.2</version>
  </dependency>
  <dependency>
    <groupId>org.apache.logging.log4j</groupId>
    <artifactId>log4j-core</artifactId>
    <version>2.20.0</version>
  </dependency>
</dependencies>`,
  },
};

export const GenerateView: React.FC<GenerateViewProps> = ({ onSuccess, onNavigateToScan }) => {
  const [inputMode, setInputMode] = useState<InputMode>("web");
  const [file, setFile] = useState<File | null>(null);
  const [manifestText, setManifestText] = useState("");
  const [manifestFilename, setManifestFilename] = useState("requirements.txt");
  const [format, setFormat] = useState<"cyclonedx" | "spdx">("cyclonedx");
  const [projectName, setProjectName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  // Web Browser / Online Selection State
  const [customWebUrl, setCustomWebUrl] = useState("");
  const [customRepoQuery, setCustomRepoQuery] = useState("");
  const [customRepoFile, setCustomRepoFile] = useState("requirements.txt");
  const [fetchingWebFile, setFetchingWebFile] = useState(false);
  const [selectedWebSource, setSelectedWebSource] = useState<string | null>(null);

  // Drag-and-drop state
  const [isDragging, setIsDragging] = useState(false);
  const dropRef = useRef<HTMLLabelElement>(null);
  const manifestEditorRef = useRef<HTMLDivElement>(null);

  // Open external system browser (Google Chrome, Firefox, or Safari) to search files
  const openInBrowser = (url: string = "https://www.google.com", browserName: string = "Google Chrome") => {
    api.openInSystemBrowser(url, browserName);
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        setError("Clipboard is empty. Copy your manifest (.txt, .json, or .xml) in your browser first.");
        return;
      }
      setManifestText(text);
      // Auto-detect format
      const trimmed = text.trim();
      let detectedName = "requirements.txt";
      if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
        detectedName = "package.json";
      } else if (trimmed.startsWith("<")) {
        detectedName = "pom.xml";
      } else {
        detectedName = "requirements.txt";
      }
      setManifestFilename(detectedName);
      setInputMode("paste");
      setError(null);
      if (manifestEditorRef.current) {
        manifestEditorRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    } catch {
      setInputMode("paste");
      setError("Please paste your manifest content directly into the editor below (Cmd+V / Ctrl+V).");
    }
  };

  const handleFetchFromWeb = async (url: string, repoName?: string, filename?: string) => {
    setFetchingWebFile(true);
    setError(null);
    try {
      const data = await api.fetchManifestFromUrl(url);
      setManifestText(data.content);
      const cleanFilename = filename || data.filename || "manifest.txt";
      setManifestFilename(cleanFilename);
      setSelectedWebSource(url);
      if (!projectName) {
        setProjectName(repoName || cleanFilename.split(".")[0]);
      }
    } catch (err: any) {
      // Fallback: try direct browser fetch if backend fetch fails
      try {
        const directRes = await fetch(url);
        if (!directRes.ok) throw new Error(`HTTP ${directRes.status}`);
        const text = await directRes.text();
        setManifestText(text);
        const cleanFilename = filename || url.split("/").pop() || "manifest.txt";
        setManifestFilename(cleanFilename);
        setSelectedWebSource(url);
        if (!projectName) setProjectName(repoName || cleanFilename.split(".")[0]);
      } catch (directErr: any) {
        setError(`Could not fetch from website (${err.message}). You can open the file in Chrome/Safari using the link button and paste its contents.`);
      }
    } finally {
      setFetchingWebFile(false);
    }
  };

  const handleCustomRepoFetch = () => {
    const query = customRepoQuery.trim();
    if (!query) {
      setError("Please enter a web URL or GitHub repository (e.g. psf/requests, expressjs/express).");
      return;
    }
    if (query.startsWith("http://") || query.startsWith("https://")) {
      handleFetchFromWeb(query);
    } else {
      const cleanedRepo = query.replace(/^github\.com\//, "").replace(/\/$/, "");
      const rawUrl = `https://raw.githubusercontent.com/${cleanedRepo}/main/${customRepoFile}`;
      handleFetchFromWeb(rawUrl, cleanedRepo.split("/")[1] || cleanedRepo, customRepoFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      if (!projectName) {
        setProjectName(selected.name.split(".")[0]);
      }
      setError(null);
    }
    e.target.value = "";
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const dropped = e.dataTransfer.files[0];
      setFile(dropped);
      if (!projectName) {
        setProjectName(dropped.name.split(".")[0]);
      }
      setError(null);
    }
  }, [projectName]);

  const loadSample = (key: string) => {
    const sample = SAMPLE_MANIFESTS[key];
    if (sample) {
      setManifestText(sample.content);
      setManifestFilename(sample.filename);
      setInputMode("paste");
      setError(null);
      if (!projectName) {
        setProjectName(`sample-${key}-app`);
      }
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();

    let fileToSend: File;

    if (inputMode === "upload") {
      if (!file) {
        setError("Please select a manifest file to upload from your local system.");
        return;
      }
      fileToSend = file;
    } else {
      if (!manifestText.trim()) {
        setError("Please select a file from the web or enter manifest content.");
        return;
      }
      const blob = new Blob([manifestText], { type: "text/plain" });
      fileToSend = new File([blob], manifestFilename, { type: "text/plain" });
    }

    setLoading(true);
    setError(null);

    try {
      const sbomData = await api.generateSBOM(fileToSend, format, projectName || undefined);
      if (!sbomData || typeof sbomData !== "object") {
        setError("SBOM generation returned unexpected data format.");
        return;
      }
      setResult(sbomData);
      onSuccess();
    } catch (err: any) {
      setError(err?.response?.data?.detail || err.message || "Failed to generate SBOM");
    } finally {
      setLoading(false);
    }
  };

  const downloadSBOM = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result.document || result, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${result.name || "sbom"}-${result.format}.json`;
    a.click();
  };

  const inputModes: { id: InputMode; label: string; icon: React.ReactNode; desc: string; badge?: string }[] = [
    { id: "web", label: "Browse the Web", icon: <Globe className="w-4 h-4 text-cyan-500" />, desc: "Search and fetch from websites", badge: "Recommended" },
    { id: "paste", label: "Paste Manifest", icon: <ClipboardPaste className="w-4 h-4" />, desc: "Paste file content directly" },
    { id: "url", label: "Load from URL", icon: <Compass className="w-4 h-4" />, desc: "Fetch raw URL" },
    { id: "upload", label: "Local File Upload", icon: <FileUp className="w-4 h-4" />, desc: "Upload from system" },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          Automated SBOM Generator
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Browse the web and select manifest files directly from open-source repositories, or upload local files to generate standard CycloneDX and SPDX SBOMs.
        </p>
      </div>

      {/* Quick Start Samples Bar */}
      <div className="glass-card rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Quick Start Samples</span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">Pre-built manifests with CVE vulnerabilities</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {Object.entries(SAMPLE_MANIFESTS).map(([key, sample]) => (
            <button
              key={key}
              type="button"
              onClick={() => loadSample(key)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-950/20 text-xs font-medium text-slate-700 dark:text-slate-300 transition cursor-pointer group"
            >
              <span className="text-slate-400 dark:text-slate-500 group-hover:text-cyan-500 transition">{sample.icon}</span>
              <div className="text-left">
                <div className="font-semibold">{sample.label}</div>
                <div className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">{sample.filename}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div ref={manifestEditorRef} className="glass-card rounded-2xl p-6 border border-slate-200/90 dark:border-slate-800 space-y-6">
        <form onSubmit={handleGenerate} className="space-y-6">

          {/* Input Mode Selector */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Select Input Method:
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {inputModes.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setInputMode(mode.id)}
                  className={`flex flex-col items-center gap-1.5 px-3 py-3 rounded-xl border text-xs font-semibold transition cursor-pointer relative ${
                    inputMode === mode.id
                      ? "bg-cyan-100 text-cyan-800 border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500 shadow-sm font-bold"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  {mode.badge && (
                    <span className="absolute -top-2 right-2 text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-cyan-600 text-white">
                      {mode.badge}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5">
                    {mode.icon}
                    {mode.label}
                  </span>
                  <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500 text-center">{mode.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* MODE 1: BROWSE WEB & REPOSITORIES DIRECTLY */}
          {inputMode === "web" && (
            <div className="space-y-5 animate-in fade-in duration-200">
              {/* Browser Options Bar: Chrome, Firefox, Safari (Theme from original design) */}
              <div className="p-4 rounded-2xl bg-cyan-50/70 dark:bg-cyan-950/20 border border-cyan-200/80 dark:border-cyan-800/40 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0 shadow-sm">
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Browse the Web for Manifest Files
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Click to launch Google Chrome, Firefox, or Safari to search for dependency files online (.txt, .json, .xml)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-nowrap overflow-x-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => openInBrowser("https://www.google.com", "Google Chrome")}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-semibold text-xs transition shadow-md shadow-cyan-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Open in Chrome</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openInBrowser("https://www.google.com", "Firefox")}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-semibold text-xs transition shadow-md shadow-cyan-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Open in Firefox</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openInBrowser("https://www.google.com", "Safari")}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-500 hover:to-teal-500 text-white font-semibold text-xs transition shadow-md shadow-cyan-500/20 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Open in Safari</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Web Repository Search / Direct Import */}
              <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-bold">
                    <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    Enter Web URL or Repository:
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">Supports .txt, .json, .xml manifests</span>
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1 relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={customRepoQuery}
                      onChange={(e) => setCustomRepoQuery(e.target.value)}
                      placeholder="e.g. psf/requests, tiangolo/fastapi, or raw file URL"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <select
                    value={customRepoFile}
                    onChange={(e) => setCustomRepoFile(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 rounded-xl px-3 py-2 border border-slate-200 dark:border-slate-700 font-mono"
                  >
                    <option value="requirements.txt">requirements.txt (.txt)</option>
                    <option value="package.json">package.json (.json)</option>
                    <option value="pom.xml">pom.xml (.xml)</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleCustomRepoFetch}
                    disabled={fetchingWebFile || !customRepoQuery.trim()}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition shadow-md shadow-cyan-500/20 disabled:opacity-50 cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    {fetchingWebFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    <span>Fetch File</span>
                  </button>
                  {customRepoQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => openInBrowser(customRepoQuery.startsWith("http") ? customRepoQuery : `https://github.com/${customRepoQuery.trim().replace(/^github\.com\//, "")}`)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                      title="Open in Browser"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Live Manifest Preview once selected */}
              {manifestText && (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-cyan-400/50 dark:border-cyan-500/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Manifest Selected from Web: <code className="font-mono">{manifestFilename}</code>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {manifestText.split("\n").filter(Boolean).length} dependencies found
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={manifestText}
                    onChange={(e) => setManifestText(e.target.value)}
                    className="w-full bg-white dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-slate-200 p-3 rounded-lg border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-cyan-500 resize-y"
                  />
                </div>
              )}
            </div>
          )}

          {/* MODE 2: PASTE MANIFEST */}
          {inputMode === "paste" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Manifest Filename:
                </label>
                <select
                  value={manifestFilename}
                  onChange={(e) => {
                    setManifestFilename(e.target.value);
                    if (!projectName) setProjectName(e.target.value.split(".")[0]);
                  }}
                  className="w-full bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 rounded-xl px-4 py-2.5 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-cyan-500 font-mono"
                >
                  <option value="requirements.txt">requirements.txt (.txt - Python)</option>
                  <option value="package.json">package.json (.json - Node.js)</option>
                  <option value="pom.xml">pom.xml (.xml - Java/Maven)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Paste Manifest Content:
                </label>
                <textarea
                  rows={10}
                  value={manifestText}
                  onChange={(e) => setManifestText(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-200 p-4 rounded-xl border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-cyan-500 resize-y"
                  placeholder={
                    manifestFilename === "package.json"
                      ? `{\n  "dependencies": {\n    "express": "^4.18.2",\n    "axios": "^1.6.5"\n  }\n}`
                      : manifestFilename === "pom.xml"
                      ? `<dependencies>\n  <dependency>\n    <groupId>org.springframework</groupId>\n    <artifactId>spring-core</artifactId>\n    <version>5.3.20</version>\n  </dependency>\n</dependencies>`
                      : `flask==2.3.0\nrequests==2.28.1\nnumpy==1.24.0\ndjango==4.2.1`
                  }
                />
              </div>
            </div>
          )}

          {/* MODE 3: DIRECT URL */}
          {inputMode === "url" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Raw File URL:
                </label>
                <p className="text-[10px] text-slate-400 dark:text-slate-500">
                  Paste a raw file URL from GitHub, GitLab, or any public source (e.g. <code className="font-mono text-cyan-600 dark:text-cyan-400">raw.githubusercontent.com/.../requirements.txt</code>)
                </p>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={customWebUrl}
                    onChange={(e) => setCustomWebUrl(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/user/repo/main/requirements.txt"
                    className="flex-1 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 rounded-xl px-4 py-2.5 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => handleFetchFromWeb(customWebUrl)}
                    disabled={fetchingWebFile || !customWebUrl.trim()}
                    className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition shadow-lg shadow-cyan-500/20 disabled:opacity-50 cursor-pointer flex items-center gap-2"
                  >
                    {fetchingWebFile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Fetching...
                      </>
                    ) : (
                      <>
                        <Globe className="w-4 h-4" />
                        Fetch
                      </>
                    )}
                  </button>
                  {customWebUrl.trim() && (
                    <button
                      type="button"
                      onClick={() => openInBrowser(customWebUrl)}
                      className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition cursor-pointer"
                      title="Open URL in Chrome / Safari"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {manifestText && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Content fetched successfully — {manifestFilename}
                  </label>
                  <textarea
                    rows={6}
                    value={manifestText}
                    onChange={(e) => setManifestText(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-200 p-4 rounded-xl border border-emerald-300 dark:border-emerald-800 focus:outline-none focus:border-cyan-500 resize-y"
                  />
                </div>
              )}
            </div>
          )}

          {/* MODE 4: LOCAL FILE UPLOAD */}
          {inputMode === "upload" && (
            <div className="space-y-3">
              {/* Note pointing to Web selection */}
              <div className="p-3 rounded-xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-800/50 flex items-center justify-between text-xs text-cyan-800 dark:text-cyan-300">
                <span className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  Want to select directly from websites instead of local files?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode("web");
                    openInBrowser("https://www.google.com");
                  }}
                  className="px-2.5 py-1 rounded-lg bg-cyan-600 text-white font-semibold text-[11px] hover:bg-cyan-500 transition cursor-pointer flex items-center gap-1"
                >
                  <Globe className="w-3 h-3" />
                  Browse the Web ↗
                </button>
              </div>

              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Select Dependency Manifest from Local System:
              </label>
              <label
                ref={dropRef}
                htmlFor="manifest-file-input"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`block border-2 border-dashed rounded-2xl p-10 text-center transition cursor-pointer relative select-none ${
                  isDragging
                    ? "border-cyan-400 bg-cyan-50/60 dark:bg-cyan-950/30 scale-[1.01] shadow-lg shadow-cyan-500/10"
                    : file
                    ? "border-cyan-500 bg-cyan-50/50 dark:bg-cyan-950/20"
                    : "border-slate-300 dark:border-slate-700 hover:border-cyan-500 bg-slate-50 dark:bg-slate-900/40"
                }`}
              >
                <input
                  id="manifest-file-input"
                  type="file"
                  onChange={handleFileChange}
                  className="sr-only"
                  accept=".txt,.json,.xml,text/plain,application/json,application/xml,text/xml"
                />

                {isDragging ? (
                  <>
                    <UploadCloud className="w-12 h-12 text-cyan-500 mx-auto mb-3 animate-bounce" />
                    <div className="text-sm font-bold text-cyan-700 dark:text-cyan-300">Drop your manifest file here</div>
                  </>
                ) : file ? (
                  <>
                    <FileCheck2 className="w-10 h-10 text-cyan-600 dark:text-cyan-400 mx-auto mb-2" />
                    <div className="text-sm font-bold text-cyan-700 dark:text-cyan-300">{file.name}</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {(file.size / 1024).toFixed(1)} KB • Click to choose a different file
                    </p>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-10 h-10 text-cyan-600 dark:text-cyan-400 mx-auto mb-2" />
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                      Click to choose a local file, or drop file here
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      Supported formats:{" "}
                      <code className="text-cyan-700 dark:text-cyan-300 font-mono">.txt</code> (requirements.txt),{" "}
                      <code className="text-cyan-700 dark:text-cyan-300 font-mono">.json</code> (package.json),{" "}
                      <code className="text-cyan-700 dark:text-cyan-300 font-mono">.xml</code> (pom.xml)
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-center gap-3">
                      <span className="text-[11px] text-slate-400">Looking for online files?</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setInputMode("web");
                          openInBrowser("https://www.google.com");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition cursor-pointer shadow-sm flex items-center gap-1.5"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Browse the Web ↗
                      </button>
                    </div>
                  </>
                )}
              </label>
            </div>
          )}

          {/* Format and Project Name */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Output Format Standard:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFormat("cyclonedx")}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    format === "cyclonedx"
                      ? "bg-cyan-100 text-cyan-800 border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500 font-bold"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  CycloneDX v1.5 (OWASP)
                </button>
                <button
                  type="button"
                  onClick={() => setFormat("spdx")}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    format === "spdx"
                      ? "bg-cyan-100 text-cyan-800 border-cyan-400 dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500 font-bold"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  SPDX v2.3 (ISO)
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Project / Artifact Name:</label>
              <input
                type="text"
                placeholder="e.g. backend-api or auth-service"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                className="w-full bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 rounded-xl px-4 py-2.5 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 dark:text-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading || (inputMode === "upload" ? !file : !manifestText.trim())}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-black font-semibold text-sm hover:from-cyan-400 hover:to-blue-500 transition shadow-lg shadow-cyan-500/20 disabled:opacity-50 cursor-pointer flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Parsing & Generating...
                </>
              ) : (
                "Generate & Store SBOM"
              )}
            </button>
          </div>
        </form>

        {/* Success Preview */}
        {result && (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-cyan-400/50 dark:border-cyan-500/40 space-y-4 animate-in fade-in shadow-md dark:shadow-none">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  SBOM Generated Successfully: {result.name || projectName || "Artifact"}
                </h3>
              </div>
              <span className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase font-mono">
                {result.format}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">TOTAL COMPONENTS</span>
                <span className="text-base font-bold text-slate-900 dark:text-white">
                  {result.component_count ?? result.components?.length ?? 0}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">QUALITY SCORE</span>
                <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  {result.quality_score !== undefined ? `${result.quality_score}%` : "—"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">MANIFEST TYPE</span>
                <span className="text-slate-700 dark:text-slate-300">
                  {result.manifest_type || "unknown"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <span className="text-slate-500 block text-[10px]">POSTGRES RECORD ID</span>
                <span
                  className="text-slate-600 dark:text-slate-400 truncate block font-mono"
                  title={result.sbom_id || result.id}
                >
                  {result.sbom_id || result.id || "—"}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={downloadSBOM}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-transparent transition cursor-pointer"
              >
                <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                Download JSON
              </button>
              <button
                onClick={() => onNavigateToScan(result.sbom_id || result.id)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-xs transition shadow-lg shadow-rose-600/20 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" />
                Scan For Vulnerabilities
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
