import Link from "next/link";

const links = [
  { href: "/", label: "Chat" },
  { href: "/library", label: "Library" },
  { href: "/auth", label: "Auth" },
  { href: "/settings", label: "Settings" },
];

export function AppNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/60 bg-white/70 backdrop-blur-md">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-3 sm:px-8">
        <Link href="/" className="text-sm font-bold tracking-[0.15em] text-slate-900">
          MOVIECHAT
        </Link>
        <div className="flex items-center gap-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  );
}
