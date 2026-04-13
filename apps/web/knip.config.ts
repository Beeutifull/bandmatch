import type { KnipConfig } from "knip";

const config: KnipConfig = {
  entry: [
    "custom-server.ts",
    "next.config.ts",
    "prisma.config.ts",
    "middleware.ts",
    "app/**/{page,layout,loading,error,not-found,route,icon,apple-icon,opengraph-image,twitter-image,sitemap,robots,manifest}.{ts,tsx}",
    "app/api/**/route.ts",
    "prisma/seed.ts",
  ],
  project: [
    "**/*.{ts,tsx}!",
  ],
  ignore: [
    "next-env.d.ts",
    ".next/**",
    "emails/.react-email/**",
    "prisma/migrations/**",
  ],
  ignoreDependencies: [
    "tailwindcss",
    "@tailwindcss/postcss",
    "autoprefixer",
    "postcss",
    "eslint-config-next",
  ],
};

export default config;
