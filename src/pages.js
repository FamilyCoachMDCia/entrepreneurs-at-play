// The five pages of the site. Shared by the build (vite.config.js and
// build/partials.js) and the browser (transitions.js), so the curtain a page
// leaves with is the same one the next page arrives under.
//
// The header button labels and the door kickers are copy (content/site.json and
// content/home.json); the door colors are tokens (--door-<program>, main.css) so
// the editor's color choice reaches every door, the menu and the curtain.
import { headerCta, headerProgram, navigation } from '../content/site.json';
import { esc } from './escape-html.js';
import { seo as homeSeo } from '../content/home.json';
import { seo as enrichmentSeo } from '../content/enrichment.json';
import { seo as summerSeo } from '../content/summer.json';
import { seo as microschoolSeo } from '../content/microschool.json';
import { seo as aboutSeo } from '../content/about.json';
import { doors } from '../content/home.json';

export const BRAND_NAME = `${navigation.home} ${navigation.brandEmphasis}`;
export const BRAND_HTML = `${esc(navigation.home)} <em>${esc(navigation.brandEmphasis)}</em>`;

export const PAGES = {
  home: {
    path: '/',
    name: BRAND_NAME,
    markHTML: BRAND_HTML,
    tint: 'var(--paper)',
    ...homeSeo,
    cta: { label: headerCta.home, program: headerProgram.home },
  },
  enrichment: {
    path: '/enrichment/',
    num: '01',
    kicker: doors.enrichment.kicker,
    name: navigation.enrichment,
    tint: 'var(--door-enrichment)',
    ...enrichmentSeo,
    cta: { label: headerCta.enrichment, program: headerProgram.enrichment },
  },
  summer: {
    path: '/summer/',
    num: '02',
    kicker: doors.summer.kicker,
    name: navigation.summer,
    tint: 'var(--door-summer)',
    ...summerSeo,
    cta: { label: headerCta.summer, program: headerProgram.summer },
  },
  microschool: {
    path: '/microschool/',
    num: '03',
    kicker: doors.microschool.kicker,
    name: navigation.microschool,
    tint: 'var(--door-microschool)',
    ...microschoolSeo,
    cta: { label: headerCta.microschool, program: headerProgram.microschool },
  },
  about: {
    path: '/about/',
    name: navigation.about,
    markHTML: navigation.about === 'Who we are' ? 'Who we <em>are</em>' : esc(navigation.about),
    tint: 'var(--paper-2)',
    ...aboutSeo,
    cta: { label: headerCta.about, program: headerProgram.about },
  },
};

export const PROGRAM_KEYS = ['enrichment', 'summer', 'microschool'];

// "/enrichment", "/enrichment/" and "/enrichment/index.html" are one page.
export function pageForPath(pathname) {
  const clean = pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  return Object.keys(PAGES).find((key) => PAGES[key].path === clean) || null;
}

// The full-screen color a page arrives under (and the one a click leaves with).
export function curtainHTML(key, { exit = false } = {}) {
  const p = PAGES[key];
  const name = p.markHTML || esc(p.name);
  return `<div class="curtain${exit ? ' is-exit' : ''}" data-for="${key}" style="--curtain-bg: ${p.tint}" aria-hidden="true">`
    + '<div class="curtain-mark">'
    + (p.num ? `<span class="curtain-num">${p.num}</span>` : '<svg class="curtain-sprout"><use href="#i-sprout"/></svg>')
    + `<strong class="curtain-name">${name}</strong>`
    + (p.kicker ? `<span class="curtain-kicker">${esc(p.kicker)}</span>` : '')
    + '</div></div>';
}
