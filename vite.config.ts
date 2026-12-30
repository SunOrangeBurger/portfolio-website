import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { buildTree, escapeHtml, renderPage, type Site } from './src/content.ts';

const root = import.meta.dirname, content = join(root, 'content');
const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));

/** Fills in the name and description, and writes every page into <noscript> for search engines and visitors without JavaScript. */
function plainPages(): Plugin {
  return {
    name: 'plain-pages',
    transformIndexHtml(html) {
      const site = JSON.parse(readFileSync(join(content, 'site.json'), 'utf8')) as Site;
      const files = Object.fromEntries(walk(content).filter((f) => f.endsWith('.md')).map((f) => [`content/${relative(content, f).replaceAll('\\', '/')}`, readFileSync(f, 'utf8')]));
      const pages = buildTree(files).flatMap((e) => (e.kind === 'page' ? [e] : e.items)).map(renderPage).join('\n').replace(/<button[^>]*>(.*?)<\/button>/g, '$1');
      return html
        .replaceAll('%NAME%', () => escapeHtml(site.name))
        .replaceAll('%DESCRIPTION%', () => escapeHtml(site.description))
        .replace('<!--PLAIN-->', () => `<style>body{display:block;height:auto;overflow:auto}#screen,nav{display:none}</style><div class="wrap out">${pages}</div>`);
    },
  };
}

export default defineConfig({ base: './', plugins: [plainPages()] });
