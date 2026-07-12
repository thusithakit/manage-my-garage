"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { useVehicleStore } from "@/store/useVehicleStore";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  Fuel,
  Wrench,
  Receipt,
  Plus,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Car,
  BellRing
} from "lucide-react";

interface DBExpense {
  id: string;
  vendor: string;
  date: string;
  totalAmount: number;
  category: string;
  receiptUrl: string | null;
}

export default function Dashboard() {
  const { user } = useUser();
  const { activeVehicle, vehicles, isLoading: vehiclesLoading } = useVehicleStore();
  const [expenses, setExpenses] = useState<DBExpense[]>([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [triggerReminderLoading, setTriggerReminderLoading] = useState(false);
  const [reminderMessage, setReminderMessage] = useState("");

  // Fetch expenses when the active vehicle changes
  useEffect(() => {
    if (!activeVehicle?.id) {
      setExpenses([]);
      return;
    }

    const fetchExpenses = async () => {
      setLoadingExpenses(true);
      try {
        const response = await fetch(`/api/expenses?vehicleId=${activeVehicle.id}`);
        if (response.ok) {
          const data = await response.json();
          setExpenses(data);
        }
      } catch (err) {
        console.error("Error loading expenses:", err);
      } finally {
        setLoadingExpenses(false);
      }
    };

    fetchExpenses();
  }, [activeVehicle]);

  // Calculations
  const totalSpend = expenses.reduce((sum, exp) => sum + exp.totalAmount, 0);

  // Group by category
  const categories = ["Fuel", "Maintenance", "Tolls", "Insurance", "Other"];
  const categoryTotals = categories.reduce((acc, cat) => {
    acc[cat] = expenses
      .filter((exp) => exp.category.toLowerCase() === cat.toLowerCase())
      .reduce((sum, exp) => sum + exp.totalAmount, 0);
    return acc;
  }, {} as Record<string, number>);

  // Find max category to draw proportional chart values
  const maxCategoryTotal = Math.max(...Object.values(categoryTotals), 1);

  // Helper styling for category icons
  const getCategoryTheme = (category: string) => {
    switch (category) {
      case "Fuel":
        return { icon: Fuel, color: "text-emerald-400", bg: "bg-emerald-500/10", barColor: "bg-emerald-500" };
      case "Maintenance":
        return { icon: Wrench, color: "text-violet-400", bg: "bg-violet-500/10", barColor: "bg-violet-500" };
      case "Tolls":
        return { icon: Receipt, color: "text-amber-400", bg: "bg-amber-500/10", barColor: "bg-amber-500" };
      case "Insurance":
        return { icon: Receipt, color: "text-blue-400", bg: "bg-blue-500/10", barColor: "bg-blue-500" };
      default:
        return { icon: Receipt, color: "text-purple-400", bg: "bg-purple-500/10", barColor: "bg-purple-500" };
    }
  };

  // Trigger FCM mileage reminder test endpoint
  const testMileageReminder = async () => {
    setTriggerReminderLoading(true);
    setReminderMessage("");
    try {
      const response = await fetch("/api/cron/mileage-reminder");
      const data = await response.json();
      if (response.ok) {
        setReminderMessage(`Reminder run! Tokens sent: ${data.count}`);
      } else {
        setReminderMessage("Notification error");
      }
    } catch (e) {
      setReminderMessage("Network error");
    } finally {
      setTriggerReminderLoading(false);
      setTimeout(() => setReminderMessage(""), 5000);
    }
  };

  const isPageLoading = vehiclesLoading || loadingExpenses;

  return (
    <div className="flex-1 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
      {/* Welcome Card */}
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-primary">Overview</span>
          <h1 className="text-2xl font-bold tracking-tight text-white mt-1">
            Hi, {user?.firstName || "Driver"} 🛞
          </h1>
        </div>
        <button
          onClick={testMileageReminder}
          disabled={triggerReminderLoading}
          className="p-2.5 rounded-full bg-card border border-card-border text-gray-400 hover:text-white transition flex items-center justify-center cursor-pointer disabled:opacity-50"
          title="Test weekly push notification trigger"
        >
          <BellRing className={`w-4 h-4 ${triggerReminderLoading ? "animate-bounce text-primary" : ""}`} />
        </button>
      </div>

      {reminderMessage && (
        <div className="px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/20 text-xs font-semibold text-primary flex items-center gap-2 animate-pulse">
          <AlertCircle className="w-4 h-4" />
          <span>{reminderMessage}</span>
        </div>
      )}

      {/* No Vehicles Prompt */}
      {!isPageLoading && vehicles.length === 0 && (
        <div className="glass-card rounded-3xl p-6 border-amber-500/20 text-center flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
            <Car className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">No vehicles configured</h3>
            <p className="text-xs text-gray-400 mt-1">
              Add your vehicle in the garage first to start tracking receipts and expenses.
            </p>
          </div>
          <Link
            href="/garage"
            className="px-4 py-2 rounded-full bg-primary text-xs font-semibold text-white shadow-lg shadow-primary-glow flex items-center gap-1.5 cursor-pointer hover:bg-primary/95 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Vehicle</span>
          </Link>
        </div>
      )}

      {/* Spend Summary Card */}
      {!isPageLoading && vehicles.length > 0 && (
        <div className="glass-card rounded-3xl p-6 relative overflow-hidden flex flex-col gap-4">
          {/* Subtle background glow */}
          <div className="absolute -top-12 -right-12 w-32 h-32 rounded-full bg-primary/20 blur-3xl" />
          
          <div className="flex items-center justify-between z-10">
            <span className="text-xs font-medium text-gray-400">Total Spend ({activeVehicle ? `${activeVehicle.make} ${activeVehicle.model}` : "Active Vehicle"})</span>
            <div className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
              <TrendingUp className="w-3 h-3" />
              <span>Real-time</span>
            </div>
          </div>

          <div className="z-10">
            <span className="text-4xl font-extrabold tracking-tight text-white">
              {formatCurrency(totalSpend)}
            </span>
          </div>

          {/* Quick Action Button */}
          <div className="z-10 mt-2">
            <Link
              href="/expenses/new"
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-primary to-secondary text-center font-bold text-sm text-white shadow-lg shadow-primary-glow hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer duration-200"
            >
              <Plus className="w-4 h-4" />
              <span>Scan Receipt</span>
            </Link>
          </div>
        </div>
      )}

      {/* Spent Distribution Chart */}
      {!isPageLoading && expenses.length > 0 && (
        <div className="glass-card rounded-3xl p-6 flex flex-col gap-4 border border-card-border">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">Category Breakdown</h3>
            <span className="text-[10px] text-gray-400">Proportional spend</span>
          </div>

          <div className="flex flex-col gap-3">
            {categories.map((cat) => {
              const amount = categoryTotals[cat] || 0;
              const percent = totalSpend > 0 ? (amount / totalSpend) * 100 : 0;
              const { icon: Icon, color, bg, barColor } = getCategoryTheme(cat);

              if (amount === 0) return null;

              return (
                <div key={cat} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${bg} ${color}`}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <span className="font-semibold text-gray-200">{cat}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-white">{formatCurrency(amount)}</span>
                      <span className="text-[10px] text-gray-500 ml-1.5">({percent.toFixed(0)}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-card rounded-full overflow-hidden">
                    <div
                      className={`h-full ${barColor} rounded-full transition-all duration-500`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Expenses List */}
      {!isPageLoading && expenses.length > 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white">Recent Expenses</h3>
            <span className="text-xs text-primary font-semibold">View All</span>
          </div>

          <div className="flex flex-col gap-2.5">
            {expenses.slice(0, 5).map((exp) => {
              const { icon: Icon, color, bg } = getCategoryTheme(exp.category);
              return (
                <div
                  key={exp.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-card border border-card-border hover:border-gray-800 transition-all duration-200"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl ${bg} ${color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white">{exp.vendor}</h4>
                      <span className="text-[10px] text-gray-500">{formatDate(exp.date)}</span>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-1.5">
                    <span className="text-xs font-extrabold text-white">
                      {formatCurrency(exp.totalAmount)}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5 text-gray-600" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {isPageLoading && (
        <div className="flex flex-col gap-4 animate-pulse">
          <div className="h-10 bg-card rounded-xl w-1/3" />
          <div className="h-44 bg-card rounded-3xl" />
          <div className="h-44 bg-card rounded-3xl" />
          <div className="h-20 bg-card rounded-2xl" />
        </div>
      )}

      {/* No Expenses Empty State */}
      {!isPageLoading && vehicles.length > 0 && expenses.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center py-12 text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-card border border-card-border flex items-center justify-center text-gray-600">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-gray-300 text-sm">No expenses logged yet</h3>
            <p className="text-xs text-gray-500 mt-1 max-w-[240px] mx-auto">
              Scan receipts to upload and let AI populate expense items automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
