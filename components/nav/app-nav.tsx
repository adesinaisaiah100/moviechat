"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { Clapperboard, MessageSquare, Settings, UserRound } from "lucide-react";

const links = [
  { href: "/", label: "Chat", icon: MessageSquare },
  { href: "/library", label: "Library", icon: Clapperboard },
  { href: "/auth", label: "Auth", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/35 backdrop-blur-xl">
      <nav className="flex w-full items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-sm font-bold tracking-[0.15em] text-white">
          MOVIECHAT
        </Link>
        <div className="flex items-center gap-2">
          {links.map((link) => (
            (() => {
              const Icon = link.icon;
              const active = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "border-white/20 bg-white/10 text-white"
                      : "border-white/10 bg-black/35 text-white/80 hover:border-white/20 hover:text-white"
                  }`}
                >
                  <Icon size={13} />
                  {link.label}
                </Link>
              );
            })()
          ))}
        </div>
      </nav>
    </header>
  );
}
