import { useState } from "react";
import LandingPage from "./components/LandingPage";
import UploadPage from "./components/upload/UploadPage";
import DiagnosticPage from "./components/diagnostic/DiagnosticPage";
import ResultsPage from "./components/dashboard/ResultsPage";
import DiagnosticResultsPage from "./components/dashboard/DiagnosticResultsPage";
import type { AnalysisResponse, AppView } from "./types";

export default function App() {
  const [view, setView] = useState<AppView>("landing");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResponse | null>(
    null,
  );

  const handleResumeComplete = (result: AnalysisResponse) => {
    setAnalysisResult(result);
    setView("results");
  };

  const handleDiagnosticComplete = (result: AnalysisResponse) => {
    setAnalysisResult(result);
    setView("diagnostic-results");
  };

  const handleReset = () => {
    setView("landing");
    setAnalysisResult(null);
  };

  return (
    <div className="min-h-screen bg-ink-950 font-body">
      {view === "landing" && (
        <LandingPage
          onGetStarted={() => setView("upload")}
          onDiagnostic={() => setView("diagnostic")}
        />
      )}
      {view === "upload" && (
        <UploadPage
          onAnalysisComplete={handleResumeComplete}
          onBack={() => setView("landing")}
        />
      )}
      {view === "diagnostic" && (
        <DiagnosticPage
          onDiagnosticComplete={handleDiagnosticComplete}
          onBack={() => setView("landing")}
        />
      )}
      {view === "results" && analysisResult && (
        <ResultsPage result={analysisResult} onReset={handleReset} />
      )}
      {view === "diagnostic-results" && analysisResult && (
        <DiagnosticResultsPage result={analysisResult} onReset={handleReset} />
      )}
    </div>
  );
}
