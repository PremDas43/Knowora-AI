/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Logos are stored as base64 data URLs, so there is nothing for the image optimizer to do.
  images: { unoptimized: true },
  // These packages ship native code or CommonJS internals and must not be bundled.
  serverExternalPackages: [
    "mongoose",
    "sharp",
    "nodemailer",
    "mammoth",
    "pdfjs-dist",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
