import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TrackMate",
    short_name: "TrackMate",
    description: "Plan your day. Build the habit. Hit the goal.",
    start_url: "/",
    display: "standalone",
    background_color: "#090D19",
    theme_color: "#090D19",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
