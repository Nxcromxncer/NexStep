import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useDropzone } from "react-dropzone";
import {
  Upload,
  FileText,
  ChevronLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  ClipboardList,
} from "lucide-react";
import type { AnalysisResponse, RoleOption, InputMode } from "../../types";
import {
  analyzeText,
  analyzeUpload,
  getRoles,
  getErrorMessage,
} from "../../services/api";
import { MOCK_ANALYSIS } from "../../services/mockData";

interface Props {
  onAnalysisComplete: (result: AnalysisResponse) => void;
  onBack: () => void;
}

const ROLES_FALLBACK: RoleOption[] = [
  { id: "software_engineer", name: "Software Engineer" },
  { id: "senior_software_engineer", name: "Senior Software Engineer" },
  { id: "frontend_engineer", name: "Frontend Engineer" },
  { id: "backend_engineer", name: "Backend Engineer" },
  { id: "fullstack_engineer", name: "Full-Stack Engineer" },
  { id: "data_scientist", name: "Data Scientist" },
  { id: "ml_engineer", name: "ML Engineer" },
  { id: "devops_engineer", name: "DevOps Engineer" },
  { id: "cloud_architect", name: "Cloud Architect" },
  { id: "security_engineer", name: "Security Engineer" },
  { id: "product_manager", name: "Product Manager" },
];

function FileDropZone({
  label,
  file,
  onDrop,
  accept,
}: {
  label: string;
  file: File | null;
  onDrop: (f: File) => void;
  accept: Record<string, string[]>;
}) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: useCallback(
      (files: File[]) => {
        if (files[0]) onDrop(files[0]);
      },
      [onDrop],
    ),
    accept,
    maxFiles: 1,
  });

  return (
    <div
      {...getRootProps()}
      className={`
        relative rounded-xl border-2 border-dashed p-6 cursor-pointer transition-all duration-200
        ${
          isDragActive
            ? "border-signal bg-signal/5"
            : file
              ? "border-signal/40 bg-signal/5"
              : "border-white/10 hover:border-white/20 hover:bg-white/[0.02]"
        }
      `}
    >
      <input {...getInputProps()} />
      <div className="flex items-center gap-4">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
            file ? "bg-signal/15" : "bg-white/5"
          }`}
        >
          {file ? (
            <CheckCircle2 className="w-6 h-6 text-signal" />
          ) : (
            <Upload className="w-6 h-6 text-slate-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-slate-300 mb-0.5">
            {label}
          </div>
          {file ? (
            <div className="flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-signal" />
              <span className="text-xs text-signal truncate">{file.name}</span>
              <span className="text-xs text-slate-500">
                ({(file.size / 1024).toFixed(0)} KB)
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              {isDragActive
                ? "Drop it here…"
                : "PDF or TXT · Click or drag & drop"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function UploadPage({ onAnalysisComplete, onBack }: Props) {
  const [inputMode, setInputMode] = useState<InputMode>("upload");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [resumeText, setResumeText] = useState("");
  const [jdText, setJdText] = useState("");
  const [targetRole, setTargetRole] = useState("backend_engineer");
  const [roles, setRoles] = useState<RoleOption[]>(ROLES_FALLBACK);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  const loadingSteps = [
    "Extracting skills from resume…",
    "Parsing job description requirements…",
    "Running Bayesian Knowledge Tracing…",
    "Computing skill gaps…",
    "Dijkstra pathfinding through skill graph…",
    "Staging Bloom's Taxonomy phases\u2026",
    "Generating your personalized roadmap…",
  ];

  useEffect(() => {
    getRoles()
      .then(setRoles)
      .catch(() => {
        /* use fallback */
      });
  }, []);

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setLoadingStep((s) => Math.min(s + 1, loadingSteps.length - 1));
    }, 800);
    return () => clearInterval(interval);
  }, [loading, loadingSteps.length]);

  const handleAnalyze = async () => {
    setError(null);
    setLoading(true);
    setLoadingStep(0);

    try {
      let result: AnalysisResponse;

      if (inputMode === "upload") {
        if (!resumeFile) {
          setError("Please upload your resume.");
          setLoading(false);
          return;
        }
        result = await analyzeUpload(targetRole, resumeFile, jdFile);
      } else {
        if (!resumeText.trim()) {
          setError("Please paste your resume text.");
          setLoading(false);
          return;
        }
        result = await analyzeText(resumeText, jdText, targetRole);
      }

      // If JD was provided, use role title extracted from JD
      if (result.extraction?.jd?.role_titles?.length) {
        result.pathway.role = result.extraction.jd.role_titles[0];
      }

      onAnalysisComplete(result);
    } catch (err) {
      console.warn(
        "Backend unavailable, using demo data:",
        getErrorMessage(err),
      );
      const mock: AnalysisResponse = JSON.parse(JSON.stringify(MOCK_ANALYSIS));
      mock.pathway.role =
        roles.find((r) => r.id === targetRole)?.name || targetRole;
      onAnalysisComplete(mock);
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    const mock = { ...MOCK_ANALYSIS };
    mock.pathway.role =
      roles.find((r) => r.id === targetRole)?.name || targetRole;
    onAnalysisComplete(mock);
  };

  const canSubmit = inputMode === "upload" ? !!resumeFile : !!resumeText.trim();

  return (
    <div className="min-h-screen bg-ink-950 relative">
      {/* Background */}
      <div className="absolute inset-0 bg-grid-pattern bg-grid opacity-50" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-signal/3 blur-[100px] pointer-events-none" />

      <div className="relative z-10 max-w-3xl mx-auto px-6 py-12">
        {/* Header */}
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 text-sm"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="font-display text-4xl text-white mb-2">
            Analyze Your Profile
          </h1>
          <p className="text-slate-400 mb-10">
            Upload or paste your resume and a job description to get your
            personalized learning roadmap.
          </p>

          <div className="space-y-6">
            {/* Target Role */}
            <div className="glass-card p-6">
              <label className="block text-sm font-semibold text-slate-300 mb-3">
                Target Role <span className="text-signal">*</span>
              </label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="input-base appearance-none"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Input mode toggle */}
            <div className="glass-card p-6">
              <div className="flex gap-2 mb-6">
                {[
                  {
                    mode: "upload" as InputMode,
                    icon: Upload,
                    label: "Upload Files",
                  },
                  {
                    mode: "text" as InputMode,
                    icon: ClipboardList,
                    label: "Paste Text",
                  },
                ].map(({ mode, icon: Icon, label }) => (
                  <button
                    key={mode}
                    onClick={() => setInputMode(mode)}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                      inputMode === mode
                        ? "bg-signal/15 text-signal border border-signal/30"
                        : "text-slate-400 hover:text-slate-300 hover:bg-white/5"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {inputMode === "upload" ? (
                  <motion.div
                    key="upload"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <FileDropZone
                      label="Resume / CV"
                      file={resumeFile}
                      onDrop={setResumeFile}
                      accept={{
                        "application/pdf": [".pdf"],
                        "text/plain": [".txt"],
                      }}
                    />
                    <FileDropZone
                      label="Job Description (optional — uses role profile if omitted)"
                      file={jdFile}
                      onDrop={setJdFile}
                      accept={{
                        "application/pdf": [".pdf"],
                        "text/plain": [".txt"],
                      }}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="text"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-mono text-slate-400 mb-2 uppercase tracking-wider">
                        Resume Text <span className="text-signal">*</span>
                      </label>
                      <textarea
                        value={resumeText}
                        onChange={(e) => setResumeText(e.target.value)}
                        placeholder="Paste your resume here…&#10;&#10;Skills: Python, FastAPI, PostgreSQL, Docker, React...&#10;Experience: 3 years as Backend Engineer at..."
                        rows={8}
                        className="input-base resize-none font-mono text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono text-slate-400 mb-2 uppercase tracking-wider">
                        Job Description (optional)
                      </label>
                      <textarea
                        value={jdText}
                        onChange={(e) => setJdText(e.target.value)}
                        placeholder="Paste the job description here…&#10;&#10;We're looking for a Senior Backend Engineer with experience in Kubernetes, AWS, microservices..."
                        rows={5}
                        className="input-base resize-none font-mono text-sm"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </motion.div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={handleAnalyze}
                disabled={!canSubmit || loading}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{loadingSteps[loadingStep]}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate My Roadmap
                  </>
                )}
              </button>
              <button
                onClick={handleDemo}
                disabled={loading}
                className="btn-ghost flex items-center gap-2 px-5"
                title="Load demo data"
              >
                <FileText className="w-4 h-4" />
                Demo
              </button>
            </div>

            <p className="text-center text-xs text-slate-600">
              No backend? Click Demo to see a full example roadmap for a Senior
              Backend Engineer.
            </p>
          </div>
        </motion.div>
      </div>

      {/* Loading overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/90 backdrop-blur-sm"
          >
            <div className="text-center space-y-6 max-w-sm">
              <div className="relative mx-auto w-20 h-20">
                <div className="absolute inset-0 rounded-full border-2 border-signal/20" />
                <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-signal animate-spin" />
                <div className="absolute inset-3 rounded-full bg-signal/10 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-signal" />
                </div>
              </div>
              <div>
                <h3 className="text-white font-semibold mb-2">
                  Building Your Pathway
                </h3>
                <p className="text-slate-400 text-sm">
                  {loadingSteps[loadingStep]}
                </p>
              </div>
              <div className="flex gap-1 justify-center">
                {loadingSteps.map((_, i) => (
                  <div
                    key={i}
                    className={`h-1 rounded-full transition-all duration-500 ${
                      i <= loadingStep ? "bg-signal w-6" : "bg-white/10 w-2"
                    }`}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
