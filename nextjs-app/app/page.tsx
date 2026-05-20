"use client";
import { useState } from "react";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { Search, Download, Shield, Zap, Smartphone, CheckCircle, HelpCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { ProfileResult } from "@/lib/snapchat";

async function searchSnapchat(query: string): Promise<ProfileResult> {
  const res = await fetch("/api/snapchat/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { error?: string }).error ?? "Failed to fetch stories");
  }
  return res.json();
}

export default function Home() {
  const [query, setQuery] = useState("");

  const searchMutation = useMutation({
    mutationFn: searchSnapchat,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    searchMutation.mutate(query.trim());
  };

  const handleDownload = (mediaUrl: string | null, id: string, type: string) => {
    if (!mediaUrl) return;
    const ext = type === "video" ? "mp4" : "jpg";
    const filename = `snapchat_${id}.${ext}`;
    const proxyUrl = `/api/snapchat/proxy?mediaUrl=${encodeURIComponent(mediaUrl)}&filename=${encodeURIComponent(filename)}`;
    const a = document.createElement("a");
    a.href = proxyUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <>
      {/* Hero */}
      <section className="bg-primary text-primary-foreground py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mb-6">
              Snapchat Story Downloader
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/80 mb-10 max-w-2xl mx-auto">
              Download and view Snapchat stories completely anonymously. No account required. Fast processing and HD quality downloads.
            </p>
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
                <Input
                  type="text"
                  placeholder="Enter Snapchat username or URL (e.g. johnsmith)"
                  className="pl-10 h-14 text-base bg-background text-foreground border-0 focus-visible:ring-secondary"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="h-14 px-8 text-base bg-secondary text-secondary-foreground hover:bg-secondary/90 font-bold"
                disabled={searchMutation.isPending}
              >
                {searchMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
                Download
              </Button>
            </form>
            <div className="mt-6 flex flex-wrap justify-center gap-6 text-sm text-primary-foreground/60 font-medium">
              <span className="flex items-center gap-1.5"><Shield className="w-4 h-4" /> Anonymous</span>
              <span className="flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> No Login</span>
              <span className="flex items-center gap-1.5"><Zap className="w-4 h-4" /> Instant</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Results */}
      <section className="py-12 px-4 bg-background min-h-[400px]">
        <div className="container mx-auto max-w-5xl">
          {searchMutation.isPending && (
            <div className="space-y-8 animate-pulse">
              <div className="flex items-center gap-6 p-6 border rounded-xl bg-card">
                <Skeleton className="w-24 h-24 rounded-full" />
                <div className="space-y-3">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-64" />
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="aspect-[9/16] rounded-xl" />)}
              </div>
            </div>
          )}

          {searchMutation.isError && (
            <div className="p-8 border border-destructive/20 bg-destructive/5 rounded-xl text-center">
              <Shield className="w-12 h-12 text-destructive mx-auto mb-4" />
              <h3 className="text-xl font-bold mb-2">Error Finding User</h3>
              <p className="text-muted-foreground">{searchMutation.error?.message ?? "Could not fetch user stories. Please check the username and try again."}</p>
            </div>
          )}

          {searchMutation.isSuccess && searchMutation.data && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              <Card className="overflow-hidden">
                <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-center md:items-start gap-6">
                  <Avatar className="w-24 h-24 border-4 border-background shadow-sm">
                    <AvatarImage src={searchMutation.data.profileImageUrl ?? undefined} />
                    <AvatarFallback className="text-2xl font-bold bg-muted">
                      {searchMutation.data.username.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="text-center md:text-left flex-1">
                    <h2 className="text-2xl font-bold flex items-center justify-center md:justify-start gap-2">
                      {searchMutation.data.displayName}
                      <Badge variant="secondary" className="ml-2">@{searchMutation.data.username}</Badge>
                    </h2>
                    {searchMutation.data.bio && <p className="mt-3 text-muted-foreground max-w-2xl">{searchMutation.data.bio}</p>}
                    <div className="mt-4 flex flex-wrap gap-4 justify-center md:justify-start">
                      <div className="bg-muted px-4 py-2 rounded-md">
                        <span className="block text-sm text-muted-foreground">Stories Available</span>
                        <span className="font-bold text-lg">{searchMutation.data.storyCount}</span>
                      </div>
                      {searchMutation.data.subscriberCount && (
                        <div className="bg-muted px-4 py-2 rounded-md">
                          <span className="block text-sm text-muted-foreground">Subscribers</span>
                          <span className="font-bold text-lg">{searchMutation.data.subscriberCount.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div>
                <h3 className="text-xl font-bold mb-6">Recent Stories</h3>
                {searchMutation.data.stories.length === 0 ? (
                  <div className="p-12 text-center border rounded-xl bg-muted/30">
                    <p className="text-muted-foreground">No public stories found for this user within the last 24 hours.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {searchMutation.data.stories.map((story) => (
                      <div key={story.id} className="group relative rounded-xl overflow-hidden border bg-card shadow-sm hover:shadow-md transition-shadow">
                        <div className="aspect-[9/16] relative bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={story.thumbnailUrl} alt="Story thumbnail" className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity" />
                          <div className="absolute top-2 left-2 flex gap-1">
                            <Badge variant="secondary" className="text-xs bg-black/60 text-white hover:bg-black/60 border-0">
                              {story.type === "video" ? "Video" : "Photo"}
                            </Badge>
                          </div>
                        </div>
                        <div className="p-3">
                          <Button
                            className="w-full font-semibold"
                            disabled={!story.mediaUrl}
                            onClick={() => handleDownload(story.mediaUrl ?? null, story.id, story.type)}
                          >
                            <Download className="w-4 h-4 mr-2" />
                            Download
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-4 border-t">
        <div className="container mx-auto max-w-6xl">
          <div className="mb-20">
            <h2 className="text-3xl font-bold text-center mb-12">How to Download Snapchat Stories</h2>
            <div className="grid md:grid-cols-3 gap-8">
              {[
                { n: 1, title: "Copy Username", desc: "Find the username of the public profile you want to view, or copy their profile URL." },
                { n: 2, title: "Paste & Search", desc: "Paste the username into our search bar above and hit the download button to fetch stories." },
                { n: 3, title: "Download Securely", desc: "Preview the stories and download high-quality videos or photos directly to your device." },
              ].map(({ n, title, desc }) => (
                <div key={n} className="text-center p-6 border rounded-2xl bg-card">
                  <div className="w-12 h-12 bg-secondary text-secondary-foreground rounded-full flex items-center justify-center font-bold text-xl mx-auto mb-4">{n}</div>
                  <h3 className="font-bold text-lg mb-2">{title}</h3>
                  <p className="text-muted-foreground text-sm">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-20">
            <h2 className="text-3xl font-bold text-center mb-12">Core Features</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                { icon: Shield, title: "Anonymous Viewing", desc: "View any public story without the user knowing. Your identity remains completely hidden." },
                { icon: Download, title: "HD Download", desc: "Save videos and photos in their original high-definition quality without compression." },
                { icon: Zap, title: "Fast Processing", desc: "Our robust backend fetches stories in seconds, so you don't have to wait around." },
                { icon: Smartphone, title: "Mobile Friendly", desc: "Works flawlessly on iOS, Android, and Desktop browsers. No app installation needed." },
                { icon: CheckCircle, title: "Unlimited Downloads", desc: "Download as many stories as you want. We don't impose artificial limits on our users." },
                { icon: Shield, title: "No Login Required", desc: "We never ask for your Snapchat credentials. Keep your account safe and secure." },
              ].map(({ icon: Icon, title, desc }) => (
                <Card key={title}>
                  <CardHeader>
                    <Icon className="w-8 h-8 text-primary mb-2" />
                    <CardTitle className="text-lg">{title}</CardTitle>
                    <CardDescription>{desc}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </div>

          <div className="max-w-3xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-8 flex items-center justify-center gap-3">
              <HelpCircle className="w-8 h-8" /> Frequently Asked Questions
            </h2>
            <Accordion type="single" collapsible className="w-full">
              {[
                { q: "How do I download Snapchat stories?", a: "Simply enter the target user's Snapchat username or profile URL in the search box at the top. Once their profile loads, you'll see all available public stories. Click the Download button under any story to save it." },
                { q: "Can I download stories anonymously?", a: "Yes, absolutely. Our tool acts as a proxy between you and Snapchat. Because you don't log in, your views are never registered on the user's view list. You remain 100% anonymous." },
                { q: "Is this free?", a: "Yes, our Snapchat Story Downloader is completely free to use. There are no hidden fees or premium subscriptions required for basic downloading." },
                { q: "Do I need a Snapchat account?", a: "No. You do not need the Snapchat app installed or a Snapchat account to use our web tool. Everything is handled through your browser." },
                { q: "Is there a download limit?", a: "We provide unlimited downloads for normal usage. However, to prevent abuse and ensure service stability for everyone, we have standard rate limits in place for automated requests." },
                { q: "Is it safe to use?", a: "Yes. Since we don't ask for your passwords or install any software on your device, it is completely safe. Downloads are served directly over HTTPS." },
                { q: "Does it work on mobile?", a: "Yes, the tool is fully responsive. On iOS (Safari) and Android (Chrome), downloaded videos will save directly to your Files or Gallery app depending on your device settings." },
              ].map((item, i) => (
                <AccordionItem key={i} value={`item-${i}`}>
                  <AccordionTrigger>{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>
    </>
  );
}
