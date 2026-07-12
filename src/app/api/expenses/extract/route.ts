import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ai } from "@/lib/gemini";
import { z } from "zod";

// Zod schema for client request validation
const ExtractRequestBody = z.object({
  imageUrl: z.string(),
  mimeType: z.string().optional().default("image/jpeg"),
});

// JSON Schema for Gemini structure definition
const extractionSchema = {
  type: "OBJECT",
  properties: {
    vendor: {
      type: "STRING",
      description: "The name of the vendor/merchant on the receipt. Make sure it is cleaned and normalized (e.g., 'Shell', 'AutoZone', 'Jiffy Lube'). If not found, use 'Unknown'.",
    },
    date: {
      type: "STRING",
      description: "The date of the receipt transaction in YYYY-MM-DD format. If not found or ambiguous, return today's date.",
    },
    totalAmount: {
      type: "NUMBER",
      description: "The total amount paid. This should be a decimal number. If not found, return 0.00.",
    },
    category: {
      type: "STRING",
      description: "The category of the expense. Must be one of: Fuel, Maintenance, Tolls, Insurance, Other.",
    },
  },
  required: ["vendor", "date", "totalAmount", "category"],
};

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parseResult = ExtractRequestBody.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json({ error: "Invalid request body", details: parseResult.error.format() }, { status: 400 });
    }

    const { imageUrl, mimeType } = parseResult.data;

    // Trigger mock extraction if mock S3 URL or no GEMINI_API_KEY is configured
    const isMock = imageUrl.includes("mock-s3-upload-url") || !process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "mock-api-key";

    if (isMock) {
      console.log("Mock extraction triggered for URL:", imageUrl);
      // Simulate API latency
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return NextResponse.json({
        vendor: "Costco Gasoline",
        date: new Date().toISOString().split("T")[0],
        totalAmount: 48.75,
        category: "Fuel",
        rawOcrData: {
          mock: true,
          originalUrl: imageUrl,
          message: "This is mock data extracted because AWS/Gemini keys are not configured or a mock upload was detected.",
        },
      });
    }

    // Fetch the image from S3 (which may be a signed URL) and convert to base64
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      return NextResponse.json({ error: "Failed to download receipt image for OCR" }, { status: 400 });
    }
    const arrayBuffer = await imageResponse.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");

    // Call Gemini 2.5 Flash for multimodal processing
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        "Analyze this receipt image and extract the vendor/merchant name, the transaction date, the total amount paid, and categorize it as either Fuel, Maintenance, Tolls, Insurance, or Other.",
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: extractionSchema,
      },
    });

    const text = response.text;
    if (!text) {
      throw new Error("Empty response from Gemini API");
    }

    const jsonResult = JSON.parse(text);

    return NextResponse.json({
      ...jsonResult,
      rawOcrData: jsonResult,
    });
  } catch (error: any) {
    console.error("Error in extract route handler:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
