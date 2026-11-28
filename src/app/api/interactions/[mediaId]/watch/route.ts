import { NextRequest, NextResponse } from "next/server";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { MediaInteraction } from "@/models/analytics";
import { getVerifiedVisitorSession } from "@/services/visitor/visitor.service";
import {
  MediaIdParamSchemaZod,
  RecordWatchHistoryPayloadSchemaZod,
} from "@/schemas/analytics";
import { recordMediaWatchService } from "@/services/analytics/mediaInteraction.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ mediaId: string }> },
) {
  try {
    const { mediaId } = await params;
    const validId = MediaIdParamSchemaZod.safeParse(mediaId);
    if (!validId.success) {
      return NextResponse.json({ progressSeconds: 0 });
    }

    const session = await getVerifiedVisitorSession();
    if (!session || session.bot) {
      return NextResponse.json({ progressSeconds: 0 });
    }

    await connectDB();
    const doc = await MediaInteraction.findOne({
      visitorId: new Types.ObjectId(session.vid),
      mediaId: new Types.ObjectId(validId.data),
      isWatched: true,
    })
      .select("watchProgress -_id")
      .lean<{ watchProgress?: number } | null>();

    return NextResponse.json({
      progressSeconds: Number(doc?.watchProgress || 0),
    });
  } catch {
    return NextResponse.json({ progressSeconds: 0 });
  }
}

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

    const body = await req.json().catch(() => ({}));
    const parsed = RecordWatchHistoryPayloadSchemaZod.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid payload" },
        { status: 400 },
      );
    }

    const result = await recordMediaWatchService(validId.data, parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/interactions/[mediaId]/watch] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to record watch history" },
      { status: 500 },
    );
  }
}