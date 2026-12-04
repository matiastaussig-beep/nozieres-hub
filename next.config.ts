import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['better-sqlite3', 'pdfmake', 'exceljs'],
  experimental: { serverActions: { bodySizeLimit: '30mb' } },
  poweredByHeader: false,
  async headers() {
    const comunes = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'same-origin' },
      { key: 'Permissions-Policy', value: 'camera=(self), geolocation=()' },
    ];
    return [
      // Los archivos (PDF de presupuestos, fotos) se pueden mostrar dentro de nuestras propias pantallas, pero no en sitios ajenos
      { source: '/api/archivos/:path*', headers: [{ key: 'X-Frame-Options', value: 'SAMEORIGIN' }, { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" }, ...comunes] },
      // El resto de las pantallas no se pueden embeber en ningún lado
      { source: '/((?!api/archivos).*)', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, ...comunes] },
    ];
  },
};

export default nextConfig;
