"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Moon, Sun, Tooth } from "@phosphor-icons/react";
import { useTheme } from "./ThemeProvider";

export function SiteHeader() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const isDashboard = pathname?.startsWith("/dashboard");

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#0F1F3D] text-white">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-white transition-opacity hover:opacity-90"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Tooth size={20} weight="fill" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight">
              Lumina Dental
            </span>
            <span className="block text-[10px] font-medium text-blue-200/80">
              Dental Clinic &amp; CRM
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
        >
          <Link href="/#specialists" className="whitespace-nowrap transition-colors hover:text-white">
            Our Doctors
          </Link>
          <Link href="/#lookup" className="whitespace-nowrap transition-colors hover:text-white">
            Check My Visit
          </Link>
          <Link href="/#whatsapp" className="whitespace-nowrap transition-colors hover:text-white">
            WhatsApp Booking
          </Link>
          <Link
            href="/dashboard"
            className={`whitespace-nowrap rounded-lg px-3 py-1.5 transition-colors ${
              isDashboard
                ? "bg-blue-600 text-white"
                : "bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            Admin Dashboard
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            {theme === "dark" ? (
              <Sun size={17} weight="regular" aria-hidden="true" />
            ) : (
              <Moon size={17} weight="regular" aria-hidden="true" />
            )}
          </button>

          <a
            href="#book-slot"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-500 sm:text-sm"
          >
            <span>Book Visit</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
