import { NextRequest, NextResponse } from "next/server";
import {
  MediaIdParamSchemaZod,
  ToggleWatchlistPayloadSchemaZod,
} from "@/schemas/analytics";
import { toggleMediaWatchlistService } from "@/services/analytics/mediaInteraction.service";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ mediaId: string }> },
) {
  try {
    const { mediaId } = await params;
    const validId = MediaIdParamSchemaZod.safeParse(mediaId);
    if (!validId.success) {
      return NextResponse.json(
        { success: false, message: "Invalid media ID" },
        { status: 400 },
      );
    }

    const body = await req.json();
    const parsed = ToggleWatchlistPayloadSchemaZod.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid payload" },
        { status: 400 },
      );
    }

    const result = await toggleMediaWatchlistService(
      validId.data,
      parsed.data.action,
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/interactions/[mediaId]/watchlist] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to toggle watchlist" },
      { status: 500 },
    );
  }
}