import { withSentryConfig } from "@sentry/nextjs";
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{protocol:"https",hostname:"images.unsplash.com"},...(process.env.NEXT_PUBLIC_SUPABASE_IMAGE_HOST?[{protocol:"https",hostname:process.env.NEXT_PUBLIC_SUPABASE_IMAGE_HOST,pathname:"/storage/v1/object/public/karma-media/**"}]:[])],
    formats:["image/avif","image/webp"],
    dangerouslyAllowSVG:false
  },

  async headers() {
    const securityHeaders = [
      {key:"Strict-Transport-Security",value:"max-age=31536000"},
      {key:"Cross-Origin-Opener-Policy",value:"same-origin-allow-popups"},
      {key:"Cross-Origin-Resource-Policy",value:"same-origin"},
      {
        key: "X-Content-Type-Options",
        value: "nosniff"
      },
      {
        key: "Referrer-Policy",
        value: "strict-origin-when-cross-origin"
      },
      {
        key: "X-Frame-Options",
        value: "DENY"
      },
      {
        key: "Permissions-Policy",
        value:
          "camera=(), microphone=(), geolocation=()"
      }
    ];

    return [
      {
        source: "/:path*",
        headers: securityHeaders
      },

      {source:"/admin/check-in",headers:[{key:"Permissions-Policy",value:"camera=(self), microphone=(), geolocation=()"}]},
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store"
          }
        ]
      }
    ];
  }
};

export default withSentryConfig(nextConfig,{silent:true,sourcemaps:{disable:true},telemetry:false});
