import { NextResponse } from "next/server";
import { getVisitorInteractionSummaryService } from "@/services/analytics/mediaInteraction.service";

export async function GET() {
  try {
    const data = await getVisitorInteractionSummaryService();
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[GET /api/interactions] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load interactions" },
      { status: 500 },
    );
  }
}