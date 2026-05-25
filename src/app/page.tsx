"use client";

import { useState, useCallback } from "react";
import toast from "react-hot-toast";
import jsPDF from "jspdf";
import URLInput from "@/components/URLInput";
import ReportDashboard from "@/components/ReportDashboard";
import LoadingState from "@/components/LoadingState";
import type { BusinessReport, LoadingStep } from "@/types/report";
import { ScanSearch } from "lucide-react";

export default function Home() {
  const [report, setReport] = useState<BusinessReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState<LoadingStep>("idle");
  const [pdfLoading, setPdfLoading] = useState(false);

  const handleAnalyze = useCallback(async (url: string) => {
    setLoading(true);
    setReport(null);
    setLoadingStep("crawling");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      setLoadingStep("analyzing");

      const data = await res.json();

      if (!res.ok || !data.success) {
        toast.error(data.error || "Analysis failed");
        setLoading(false);
        setLoadingStep("idle");
        return;
      }

      setLoadingStep("generating");
      await new Promise((r) => setTimeout(r, 500));

      setReport(data.report);
      setLoadingStep("complete");
      toast.success("Report generated successfully");
    } catch {
      toast.error("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
      setLoadingStep("idle");
    }
  }, []);

  const handleDownloadPDF = useCallback(async () => {
    if (!report) return;

    setPdfLoading(true);
    try {
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 20;
      const contentWidth = pageWidth - margin * 2;
      let y = margin;

      const addText = (text: string, size: number, isBold: boolean, color: string) => {
        const lines = pdf.splitTextToSize(text, contentWidth);
        const needed = lines.length * size * 0.3528 * 1.5;
        if (y + needed > pageHeight - margin) {
          pdf.addPage();
          y = margin;
        }
        pdf.setFont("helvetica", isBold ? "bold" : "normal");
        pdf.setFontSize(size);
        pdf.setTextColor(color);
        pdf.text(lines, margin, y);
        y += needed + 2;
      };

      const addSection = (title: string) => {
        y += 4;
        if (y > pageHeight - margin) { pdf.addPage(); y = margin; }
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(14);
        pdf.setTextColor("#18181b");
        pdf.text(title.toUpperCase(), margin, y);
        y += 8;
        pdf.setDrawColor("#e4e4e7");
        pdf.setLineWidth(0.5);
        pdf.line(margin, y, pageWidth - margin, y);
        y += 6;
      };

      const addBody = (text: string) => {
        addText(text, 10, false, "#52525b");
      };

      const addBullet = (text: string) => {
        addText("• " + text, 10, false, "#52525b");
      };

      addText("SiteScope AI — Business Intelligence Report", 18, true, "#18181b");
      addText(report.companyName, 22, true, "#18181b");
      addText("Website: " + report.website, 9, false, "#71717a");
      addText("Generated: " + new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }), 9, false, "#71717a");

      pdf.setDrawColor("#e4e4e7");
      pdf.setLineWidth(0.5);
      pdf.line(margin, y + 4, pageWidth - margin, y + 4);
      y += 10;

      addSection("Business Classification");
      addBody("Type: " + report.businessType.type + " (Confidence: " + report.businessType.confidence + ")");

      addSection("Company Description");
      addBody(report.description);

      if (report.whoTheyServe.length > 0) {
        addSection("Who They Serve");
        report.whoTheyServe.forEach((item) => addBullet(item));
      }

      if (report.productsServices.length > 0) {
        addSection("Products / Services");
        report.productsServices.forEach((p) => {
          addText(p.name, 11, true, "#18181b");
          if (p.purpose) addBody(p.purpose);
          if (p.businessValue) addBody("Value: " + p.businessValue);
          y += 2;
        });
      }

      if (report.problemsSolved.length > 0) {
        addSection("Problems Solved");
        report.problemsSolved.forEach((item) => addBullet(item));
      }

      if (report.targetCustomers.industries.length > 0) {
        addSection("Target Industries");
        addBody(report.targetCustomers.industries.join(", "));
      }

      if (report.targetCustomers.jobTitles.length > 0) {
        addSection("Target Job Titles");
        addBody(report.targetCustomers.jobTitles.join(", "));
      }

      if (report.targetCustomers.geographies.length > 0) {
        addSection("Geography");
        addBody(report.targetCustomers.geographies.join(", "));
      }

      y += 10;
      if (y > pageHeight - margin) { pdf.addPage(); y = margin; }
      pdf.setFontSize(8);
      pdf.setTextColor("#a1a1aa");
      pdf.text("Generated by SiteScope AI — " + new Date().toLocaleString(), margin, pageHeight - margin);

      pdf.save(`${report.companyName.replace(/[^a-zA-Z0-9]/g, "_")}-analysis.pdf`);
      toast.success("PDF downloaded");
    } catch (err) {
      console.error("PDF generation error:", err);
      toast.error("Failed to generate PDF");
    } finally {
      setPdfLoading(false);
    }
  }, [report]);

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="p-2.5 rounded-xl bg-zinc-900">
              <ScanSearch className="h-6 w-6 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-zinc-900 mb-3">
            SiteScope AI
          </h1>
          <p className="text-lg text-zinc-500 max-w-md mx-auto">
            Enter a company website URL and get an instant AI-powered business
            intelligence report.
          </p>
        </div>

        <URLInput
          onAnalyze={handleAnalyze}
          loading={loading}
          loadingStep={loadingStep}
        />

        <div className="mt-12">
          {loading && <LoadingState currentStep={loadingStep} />}

          {report && !loading && (
            <ReportDashboard
              report={report}
              onDownloadPDF={handleDownloadPDF}
              pdfLoading={pdfLoading}
            />
          )}
        </div>
      </div>
    </div>
  );
}
