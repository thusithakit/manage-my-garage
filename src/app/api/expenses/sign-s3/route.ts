import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "@/lib/s3";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { filename, contentType } = await req.json();
    if (!filename || !contentType) {
      return NextResponse.json(
        { error: "filename and contentType are required" },
        { status: 400 }
      );
    }

    const bucketName = process.env.AWS_BUCKET_NAME;
    if (!bucketName) {
      console.warn("AWS_BUCKET_NAME is not configured. Returning fallback mock presigned URL.");
      // Fallback for development without configured AWS credentials
      const mockKey = `receipts/${userId}/${Date.now()}-${filename}`;
      return NextResponse.json({
        url: `https://mock-s3-upload-url.local/${mockKey}`,
        key: mockKey,
        isMock: true,
      });
    }

    const fileKey = `receipts/${userId}/${Date.now()}-${filename}`;

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: fileKey,
      ContentType: contentType,
    });

    // Presigned URL expires in 5 minutes (300 seconds)
    const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });

    return NextResponse.json({
      url: uploadUrl,
      key: fileKey,
      isMock: false,
    });
  } catch (error: any) {
    console.error("Error in sign-s3 route handler:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
