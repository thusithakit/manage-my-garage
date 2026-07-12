import { headers } from "next/headers";
import { Webhook } from "svix";
import { prisma } from "@/lib/prisma";

// Type definitions matching Clerk webhook event structures
interface ClerkWebhookUserEvent {
  type: "user.created" | "user.updated" | "user.deleted";
  data: {
    id: string;
    email_addresses?: Array<{ email_address: string }>;
    first_name?: string;
    last_name?: string;
    image_url?: string;
  };
}

export async function POST(req: Request) {
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  // Get the raw JSON body
  const payload = await req.json();
  const body = JSON.stringify(payload);

  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.warn("CLERK_WEBHOOK_SECRET is missing. Bypassing signature verification for development.");
    // Bypass verification in local development when keys are not configured
    await handleWebhookEvent(payload as ClerkWebhookUserEvent);
    return new Response("Webhook processed (development mode)", { status: 200 });
  }

  // Verify headers are present
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Error: Missing svix headers", {
      status: 400,
    });
  }

  const wh = new Webhook(webhookSecret);
  let evt: ClerkWebhookUserEvent;

  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as ClerkWebhookUserEvent;
  } catch (err: any) {
    console.error("Error verifying webhook:", err);
    return new Response("Error: Webhook signature verification failed", {
      status: 400,
    });
  }

  await handleWebhookEvent(evt);

  return new Response("Webhook successfully verified and processed", { status: 200 });
}

async function handleWebhookEvent(evt: ClerkWebhookUserEvent) {
  const { type, data } = evt;

  if (type === "user.created" || type === "user.updated") {
    const id = data.id;
    const email = data.email_addresses?.[0]?.email_address || "";
    const name = `${data.first_name || ""} ${data.last_name || ""}`.trim() || null;
    const avatarUrl = data.image_url || null;

    if (!id || !email) {
      console.warn("Skipping sync: User ID or email is missing");
      return;
    }

    try {
      await prisma.user.upsert({
        where: { id },
        update: { email, name, avatarUrl },
        create: { id, email, name, avatarUrl },
      });
      console.log(`User ${id} synchronized to database successfully.`);
    } catch (dbError) {
      console.error("Database error while synchronizing user:", dbError);
    }
  } else if (type === "user.deleted") {
    const id = data.id;
    if (!id) return;

    try {
      await prisma.user.delete({
        where: { id },
      });
      console.log(`User ${id} deleted from database successfully.`);
    } catch (dbError) {
      console.error("Database error while deleting user:", dbError);
    }
  }
}
