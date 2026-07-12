import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMessagingInstance as getMessaging } from "@/lib/firebase-admin";

export async function GET(req: NextRequest) {
  try {
    // 1. Verify cron authorization in production
    const authHeader = req.headers.get("authorization");
    const isCronSecretValid = authHeader === `Bearer ${process.env.CRON_SECRET}`;

    if (process.env.NODE_ENV === "production" && !isCronSecretValid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 2. Fetch all registered FCM tokens
    const tokens = await prisma.fcmToken.findMany({
      select: {
        token: true,
      },
    });

    const tokenStrings = tokens.map((t) => t.token);

    if (tokenStrings.length === 0) {
      return NextResponse.json({
        message: "No device tokens registered. Notification skipped.",
        count: 0,
      });
    }

    const messaging = getMessaging();
    const title = "Weekly Mileage Check 🚗";
    const body = "Don't forget to log your vehicle's current mileage and receipts to keep your expense reports up to date!";

    if (!messaging) {
      console.log(`[Mock Notification] Target tokens: ${tokenStrings.length}. Payload: { title: "${title}", body: "${body}" }`);
      return NextResponse.json({
        message: "Notifications dispatched in Mock Mode (Firebase Admin not configured).",
        count: tokenStrings.length,
        mocked: true,
      });
    }

    // 3. Batch dispatch notifications
    const messages = tokenStrings.map((token) => ({
      token,
      notification: {
        title,
        body,
      },
      webpush: {
        notification: {
          icon: "/icons/icon-192x192.png",
          badge: "/icons/icon-192x192.png",
          clickAction: "/",
        },
      },
    }));

    const response = await messaging.sendEach(messages);

    console.log(`Dispatched ${response.responses.length} notifications. Success: ${response.successCount}, Failure: ${response.failureCount}`);

    return NextResponse.json({
      message: "Notifications dispatched successfully",
      successCount: response.successCount,
      failureCount: response.failureCount,
    });
  } catch (error: any) {
    console.error("Error in mileage-reminder cron handler:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
