import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const ExpenseSchema = z.object({
  vendor: z.string().min(1),
  date: z.string().min(1), // ISO format or date string
  totalAmount: z.number().nonnegative(),
  category: z.string().default("Other"),
  receiptUrl: z.string().optional(),
  rawOcrData: z.any().optional(),
  vehicleId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const vehicleId = searchParams.get("vehicleId");

    const whereClause: any = {
      vehicle: {
        userId,
      },
    };

    if (vehicleId) {
      whereClause.vehicleId = vehicleId;
    }

    const expenses = await prisma.expense.findMany({
      where: whereClause,
      include: {
        vehicle: true,
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json(expenses);
  } catch (error: any) {
    console.error("Error fetching expenses:", error);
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
    const result = ExpenseSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "Invalid input data", details: result.error.format() }, { status: 400 });
    }

    const { vendor, date, totalAmount, category, receiptUrl, rawOcrData, vehicleId } = result.data;

    // Verify vehicle belongs to user to prevent unauthorized insertion
    const vehicle = await prisma.vehicle.findFirst({
      where: { id: vehicleId, userId },
    });

    if (!vehicle) {
      return NextResponse.json({ error: "Vehicle not found or unauthorized" }, { status: 404 });
    }

    const expense = await prisma.expense.create({
      data: {
        vendor,
        date: new Date(date),
        totalAmount,
        category,
        receiptUrl,
        rawOcrData: rawOcrData || null,
        vehicleId,
      },
    });

    return NextResponse.json(expense, { status: 201 });
  } catch (error: any) {
    console.error("Error saving expense:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
