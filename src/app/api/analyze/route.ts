export const maxDuration = 120;

import { NextRequest, NextResponse } from "next/server";
import { crawlWebsite } from "@/lib/firecrawl";
import { analyzeWithOllama } from "@/lib/ollama";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompts";
import { parseReport } from "@/lib/parser";
import type { AnalyzeResponse } from "@/types/report";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { success: false, error: "Please enter a valid website URL." } satisfies AnalyzeResponse,
        { status: 400 }
      );
    }

    const normalizedUrl = url.trim().toLowerCase();
    if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
      if (!normalizedUrl.includes(".")) {
        return NextResponse.json(
          { success: false, error: "Please enter a valid website URL." } satisfies AnalyzeResponse,
          { status: 400 }
        );
      }
    }

    const finalUrl = normalizedUrl.startsWith("http")
      ? normalizedUrl
      : `https://${normalizedUrl}`;

    let scrapedContent: string;
    try {
      scrapedContent = await crawlWebsite(finalUrl);
    } catch {
      return NextResponse.json(
        { success: false, error: "Unable to crawl website. Please check the URL and try again." } satisfies AnalyzeResponse,
        { status: 500 }
      );
    }

    if (!scrapedContent || scrapedContent.length < 50) {
      return NextResponse.json(
        { success: false, error: "Not enough website data found." } satisfies AnalyzeResponse,
        { status: 422 }
      );
    }

    let llmResponse: string;
    try {
      llmResponse = await analyzeWithOllama(
        SYSTEM_PROMPT,
        buildUserPrompt(scrapedContent)
      );
    } catch {
      return NextResponse.json(
        { success: false, error: "AI analysis failed. Please try again." } satisfies AnalyzeResponse,
        { status: 500 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(llmResponse);
    } catch {
      try {
        const jsonMatch = llmResponse.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No JSON found in response");
        }
      } catch {
        return NextResponse.json(
          { success: false, error: "AI analysis failed. Please try again." } satisfies AnalyzeResponse,
          { status: 500 }
        );
      }
    }

    const report = parseReport(parsed);
    report.website = finalUrl;

    return NextResponse.json({
      success: true,
      report,
    } satisfies AnalyzeResponse);
  } catch {
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred. Please try again." } satisfies AnalyzeResponse,
      { status: 500 }
    );
  }
}
