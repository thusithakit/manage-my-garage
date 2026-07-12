import { create } from "zustand";

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number | null;
  licensePlate: string | null;
  active: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Expense {
  id: string;
  vendor: string;
  date: string; // ISO string format YYYY-MM-DD
  totalAmount: number;
  category: string;
  receiptUrl: string | null;
  rawOcrData: any;
  vehicleId: string;
  createdAt: string;
  updatedAt: string;
}

interface VehicleState {
  vehicles: Vehicle[];
  activeVehicle: Vehicle | null;
  isLoading: boolean;
  error: string | null;
  draftExpense: Partial<Expense> | null;

  fetchVehicles: () => Promise<void>;
  setActiveVehicle: (vehicleId: string) => Promise<void>;
  addVehicle: (vehicle: Omit<Vehicle, "id" | "userId" | "active" | "createdAt" | "updatedAt">) => Promise<void>;
  setDraftExpense: (draft: Partial<Expense> | null) => void;
  clearDraftExpense: () => void;
}

export const useVehicleStore = create<VehicleState>((set, get) => ({
  vehicles: [],
  activeVehicle: null,
  isLoading: false,
  error: null,
  draftExpense: null,

  fetchVehicles: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch("/api/vehicles");
      if (!response.ok) {
        throw new Error("Failed to fetch vehicles from server.");
      }
      const vehicles: Vehicle[] = await response.json();
      const active = vehicles.find((v) => v.active) || vehicles[0] || null;
      set({ vehicles, activeVehicle: active, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  setActiveVehicle: async (vehicleId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch("/api/vehicles", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: vehicleId }),
      });
      if (!response.ok) {
        throw new Error("Failed to set active vehicle on server.");
      }

      const updatedVehicles = get().vehicles.map((v) => ({
        ...v,
        active: v.id === vehicleId,
      }));
      const active = updatedVehicles.find((v) => v.id === vehicleId) || null;

      set({ vehicles: updatedVehicles, activeVehicle: active, isLoading: false });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  addVehicle: async (newVehicle) => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newVehicle),
      });
      if (!response.ok) {
        throw new Error("Failed to add vehicle to server.");
      }
      const createdVehicle: Vehicle = await response.json();

      const updatedVehicles = [...get().vehicles, createdVehicle];
      // If it is marked active by the database (first vehicle), active updates
      const active = createdVehicle.active
        ? createdVehicle
        : get().activeVehicle || createdVehicle;

      set({
        vehicles: updatedVehicles,
        activeVehicle: active,
        isLoading: false,
      });
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
    }
  },

  setDraftExpense: (draft) => set({ draftExpense: draft }),
  clearDraftExpense: () => set({ draftExpense: null }),
}));
