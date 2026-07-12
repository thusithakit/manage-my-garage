"use client";

import { useEffect, useState } from "react";
import { useVehicleStore } from "@/store/useVehicleStore";
import { Plus, Check, Loader2, Car, Calendar, Tag, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Garage() {
  const { vehicles, activeVehicle, fetchVehicles, setActiveVehicle, addVehicle, isLoading } = useVehicleStore();
  const [isAdding, setIsAdding] = useState(false);
  
  // Form State
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [licensePlate, setLicensePlate] = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    
    if (!make.trim()) {
      setFormError("Make is required.");
      return;
    }
    if (!model.trim()) {
      setFormError("Model is required.");
      return;
    }

    setSubmitting(true);
    try {
      await addVehicle({
        make: make.trim(),
        model: model.trim(),
        year: year ? parseInt(year) : null,
        licensePlate: licensePlate.trim() || null,
      });

      // Clear input fields and close adding drawer
      setMake("");
      setModel("");
      setYear("");
      setLicensePlate("");
      setIsAdding(false);
    } catch (err: any) {
      setFormError(err.message || "Failed to save vehicle.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Workspace</span>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">My Garage 🏎️</h1>
        </div>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="p-2.5 rounded-full bg-primary text-white shadow-md shadow-primary-glow flex items-center justify-center cursor-pointer hover:bg-primary/90 transition"
          >
            <Plus className="w-4.5 h-4.5" />
          </button>
        )}
      </div>

      {/* Add Vehicle Form Drawer / Panel */}
      {isAdding && (
        <div className="glass-card rounded-3xl p-5 border border-primary/20 animate-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-white text-sm">Add New Vehicle</h3>
            <button
              onClick={() => setIsAdding(false)}
              className="text-xs text-gray-500 hover:text-white transition cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {formError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs font-semibold text-red-400 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Make</label>
                <input
                  type="text"
                  placeholder="e.g. Toyota"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                  required
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Model</label>
                <input
                  type="text"
                  placeholder="e.g. Corolla"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Year</label>
                <input
                  type="number"
                  placeholder="e.g. 2022"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">License Plate</label>
                <input
                  type="text"
                  placeholder="e.g. 7XYZ99"
                  value={licensePlate}
                  onChange={(e) => setLicensePlate(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-card border border-card-border text-xs text-white focus:border-primary outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 w-full py-2.5 rounded-xl bg-primary text-xs font-bold text-white shadow-lg shadow-primary-glow flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Vehicle</span>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Vehicles List */}
      <div className="flex flex-col gap-3">
        {vehicles.length === 0 && !isLoading && (
          <div className="py-12 text-center flex flex-col items-center gap-3">
            <Car className="w-8 h-8 text-gray-600" />
            <p className="text-xs text-gray-500 max-w-[200px] mx-auto">
              Your garage is empty. Click the plus button above to add your first car.
            </p>
          </div>
        )}

        {vehicles.map((v) => {
          const isActive = activeVehicle?.id === v.id;
          return (
            <div
              key={v.id}
              onClick={() => !isActive && setActiveVehicle(v.id)}
              className={cn(
                "p-4 rounded-3xl border transition-all duration-300 flex items-center justify-between cursor-pointer",
                isActive
                  ? "bg-primary/10 border-primary shadow-[0_0_15px_rgba(139,92,246,0.1)]"
                  : "bg-card border-card-border hover:border-gray-800"
              )}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className={cn(
                    "p-3 rounded-2xl flex items-center justify-center transition-colors",
                    isActive ? "bg-primary/20 text-primary" : "bg-card-border text-gray-400"
                  )}
                >
                  <Car className="w-5 h-5" />
                </div>

                <div className="flex flex-col gap-0.5">
                  <h3 className="font-bold text-sm text-white flex items-center gap-2">
                    <span>{v.make} {v.model}</span>
                    {isActive && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full bg-primary/20 text-primary font-bold tracking-wide uppercase border border-primary/20">
                        Active
                      </span>
                    )}
                  </h3>
                  
                  <div className="flex items-center gap-3 text-[10px] text-gray-400 font-medium">
                    {v.year && (
                      <span className="flex items-center gap-0.5">
                        <Calendar className="w-3.5 h-3.5 opacity-60" />
                        <span>{v.year}</span>
                      </span>
                    )}
                    {v.licensePlate && (
                      <span className="flex items-center gap-0.5">
                        <Tag className="w-3.5 h-3.5 opacity-60" />
                        <span>{v.licensePlate}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {isActive ? (
                <div className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
              ) : (
                <div className="w-6 h-6 rounded-full bg-card border border-card-border hover:bg-card-border transition" />
              )}
            </div>
          );
        })}
      </div>

      {isLoading && !isAdding && (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      )}
    </div>
  );
}
