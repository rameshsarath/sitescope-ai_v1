"use client";

import type { BusinessReport } from "@/types/report";
import SectionCard from "./SectionCard";
import PDFButton from "./PDFButton";
import {
  Building2,
  Target,
  Package,
  AlertTriangle,
  Users,
  FileText,
  Globe,
  CheckCircle2,
} from "lucide-react";

interface ReportDashboardProps {
  report: BusinessReport;
  onDownloadPDF: () => void;
  pdfLoading: boolean;
}

export default function ReportDashboard({
  report,
  onDownloadPDF,
  pdfLoading,
}: ReportDashboardProps) {
  return (
    <div className="w-full max-w-4xl mx-auto space-y-6" id="report-dashboard">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {report.logo ? (
            <img
              src={report.logo}
              alt={`${report.companyName} logo`}
              className="w-14 h-14 rounded-xl border border-zinc-200 object-contain bg-white"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <div className="w-14 h-14 rounded-xl bg-zinc-100 flex items-center justify-center">
              <Building2 className="h-6 w-6 text-zinc-400" />
            </div>
          )}
          <div>
            <h2 className="text-2xl font-bold text-zinc-900">
              {report.companyName}
            </h2>
            <div className="flex items-center gap-3 mt-1">
              <a
                href={report.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-zinc-500 hover:text-zinc-700 transition-colors flex items-center gap-1"
              >
                <Globe className="h-3.5 w-3.5" />
                {report.website.replace(/^https?:\/\//, "")}
              </a>
              <span className="text-zinc-300">|</span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                {report.businessType.type}
                <span
                  className={`inline-block w-1.5 h-1.5 rounded-full ${
                    report.businessType.confidence === "high"
                      ? "bg-emerald-500"
                      : report.businessType.confidence === "medium"
                      ? "bg-amber-500"
                      : "bg-red-500"
                  }`}
                />
              </span>
            </div>
            {report.tagline && (
              <p className="text-sm text-zinc-500 mt-1 italic">
                {report.tagline}
              </p>
            )}
          </div>
        </div>
        <PDFButton onClick={onDownloadPDF} loading={pdfLoading} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:col-span-2">
          <SectionCard title="Company Description" icon={<FileText className="h-4 w-4" />}>
            <div className="prose prose-sm max-w-none text-zinc-600">
              {report.description.split("\n\n").map((paragraph, i) => (
                <p key={i} className="mb-3 last:mb-0 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </SectionCard>
        </div>

        <SectionCard title="Who They Serve" icon={<Users className="h-4 w-4" />}>
          {report.whoTheyServe.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {report.whoTheyServe.map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-50 text-zinc-700 text-sm border border-zinc-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {item}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">No data available</p>
          )}
        </SectionCard>

        <SectionCard title="Problems Solved" icon={<AlertTriangle className="h-4 w-4" />}>
          {report.problemsSolved.length > 0 ? (
            <ul className="space-y-2">
              {report.problemsSolved.map((problem) => (
                <li
                  key={problem}
                  className="flex items-start gap-2 text-sm text-zinc-600"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-zinc-400 shrink-0" />
                  {problem}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-400">No data available</p>
          )}
        </SectionCard>

        <div className="lg:col-span-2">
          <SectionCard title="Products / Services" icon={<Package className="h-4 w-4" />}>
            {report.productsServices.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.productsServices.map((product) => (
                  <div
                    key={product.name}
                    className="p-4 rounded-lg bg-zinc-50 border border-zinc-100"
                  >
                    <h4 className="font-semibold text-sm text-zinc-900 mb-1">
                      {product.name}
                    </h4>
                    {product.purpose && (
                      <p className="text-sm text-zinc-600 mb-2">
                        {product.purpose}
                      </p>
                    )}
                    {product.businessValue && (
                      <div className="flex items-start gap-1.5 text-xs text-zinc-500">
                        <span className="font-medium text-zinc-700 shrink-0">
                          Value:
                        </span>
                        {product.businessValue}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-zinc-400">No data available</p>
            )}
          </SectionCard>
        </div>

        <SectionCard title="Target Industries" icon={<Target className="h-4 w-4" />}>
          {report.targetCustomers.industries.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {report.targetCustomers.industries.map((industry) => (
                <span
                  key={industry}
                  className="px-3 py-1.5 rounded-lg bg-zinc-50 text-zinc-700 text-sm border border-zinc-200"
                >
                  {industry}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">No data available</p>
          )}
        </SectionCard>

        <SectionCard title="Target Customers" icon={<Users className="h-4 w-4" />}>
          <div className="space-y-4">
            {report.targetCustomers.jobTitles.length > 0 && (
              <div>
                <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                  Job Titles
                </p>
                <div className="flex flex-wrap gap-2">
                  {report.targetCustomers.jobTitles.map((title) => (
                    <span
                      key={title}
                      className="px-2.5 py-1 rounded-md bg-zinc-50 text-zinc-700 text-xs border border-zinc-200"
                    >
                      {title}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {report.targetCustomers.geographies.length > 0 && (
              <div>
                <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                  Geography
                </p>
                <div className="flex flex-wrap gap-2">
                  {report.targetCustomers.geographies.map((geo) => (
                    <span
                      key={geo}
                      className="px-2.5 py-1 rounded-md bg-zinc-50 text-zinc-700 text-xs border border-zinc-200"
                    >
                      {geo}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {report.targetCustomers.jobTitles.length === 0 &&
              report.targetCustomers.geographies.length === 0 && (
                <p className="text-sm text-zinc-400">No data available</p>
              )}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
