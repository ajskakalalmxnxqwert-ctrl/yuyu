"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SiSnapchat } from "react-icons/si";

export function Navbar() {
  const pathname = usePathname();
  const isActive = (path: string) => pathname === path;

  return (
    <nav className="w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-6xl">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-secondary text-secondary-foreground p-1.5 rounded-lg group-hover:scale-105 transition-transform">
            <SiSnapchat className="w-5 h-5" />
          </div>
          <span className="font-bold tracking-tight text-lg">SnapDownloader</span>
        </Link>
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
          <Link href="/" className={`hover:text-foreground transition-colors ${isActive("/") ? "text-foreground" : ""}`}>Tool</Link>
          <Link href="/snapchat-planets" className={`hover:text-foreground transition-colors ${isActive("/snapchat-planets") ? "text-foreground" : ""}`}>Planets</Link>
          <Link href="/snapchat-score-guide" className={`hover:text-foreground transition-colors ${isActive("/snapchat-score-guide") ? "text-foreground" : ""}`}>Score Guide</Link>
        </div>
      </div>
    </nav>
  );
}
