import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import sidebar from './src/generated/sidebar.json' with { type: 'json' };

export default defineConfig({
  site: 'https://cloudeko.github.io',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'Cloudeko',
      description: 'Small services and Java libraries for applications that run on one machine.',
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/Cloudeko' }],
      sidebar,
      routeMiddleware: './src/sidebar.js',
      customCss: ['./src/styles/tokens.css', './src/styles/docs.css'],
      components: {
        SiteTitle: './src/components/SiteTitle.astro',
        Sidebar: './src/components/Sidebar.astro',
        PageTitle: './src/components/PageTitle.astro',
      },
      expressiveCode: {
        defaultProps: { overridesByLang: { 'sh,bash': { frame: 'none', wrap: true } } },
        themes: ['vitesse-dark', 'vitesse-light'],
        shiki: { langAlias: { textproto: 'proto' } },
        styleOverrides: {
          borderRadius: '0.625rem',
          borderColor: 'var(--line)',
          codeBackground: 'var(--code)',
          codeFontFamily: 'var(--font-code)',
          codeFontSize: '0.84rem',
          codeLineHeight: '1.7',
          frames: {
            shadowColor: 'transparent',
            editorTabBarBackground: 'var(--surface)',
            editorTabBarBorderBottomColor: 'var(--line)',
            editorActiveTabBackground: 'var(--code)',
            editorActiveTabForeground: 'var(--text)',
            editorActiveTabIndicatorTopColor: 'transparent',
            editorActiveTabIndicatorBottomColor: 'var(--matcha)',
          },
        },
      },
    }),
  ],
});
