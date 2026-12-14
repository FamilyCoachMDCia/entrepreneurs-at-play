import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { BRAND_HTML, BRAND_NAME } from './src/pages.js';
import { SITE, dayOf, openDays, SCHEDULE, WEEKDAYS } from './src/site-config.js';
import { renderPartial, icons, SPRITE, themeAttrs, toneAttr, TONE_CARDS } from './build/partials.js';
import { content, validateContent, resolveToken, esc, safeUrl } from './build/content.js';
import { artworkUrl } from './build/artwork.js';
import { photoSize } from './build/photos.js';
import { PATHS } from './src/pathway-settings.js';

// The copy in content/*.json is checked before anything is built.
validateContent();

const root = fileURLToPath(new URL('.', import.meta.url));

const open = [...new Set(openDays().map((day) => day.weekday))];
const firstOpen = open[0];
const lastOpen = open.at(-1);
const consecutive = WEEKDAYS.indexOf(lastOpen) - WEEKDAYS.indexOf(firstOpen) + 1 === open.length;
const golfDay = dayOf('golf');
const golfSignupUrl = safeUrl(content.enrichment.golf.signupLink);
const TOKENS = {
  url: SITE.url,
  opening_long: SITE.openingLong,
  year: String(SITE.copyrightYear),
  email: esc(SITE.email),
  brand_html: BRAND_HTML,
  brand_name: esc(BRAND_NAME),
  brand_display_emphasis: content.site.navigation.brandEmphasis === 'at Play' ? 'at <em>Play</em>' : esc(content.site.navigation.brandEmphasis),
  // Weekdays come from SCHEDULE, so moving an activity updates every sentence.
  golf_day: dayOf('golf'),
  golf_days_upper: `${golfDay.toUpperCase()}S`,
  // "sign-up form", linked to golf.signupLink when content/enrichment.json has one.
  golf_signup_form: golfSignupUrl
    ? `<a class="link" href="${esc(golfSignupUrl)}" target="_blank" rel="noopener">sign-up form</a>`
    : 'sign-up form',
  cuisine_day: dayOf('cuisine'),
  sample_day: SCHEDULE.find((d) => d.sampleDay).weekday,
  open_days: consecutive && open.length >= 3
    ? `${firstOpen} through ${lastOpen}`
    : new Intl.ListFormat('en', { type: 'conjunction' }).format(open),
  // The Hatch pill on the microschool card says "soon" while The Hatch is coming soon.
  hatch_soon: content.microschool.hatch.comingSoon ? ' · soon' : '',
  hatch_name: esc(PATHS.hatch.name),
  hatch_ages: PATHS.hatch.ages,
  studio_name: esc(PATHS.studio.name),
  studio_ages: PATHS.studio.ages,
  hatch_profile: esc(`${PATHS.hatch.name}, for ages ${PATHS.hatch.ages}${PATHS.hatch.status ? ', is ' + PATHS.hatch.status : ''}`),
};

const brand = content.site.brand;
const heroArt = artworkUrl(content.home.heroScene);

function publicIllustrations() {
  return {
    name: 'illustration-previews',
    generateBundle() {
      for (const [, id, viewBox, drawing] of SPRITE.matchAll(/<symbol id="([^"]+)" viewBox="([^"]+)">(.*?)<\/symbol>/g)) {
        this.emitFile({
          type: 'asset',
          fileName: `illustrations/${id}.svg`,
          source: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" color="#3b5e1a">${drawing}</svg>`,
        });
      }
    },
  };
}

const SOCIAL_LABELS = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  substack: 'Substack',
};

function socialLinks() {
  const links = Object.entries(SOCIAL_LABELS).map(([platform, label]) => {
    const href = safeUrl(SITE.socials[platform]);
    const icon = `<svg aria-hidden="true"><use href="/svg/social-icons.svg#${platform}"/></svg>`;
    const item = href
      ? `<a class="social-link" href="${esc(href)}" target="_blank" rel="noopener">${icon}${label}</a>`
      : `<span class="social-link social-pending">${icon}<span>${label}<small>${esc(content.site.copy.menu.socialPending)}</small></span></span>`;
    return `<li>${item}</li>`;
  });
  return `<ul class="socials" aria-label="Social media and articles">${links.join('')}</ul>`;
}

// For each page: fills the shared partials (<!--@name--> or <!--@name:arg-->, see
// build/partials.js), inlines the social links, fills {{tokens}} and expands
// <img data-photo="name" ...> into src/srcset/size attributes.
//  - {{email}}, {{golf_day}}...: facts above (code).
//  - {{site.tagline}}, {{rich:enrichment.faq.3.a}}, {{photo:microschool.hatch.photo}},
//    {{nbsp:summer.hoursFrom}}: copy from content/*.json (text is escaped).
// Copy is filled first, so a text may itself hold a {{golf_day}} token.
function sitePartials() {
  return {
    name: 'site-partials',
    transformIndexHtml(html) {
      const page = html.match(/<html[^>]*\bdata-page="(\w+)"/)?.[1];
      if (page === 'missing') return html
        .replace('<!--@brand-icons-->', icons())
        .replace('{{brand_mark}}', artworkUrl(content.site.brand.mark, '/logo/arch-sun-bricks.svg'))
        .replace('{{brand_name}}', TOKENS.brand_name)
        .replace(/\{\{([\w-]+(?:[.:][\w-]+)+)\}\}/g, (match, token) => resolveToken(token));
      if (!page) throw new Error('Every page needs <html data-page="...">');
      return html
        .replaceAll('{{family_mark}}', artworkUrl(brand.familyMark, '/logo/familycoachmd-logo.svg'))
        .replace(/<svg class="loader-mark"[\s\S]*?<\/svg>/, (original) => brand.mark
          ? `<img class="loader-mark" src="${artworkUrl(brand.mark)}" alt="">`
          : original)
        .replace(/<svg data-path-art="(hatch|studio)"([^>]*)>[\s\S]*?<\/svg>/g, (original, key, attrs) => {
          const image = artworkUrl(content.microschool[key].mark);
          return image ? `<svg${attrs}><image href="${image}" width="200" height="240"/></svg>` : original;
        })
        .replace('id="hero-stage"', heroArt ? 'id="hero-stage" data-custom-art' : 'id="hero-stage"')
        .replaceAll('<!--hero-art-->', heroArt ? `<img class="hero-art" src="${heroArt}" alt="" fetchpriority="high">` : '')
        .replace(/<html([^>]*)>/, (m, attrs) => `<html${attrs}${themeAttrs()}>`)
        .replace(/<!--@([\w-]+)(?::([\w-]+))?-->/g, (m, name, arg) => renderPartial(name, page, arg))
        .replace(/<(\w+) class="(enrichment-feature|summer-card|microschool-card)"/g, (m, tag, cls) => `<${tag} class="${cls}"${toneAttr(TONE_CARDS[cls])}`)
        .replaceAll('<!--social-links-->', socialLinks())
        .replace(/\{\{([\w-]+(?:[.:][\w-]+)+)\}\}/g, (m, token) => resolveToken(token))
        .replace(/\{\{(\w+)\}\}/g, (m, key) => Object.hasOwn(TOKENS, key) ? TOKENS[key] : m)
        .replace(/<img data-photo="([\w-]+)"/g, (m, name) => {
          const [w, h] = photoSize(name);
          const [small] = photoSize(name, 'sm');
          const srcset = small < w ? ` srcset="/img/${name}-sm.webp ${small}w, /img/${name}-lg.webp ${w}w"` : '';
          return `<img src="/img/${name}-lg.webp"${srcset} width="${w}" height="${h}" decoding="async"`;
        });
    },
  };
}

// The five pages are the only entries. editor/ (the Keystatic editor, its own
// project with its own package.json) is never scanned, watched or built here.
const PAGES_HTML = ['index.html', 'enrichment/index.html', 'summer/index.html', 'microschool/index.html', 'about/index.html'];

export default defineConfig({
  appType: 'mpa',
  plugins: [sitePartials(), publicIllustrations()],
  server: { watch: { ignored: ['**/editor/**'] } },
  optimizeDeps: { entries: PAGES_HTML },
  // three.js is one lazy chunk (~130 KB gzip), requested only by the home page.
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      input: {
        main: `${root}index.html`,
        enrichment: `${root}enrichment/index.html`,
        summer: `${root}summer/index.html`,
        microschool: `${root}microschool/index.html`,
        about: `${root}about/index.html`,
        missing: `${root}404.html`,
      },
    },
  },
});
