import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // O "N" flutuante do modo dev cobria o canto do menu lateral; some sem afetar a produção, que não o tem.
  devIndicators: false,
  // O navegador fala só com o domínio do web; o Next repassa para a API. Assim os cookies
  // de sessão não dependem de CORS nem de SameSite entre domínios (AUTH-07).
  async rewrites() {
    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
      return [];
    }
    return [{ source: '/api/:path*', destination: `${apiUrl}/:path*` }];
  },
};

export default withNextIntl(nextConfig);
