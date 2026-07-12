"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserButton, SignInButton, useAuth } from "@clerk/nextjs";
import { useVehicleStore } from "@/store/useVehicleStore";
import { LayoutDashboard, ReceiptText, Car, ShieldAlert, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Navigation() {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const { vehicles, activeVehicle, fetchVehicles, setActiveVehicle } = useVehicleStore();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    if (isSignedIn) {
      fetchVehicles();
    }
  }, [fetchVehicles, isSignedIn]);

  const navItems = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Scan Receipt", href: "/expenses/new", icon: ReceiptText },
    { name: "Garage", href: "/garage", icon: Car },
  ];

  return (
    <>
      {/* Top Header Navigation */}
      <header className="fixed top-0 left-0 right-0 h-16 glass-panel border-b border-card-border z-40 flex items-center justify-between px-4 select-none">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center font-bold text-white shadow-md">
            G
          </div>
          <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            MyGarage
          </span>
        </div>

        {/* Vehicle Quick Switcher */}
        {isSignedIn ? (
          <div className="flex items-center gap-3">
            {vehicles.length > 0 ? (
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-card-border text-xs font-semibold text-gray-300 hover:text-white transition cursor-pointer"
                >
                  <span>{activeVehicle ? `${activeVehicle.make} ${activeVehicle.model}` : "Select Vehicle"}</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                </button>

                {dropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                    <div className="absolute right-0 mt-2 w-48 rounded-xl bg-card border border-card-border shadow-lg py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                      <div className="px-3 py-1.5 text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                        Active Vehicle
                      </div>
                      {vehicles.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            setActiveVehicle(v.id);
                            setDropdownOpen(false);
                          }}
                          className={cn(
                            "w-full text-left px-4 py-2 text-xs transition-colors cursor-pointer",
                            v.active
                              ? "bg-primary/20 text-primary font-semibold"
                              : "text-gray-300 hover:bg-card-border hover:text-white"
                          )}
                        >
                          {v.make} {v.model}
                        </button>
                      ))}
                      <div className="border-t border-card-border my-1" />
                      <Link
                        href="/garage"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2 text-xs text-primary font-semibold hover:bg-card-border transition-colors text-center"
                      >
                        + Manage Garage
                      </Link>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link
                href="/garage"
                className="text-[10px] px-2 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 font-semibold flex items-center gap-1 animate-pulse"
              >
                <ShieldAlert className="w-3 h-3" />
                <span>Add a Vehicle</span>
              </Link>
            )}
            <UserButton />
          </div>
        ) : (
          <div className="px-3 py-1.5 rounded-full bg-primary hover:bg-primary/80 transition text-xs font-semibold text-white shadow shadow-primary-glow cursor-pointer">
            <SignInButton mode="modal" />
          </div>
        )}
      </header>

      {/* Bottom Mobile Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 h-16 glass-panel border-t border-card-border z-40 flex items-center justify-around pb-safe select-none">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center flex-1 h-full py-1 text-center group"
            >
              <div
                className={cn(
                  "p-1.5 rounded-xl transition-all duration-200 flex items-center justify-center",
                  isActive
                    ? "bg-primary/15 text-primary scale-110 shadow-[0_0_12px_rgba(139,92,246,0.15)]"
                    : "text-gray-400 group-hover:text-gray-200"
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={cn(
                  "text-[9px] mt-0.5 font-semibold transition-colors",
                  isActive ? "text-primary" : "text-gray-400 group-hover:text-gray-200"
                )}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
