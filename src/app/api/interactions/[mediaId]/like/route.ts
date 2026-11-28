import { NextRequest, NextResponse } from "next/server";
import {
  MediaIdParamSchemaZod,
  ToggleLikePayloadSchemaZod,
} from "@/schemas/analytics";
import { toggleMediaLikeService } from "@/services/analytics/mediaInteraction.service";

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
    const parsed = ToggleLikePayloadSchemaZod.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid payload" },
        { status: 400 },
      );
    }

    const result = await toggleMediaLikeService(
      validId.data,
      parsed.data.action,
    );
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/interactions/[mediaId]/like] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to toggle like" },
      { status: 500 },
    );
  }
}