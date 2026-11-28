import { NextRequest, NextResponse } from "next/server";
import {
  MediaIdParamSchemaZod,
  VisitorMediaListQuerySchemaZod,
} from "@/schemas/analytics";
import {
  clearVisitorWatchHistoryService,
  getVisitorWatchHistoryService,
} from "@/services/analytics/mediaInteraction.service";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = VisitorMediaListQuerySchemaZod.safeParse({
      page: searchParams.get("page") ?? 1,
      limit: searchParams.get("limit") ?? 24,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid pagination query" },
        { status: 400 },
      );
    }

    const data = await getVisitorWatchHistoryService(
      parsed.data.page,
      parsed.data.limit,
    );
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("[GET /api/interactions/history] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load watch history" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const mediaIdParam = searchParams.get("mediaId");

    if (mediaIdParam) {
      const validId = MediaIdParamSchemaZod.safeParse(mediaIdParam);
      if (!validId.success) {
        return NextResponse.json(
          { success: false, message: "Invalid media ID" },
          { status: 400 },
        );
      }
      await clearVisitorWatchHistoryService(validId.data);
    } else {
      await clearVisitorWatchHistoryService();
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[DELETE /api/interactions/history] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to clear watch history" },
      { status: 500 },
    );
  }
}