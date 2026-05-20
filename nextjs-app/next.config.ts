import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["ffmpeg-static"],
  images: {
    remotePatterns: [
      { hostname: "cf-st.sc-cdn.net" },
      { hostname: "*.sc-cdn.net" },
      { hostname: "*.snapchat.com" },
      { hostname: "*.snap.com" },
    ],
  },
};

export default nextConfig;
