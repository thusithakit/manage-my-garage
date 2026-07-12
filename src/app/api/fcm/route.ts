import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const FcmTokenSchema = z.object({
  token: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const result = FcmTokenSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Invalid token structure" }, { status: 400 });
    }

    const { token } = result.data;

    // Upsert the FCM token. If it already exists, link it to the current user
    const fcmToken = await prisma.fcmToken.upsert({
      where: { token },
      update: { userId },
      create: { token, userId },
    });

    return NextResponse.json({ success: true, data: fcmToken });
  } catch (error: any) {
    console.error("Error upserting FCM token:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
