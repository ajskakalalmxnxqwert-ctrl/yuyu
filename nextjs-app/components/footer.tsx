import Link from "next/link";

export function Footer() {
  return (
    <footer className="w-full border-t border-border bg-muted/30 py-12 mt-auto">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="col-span-1 md:col-span-2">
            <h3 className="font-bold text-lg mb-4">SnapDownloader</h3>
            <p className="text-muted-foreground text-sm max-w-sm">
              A professional utility to view and download Snapchat stories anonymously. Fast, reliable, and completely free.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Guides</h4>
            <ul className="space-y-2 text-sm text-muted-foreground flex flex-col">
              <li><Link href="/how-to-create-public-profile" className="hover:text-foreground transition-colors">Create Public Profile</Link></li>
              <li><Link href="/how-to-get-verified-snapchat" className="hover:text-foreground transition-colors">Get Verified</Link></li>
              <li><Link href="/snapchat-plus-guide" className="hover:text-foreground transition-colors">Snapchat+ Guide</Link></li>
              <li><Link href="/snapchat-score-not-updating" className="hover:text-foreground transition-colors">Score Not Updating</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Legal</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><span className="hover:text-foreground transition-colors cursor-pointer">Privacy Policy</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-pointer">Terms of Service</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-pointer">Disclaimer</span></li>
              <li><span className="hover:text-foreground transition-colors cursor-pointer">Contact Us</span></li>
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-border text-center text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()} SnapDownloader. We are not affiliated with, endorsed, or sponsored by Snapchat Inc.</p>
        </div>
      </div>
    </footer>
  );
}
