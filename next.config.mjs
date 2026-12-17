// next.config.ts
var nextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "webnion.com", pathname: "/public/uploads/**" },
      // Admin uploads, once Cloudinary keys are set on the API
      { protocol: "https", hostname: "res.cloudinary.com" },
      // Admin uploads while there are no Cloudinary keys
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" }
    ]
  },
  // Files uploaded from the admin panel live on the API server but are served from this site's address,
  // so saved paths stay the same if the API moves. API_URL must be set when building.
  async rewrites() {
    if (!process.env.API_URL) return [];
    const origin = new URL(process.env.API_URL).origin;
    return [
      { source: "/uploads/:path*", destination: `${origin}/uploads/:path*` },
      { source: "/public/uploads/:path*", destination: `${origin}/uploads/:path*` }
    ];
  },
  // The blog is called Insights now. Old links and search results keep working, query strings included.
  async redirects() {
    return [
      { source: "/:locale(en|bn)/blog", destination: "/:locale/insights", permanent: true },
      { source: "/:locale(en|bn)/blog/:slug", destination: "/:locale/insights/:slug", permanent: true },
      { source: "/blog", destination: "/en/insights", permanent: true },
      { source: "/blog/:slug", destination: "/en/insights/:slug", permanent: true }
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }
        ]
      }
    ];
  }
};
var next_config_default = nextConfig;
export {
  next_config_default as default
};

