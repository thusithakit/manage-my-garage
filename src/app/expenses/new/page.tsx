"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useVehicleStore } from "@/store/useVehicleStore";
import {
  UploadCloud,
  FileText,
  AlertCircle,
  Loader2,
  Calendar,
  DollarSign,
  Store,
  Tag,
  ArrowLeft
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function NewExpense() {
  const router = useRouter();
  const { activeVehicle, draftExpense, setDraftExpense, clearDraftExpense } = useVehicleStore();

  // Upload & OCR states
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [stepMessage, setStepMessage] = useState("");
  const [processError, setProcessError] = useState("");

  // Final Form states
  const [vendor, setVendor] = useState("");
  const [date, setDate] = useState("");
  const [totalAmount, setTotalAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [savingExpense, setSavingExpense] = useState(false);

  const categories = ["Fuel", "Maintenance", "Tolls", "Insurance", "Other"];

  const handleFileChange = (selectedFile: File) => {
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
    clearDraftExpense();
    setProcessError("");
    
    // Automatically trigger the upload and extraction sequence
    runExtractionSequence(selectedFile);
  };

  const runExtractionSequence = async (targetFile: File) => {
    setIsProcessing(true);
    setStepMessage("Generating secure upload link...");
    setProcessError("");

    try {
      // 1. Get S3 Presigned URL
      const signResponse = await fetch("/api/expenses/sign-s3", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: targetFile.name,
          contentType: targetFile.type,
        }),
      });

      if (!signResponse.ok) {
        throw new Error("Failed to configure upload settings with S3.");
      }

      const { url, key, isMock } = await signResponse.json();

      // 2. Upload image to S3 (or mock upload)
      setStepMessage("Uploading receipt image to storage...");
      let finalImageUrl = url;

      if (isMock) {
        // Simulate S3 upload delay in development mode
        await new Promise((resolve) => setTimeout(resolve, 1000));
        // Use a mock local URL or public image placeholder for Gemini fallback extraction
        finalImageUrl = `https://mock-s3-upload-url.local/${key}`;
      } else {
        const uploadResponse = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": targetFile.type },
          body: targetFile,
        });

        if (!uploadResponse.ok) {
          throw new Error("Failed to store receipt in S3 storage.");
        }
        
        // Strip out the query params to get clean URL
        finalImageUrl = url.split("?")[0];
      }

      // 3. Extract OCR with Gemini 3 Flash
      setStepMessage("Gemini AI is analyzing receipt contents...");
      const extractResponse = await fetch("/api/expenses/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageUrl: finalImageUrl,
          mimeType: targetFile.type,
        }),
      });

      if (!extractResponse.ok) {
        throw new Error("AI extraction failed to scan the image.");
      }

      const ocrResult = await extractResponse.json();

      // Set state in Zustand and populate local inputs
      setDraftExpense({
        ...ocrResult,
        receiptUrl: finalImageUrl,
      });

      setVendor(ocrResult.vendor || "");
      setDate(ocrResult.date || "");
      setTotalAmount(ocrResult.totalAmount?.toString() || "");
      setCategory(ocrResult.category || "Other");

    } catch (err: any) {
      console.error(err);
      setProcessError(err.message || "An unexpected error occurred during receipt scan.");
    } finally {
      setIsProcessing(false);
      setStepMessage("");
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle?.id) {
      setProcessError("No active vehicle selected to bind the expense to.");
      return;
    }

    setSavingExpense(true);
    setProcessError("");

    try {
      const response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendor: vendor.trim(),
          date,
          totalAmount: parseFloat(totalAmount),
          category,
          receiptUrl: draftExpense?.receiptUrl || null,
          rawOcrData: draftExpense?.rawOcrData || null,
          vehicleId: activeVehicle.id,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save expense entry in database.");
      }

      // Redirect home on success
      clearDraftExpense();
      router.push("/");
    } catch (err: any) {
      setProcessError(err.message || "Failed to save the expense.");
    } finally {
      setSavingExpense(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="p-2.5 rounded-full bg-card border border-card-border text-gray-400 hover:text-white transition flex items-center justify-center cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-primary">Expense Log</span>
          <h1 className="text-xl font-bold tracking-tight text-white mt-0.5">Scan Receipt</h1>
        </div>
      </div>

      {!activeVehicle ? (
        <div className="glass-card rounded-3xl p-6 border-amber-500/20 text-center flex flex-col items-center gap-3">
          <AlertCircle className="w-8 h-8 text-amber-500" />
          <h3 className="font-bold text-white text-sm">No active vehicle</h3>
          <p className="text-xs text-gray-500">
            You must add and set an active vehicle in the garage before scanning receipts.
          </p>
          <Link href="/garage" className="mt-1 text-xs text-primary font-bold hover:underline">
            Go to Garage →
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* S3 Sign & Upload Error */}
          {processError && (
            <div className="p-3.5 rounded-2xl bg-red-500/10 border border-red-500/20 text-xs font-semibold text-red-400 flex items-center gap-2 animate-pulse">
              <AlertCircle className="w-4.5 h-4.5 shrink-0" />
              <span>{processError}</span>
            </div>
          )}

          {/* Receipt Upload Dropzone */}
          {!draftExpense && !isProcessing && (
            <div className="relative">
              <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-card-border hover:border-primary/50 rounded-3xl cursor-pointer bg-card/45 hover:bg-card/75 transition-all duration-300">
                <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                  <div className="p-4 rounded-2xl bg-primary/10 text-primary mb-3.5 shadow-sm">
                    <UploadCloud className="w-7 h-7" />
                  </div>
                  <p className="text-xs font-bold text-white mb-1.5">Upload Receipt Image</p>
                  <p className="text-[10px] text-gray-500 max-w-[200px]">
                    Drag and drop or tap camera to select raw file (PNG, JPG)
                  </p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
                />
              </label>
            </div>
          )}

          {/* Scanning / Loading Visualizer */}
          {isProcessing && previewUrl && (
            <div className="glass-panel rounded-3xl overflow-hidden p-6 flex flex-col items-center justify-center gap-6 border-primary/20 relative">
              <div className="w-40 h-56 rounded-2xl overflow-hidden relative border border-card-border shadow-inner">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={previewUrl} alt="Receipt preview" className="w-full h-full object-cover opacity-75" />
                <div className="scanner-line" />
              </div>

              <div className="text-center flex flex-col gap-1.5 z-10">
                <h3 className="text-xs font-bold text-white flex items-center justify-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  <span>Extracting receipt data...</span>
                </h3>
                <p className="text-[10px] text-gray-400 font-medium">{stepMessage}</p>
              </div>
            </div>
          )}

          {/* OCR Result Review Form */}
          {draftExpense && !isProcessing && (
            <div className="glass-card rounded-3xl p-5 flex flex-col gap-5 border border-primary/15 animate-in slide-in-from-bottom-6 duration-350">
              <div className="flex items-center justify-between border-b border-card-border pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">Review & Save</span>
                <button
                  onClick={() => {
                    setFile(null);
                    setPreviewUrl(null);
                    clearDraftExpense();
                  }}
                  className="text-[10px] uppercase font-bold text-gray-500 hover:text-white transition cursor-pointer"
                >
                  Scan Again
                </button>
              </div>

              <form onSubmit={handleSaveExpense} className="flex flex-col gap-4">
                {/* Vendor Field */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider flex items-center gap-1">
                    <Store className="w-3.5 h-3.5" />
                    <span>Vendor / Merchant</span>
                  </label>
                  <input
                    type="text"
                    value={vendor}
                    onChange={(e) => setVendor(e.target.value)}
                    className="px-3.5 py-2.5 rounded-2xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  {/* Total Amount Field */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>Total Amount ($)</span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={totalAmount}
                      onChange={(e) => setTotalAmount(e.target.value)}
                      className="px-3.5 py-2.5 rounded-2xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                      required
                    />
                  </div>

                  {/* Transaction Date Field */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Transaction Date</span>
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="px-3.5 py-2.5 rounded-2xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                      required
                    />
                  </div>
                </div>

                {/* Category Selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Category</span>
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={cn(
                          "py-2 rounded-xl text-[10px] font-bold border transition cursor-pointer text-center",
                          category === cat
                            ? "bg-primary/20 border-primary text-primary"
                            : "bg-card border-card-border text-gray-400 hover:text-white"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Confirm & Save Button */}
                <button
                  type="submit"
                  disabled={savingExpense}
                  className="mt-2 w-full py-3 rounded-2xl bg-gradient-to-r from-primary to-secondary font-bold text-sm text-white shadow-lg shadow-primary-glow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 transition"
                >
                  {savingExpense ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Saving Expense...</span>
                    </>
                  ) : (
                    <span>Confirm & Save Expense</span>
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
