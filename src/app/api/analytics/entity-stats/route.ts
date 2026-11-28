import { NextResponse } from "next/server";
import { z } from "zod";
import { trackEntityEventService } from "@/services/analytics/entityStats.service";

const TrackEntityPayloadSchema = z.object({
  targetType: z.enum(["category", "tag", "studio", "model", "media"]),
  targetSlug: z.string().min(1).max(200).trim().toLowerCase(),
  eventType: z.enum(["click", "pageView", "videoPlay"]),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = TrackEntityPayloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid analytics payload" },
        { status: 400 },
      );
    }

    const result = await trackEntityEventService(parsed.data);

    return NextResponse.json({
      success: true,
      tracked: result.tracked,
    });
  } catch (error) {
    console.error("[POST /api/analytics/entity-stats] Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to track entity event" },
      { status: 500 },
    );
  }
}