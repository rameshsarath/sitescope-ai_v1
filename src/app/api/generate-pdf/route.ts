import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { report } = body;

    if (!report) {
      return NextResponse.json(
        { success: false, error: "No report data provided." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "PDF generation is handled client-side.",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to generate PDF." },
      { status: 500 }
    );
  }
}
