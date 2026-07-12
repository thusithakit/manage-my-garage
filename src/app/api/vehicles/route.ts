import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const VehicleSchema = z.object({
  make: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(1900).max(new Date().getFullYear() + 2).optional(),
  licensePlate: z.string().optional(),
});

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const vehicles = await prisma.vehicle.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(vehicles);
  } catch (error: any) {
    console.error("Error fetching vehicles:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const result = VehicleSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Invalid input data", details: result.error.format() }, { status: 400 });
    }

    const { make, model, year, licensePlate } = result.data;

    // Make active if it is the first vehicle for the user
    const existingCount = await prisma.vehicle.count({ where: { userId } });
    const active = existingCount === 0;

    const vehicle = await prisma.vehicle.create({
      data: {
        make,
        model,
        year,
        licensePlate,
        active,
        userId,
      },
    });

    return NextResponse.json(vehicle, { status: 201 });
  } catch (error: any) {
    console.error("Error creating vehicle:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Vehicle ID is required" }, { status: 400 });
    }

    // Set all other vehicles to inactive and set this one as active in a transaction
    await prisma.$transaction([
      prisma.vehicle.updateMany({
        where: { userId },
        data: { active: false },
      }),
      prisma.vehicle.update({
        where: { id, userId },
        data: { active: true },
      }),
    ]);

    return NextResponse.json({ success: true, message: "Active vehicle updated successfully" });
  } catch (error: any) {
    console.error("Error setting active vehicle:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
