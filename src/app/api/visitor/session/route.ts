import { NextResponse } from "next/server";
import { ensureVisitorSessionService } from "@/services/visitor/visitor.service";

export async function POST() {
  try {
    const session = await ensureVisitorSessionService({ incrementVisit: true });

    if (session.isBlocked) {
      return NextResponse.json(
        { success: false, message: "Access denied" },
        { status: 403 },
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        visitorKey: session.visitorKey,
        isNew: session.isNew,
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "TOO_MANY_VISITOR_SESSIONS"
    ) {
      return NextResponse.json(
        { success: false, message: "Too many requests. Try again later." },
        { status: 429 },
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to initialize visitor session" },
      { status: 500 },
    );
  }
}