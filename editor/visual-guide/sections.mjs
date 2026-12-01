// Each entry describes one crop and the fields it illustrates.
// Selectors after a field point the arrow at that element inside the crop.
const home = '/';
const enrichment = '/enrichment/';
const summer = '/summer/';
const micro = '/microschool/';
const about = '/about/';

export const sections = [];
function crop(id, page, selector, fields, options = {}) {
  sections.push({ id, page, selector, fields, ...options });
}
function pageSections(page, key, items) {
  for (const [id, selector, paths, targets] of items) {
    crop(key + '-' + id, page, selector, Object.fromEntries(paths.split(' ').map(path => [key + '.' + path, targets || {}])));
  }
}

pageSections(home, 'home', [
  ['opening', '#top', 'heroLede heroScene heroToys copy.opening', { heroLede: '.hero-lede', heroScene: '.hero-stage', name: '.hero-stage', line: '.hero-stage', compare: '.hero-copy a' }],
  ['programs', '#programs', 'doors copy.programs', { title: '#doors-title', note: '.doors-note', kicker: '.door-kicker', line: '.door-line', status: '.door-status', art: '.door-art' }],
  ['story', '.name-strip', 'nameStrip copy.programs.storyTitle copy.programs.storyKicker copy.programs.storyLine', { result: '.ns-result', art: '.door-art', storyTitle: '.eyebrow', storyKicker: '.door-kicker', storyLine: '.door-line' }],
  ['manifesto', '#why', 'copy.manifesto', { eyebrow: '.eyebrow', text: '.manifesto-text' }],
  ['week', '#week', 'week copy.weekAndDates', { subtitle: '.sub', weekEyebrow: '.eyebrow', weekTitle: 'h2', weekLink: 'a.link-go', closed: '.hw-time' }],
  ['dates', '.dates', 'dates copy.weekAndDates.dateEyebrow copy.weekAndDates.dateTitle', { date: '.date-chip b', year: '.date-chip small', title: '.date-copy strong', text: '.date-copy span', link: '.date-list a', dateEyebrow: '.eyebrow', dateTitle: 'h2' }],
]);
for (const key of ['enrichment', 'summer', 'microschool']) {
  crop('home-door-' + key, home, '.doors-row .door-' + key, {
    ['home.doors.' + key]: { kicker: '.door-kicker', line: '.door-line', status: '.door-status', art: '.door-art' },
    ['theme.doors.' + key]: { [key]: '.door-leaf' },
  });
}
crop('home-loader', home, '.loader', { 'home.copy.opening.skipIntro': { skipIntro: '.loader-skip' } }, { prepare: 'loader' });
crop('theme-background', home, '#top', { 'theme.background': { background: '#top' } });

pageSections(enrichment, 'enrichment', [
  ['intro', '.program-head', 'intro copy.opening', { intro: '.sub', eyebrow: '.eyebrow' }],
  ['golf', '#golf', 'golf copy.golf', { photo: '.golf-photo img', photoAlt: '.golf-photo img', title: '#golf-title', button: '.program-copy .btn', chips: '.golf-chips', sessions: '.golf-sessions', month: '.golf-sessions dt', dates: '.golf-sessions dd', place: '.golf-sessions a', placeLink: '.golf-sessions a', comingSoon: '.golf-sessions .is-soon', badgeLong: '.golf-badge', badgeShort: '.golf-badge' }],
  ['faq', '#faq', 'faq copy.faq', { q: 'summary', a: '.faq-a', title: 'h2', eyebrow: '.eyebrow' }],
  ['next', '.next-step', 'copy.nextStep', { title: 'h2', summer: '.door-summer .door-kicker', microschool: '.door-microschool .door-kicker' }],
]);
crop('enrichment-strip', enrichment, '.program-head', {
  'enrichment.copy.golf.stripButton': { stripButton: '.strip-signup a' },
  'enrichment.afternoons.golf': { name: '.day-strip a[href="#golf"] span', weekday: '.day-strip a[href="#golf"] b', icon: '.day-strip a[href="#golf"]' },
});
for (const key of ['create', 'podcast', 'cuisine']) {
  crop('enrichment-' + key, enrichment, '#enr-' + key, {
    ['enrichment.afternoons.' + key]: { name: 'h3', title: 'h3', icon: '.day-card-icon', weekday: '.cal-tab', blurb: 'p:not(.cal-tab)', hours: '.soon-tag', comingSoon: '.soon-tag', ask: '.link-go' },
  });
}
crop('weekly', micro, '.week-overview', { 'enrichment.afternoons.arts': { name: '.week-rhythm li', icon: '.week-rhythm li .week-icon', weekday: '.week-rhythm li strong', weekLabel: '.week-rhythm li span' } });
for (const [index, key] of ['golf', 'create', 'podcast', 'cuisine'].entries()) {
  crop('weekly-' + key, micro, '.week-overview', { ['enrichment.afternoons.' + key + '.weekLabel']: { weekLabel: '.week-rhythm li:nth-child(' + (index + 2) + ') :is(span,a)' } });
}
crop('golf-week', home, '#week', {
  'enrichment.afternoons.golf.startsLine': { startsLine: '.hw-list a[href$="#golf"] .hw-time' },
  'enrichment.afternoons.golf.title': { title: '.hw-list a[href$="#golf"] strong' },
  'enrichment.afternoons.golf.icon': { icon: '.hw-list a[href$="#golf"] .hw-icon' },
});
crop('golf-form', home, '#visit', { 'enrichment.afternoons.golf.chipNote': { chipNote: 'input[value="golf"] + span small' } }, { prepare: 'form' });

pageSections(summer, 'summer', [
  ['cover', '.summer-card', 'coverPhoto coverPhotoAlt intro hoursFrom hoursTo copy.opening', { coverPhoto: '.summer-frame img', coverPhotoAlt: '.summer-frame img', title: 'h1', eyebrow: '.eyebrow', photoNote: '.hand-note', button: '.summer-cta .btn', intro: '.program-copy > p:not([class])', hoursFrom: '.time-chip span:first-of-type', hoursTo: '.time-chip span:last-of-type' }],
  ['activities', '#summer-favorites', 'activities copy.activities', { title: 'h2', name: '.favorites-list li span', text: '.favorites-list li small', icon: '.favorites-list li svg' }],
]);
crop('summer-menu-fav', summer, '#menu', { 'summer.copy.shortcuts.mobileFavorites': { mobileFavorites: '.menu-links a[href="#summer-favorites"]' } }, { prepare: 'menu', mobile: true });

pageSections(micro, 'microschool', [
  ['opening', '#microschool', 'intro copy.opening', { intro: '.micro-copy > p', status: '.micro-top .stamp', eyebrow: '.micro-kicker', request: '.microschool-actions .btn-primary', sample: '.microschool-actions .btn-ghost', pathwayLink: '.micro-stem', beta: '.mt-now b', nextDate: '.mt-next b', nextStatus: '.mt-next span' }],
  ['paths', '.paths-head', 'copy.pathways', { title: 'h2', intro: '.sub', eyebrow: '.eyebrow' }],
  ['slider', '.age-helper', 'copy.pathways.ageQuestion copy.pathways.ageUnit copy.pathways.ageHint', { ageQuestion: '.age-q label', ageUnit: '.age-value span', ageHint: '.age-note' }],
  ['comparison', '.compare', 'copy.week.morning copy.week.afternoon copy.week.compare', { morning: '.cap-b', afternoon: '.cap-a', compare: '.compare-handle' }],
  ['week', '#world', 'copy.week.title', { title: 'h2' }],
  ['week-list', '.week-overview', 'copy.week.overview copy.week.invitation copy.week.legend', { overview: 'h3', invitation: '.week-overview > p', legend: '.week-legend' }],
  ['experiences', '.tiles', 'experiences', { photo: '.tile img', photoAlt: '.tile img', title: '.tile .pill', text: '.tile p' }],
  ['day-summary', '.schedule-summary', 'copy.day.summary', { summary: 'summary' }],
  ['subjects', '#domains', 'subjects copy.subjects', { title: 'h2', intro: '.sub', name: '.packet-front strong', short: '.packet-front small', icon: '.packet-front svg' }],
  ['question', '.micro-questions', 'copy.subjects.contactQuestion copy.subjects.emailLink', { contactQuestion: '.micro-questions', emailLink: 'a' }],
]);
crop('microschool-day-live', micro, '#day', {
  'microschool.copy.day': { title: 'h2', eyebrow: '.eyebrow', introLead: '.day-note', enrichmentLink: '.day-note a', introEnd: '.day-note' },
  'microschool.sampleDay': { time: '.day-times span', title: '.day-steps > li:nth-child(4) h3', text: '.day-steps > li:nth-child(4) p', photo: '.day-photos img', photoAlt: '.day-photos img' },
}, { prepare: 'day' });
crop('microschool-learners-open', micro, '#learner', {
  'microschool.copy.learner': { title: 'h2', intro: '.sub', dayLink: '.learner-card a' },
  ...Object.fromEntries(['builder', 'talker', 'explorer', 'artist', 'thinker', 'littlest'].map((key) => [
    'microschool.learners.' + key,
    { title: `.chip[data-learner="${key}"] span`, icon: `.chip[data-learner="${key}"] svg:first-child`, text: '.learner-text' },
  ])),
}, { prepare: 'learner' });

for (const kind of ['hatch', 'studio']) {
  crop('path-' + kind, micro, '.path-' + kind, {
    ['microschool.' + kind]: { photo: '.path-photo img', photoAlt: '.path-photo img', mark: '.path-mark', name: 'h3', lastAge: '.path-age', text: '.path-text', words: '.path-words', button: 'a.btn', comingSoon: '.path-stamp', soonNote: '.path-soon' },
  });
}
for (const [kind, figure, caption] of [['morning', '.compare-b', '.cap-b'], ['afternoon', '.compare-a', '.cap-a']]) {
  crop('comparison-' + kind, micro, '.compare', { ['microschool.' + kind]: { photo: figure + ' img', photoAlt: figure + ' img', text: caption + ' > p:last-child' } }, { prepare: kind });
}
crop('microschool-subject-back', micro, '.packet-back-photo', Object.fromEntries(['photo', 'photoAlt', 'area', 'details'].map(key => ['microschool.subjects.' + key, { photo: 'img', photoAlt: 'img', area: 'strong', details: 'span' }])), { prepare: 'subject' });

pageSections(about, 'about', [
  ['opening', '#who', 'lede copy.opening', { lede: '.about-lede', kicker: '.about-kicker', founder: 'a[href="#founder"]', partners: 'a[href="#partners"]' }],
  ['name', '#name', 'copy.name', { title: 'h2', eyebrow: '.eyebrow', intro: '.sub', result: '.name-result', entrepreneurDefinition: '.name-ent p', playDefinition: '.name-play p', entrepreneurFirst: '.name-ent li:nth-child(1)', entrepreneurSecond: '.name-ent li:nth-child(2)', entrepreneurThird: '.name-ent li:nth-child(3)', playFirst: '.name-play li:nth-child(1)', playSecond: '.name-play li:nth-child(2)', playThird: '.name-play li:nth-child(3)' }],
  ['stat', '.name-stat', 'statPercent copy.name.statNote copy.name.statSource copy.name.statLink copy.name.statUrl', { statPercent: '.stat-n', statNote: ':scope > div > p:first-child', statSource: '.name-source', statLink: '.name-source a', statUrl: '.name-source a' }],
  ['beliefs', '#believe', 'beliefs copy.beliefs', { title: '.belief h3', text: '.belief p', intro: '.sub', eyebrow: '.eyebrow' }],
  ['create', '#create', 'create copy.create', { name: '.packet-front strong', text: '.packet-front', title: 'h2', intro: '.sub', eyebrow: '.eyebrow' }],
  ['flow', '.flow-grid', 'copy.create.why copy.create.whyText copy.create.whyNote copy.create.how copy.create.howFirst copy.create.howSecond copy.create.howThird copy.create.howFourth', { why: '.flow-why h3', whyText: '.flow-why p', whyNote: '.flow-hand', how: '.flow-how h3', howFirst: '.flow-how li:nth-child(1)', howSecond: '.flow-how li:nth-child(2)', howThird: '.flow-how li:nth-child(3)', howFourth: '.flow-how li:nth-child(4)' }],
  ['flow-band', '.flow-band', 'copy.create.learn copy.create.explore copy.create.aspire copy.create.play', { learn: 'span:nth-of-type(2)', explore: 'span:nth-of-type(3)', aspire: 'span:nth-of-type(4)', play: 'span:nth-of-type(5)' }],
  ['create-link', '.create-note', 'copy.create.note copy.create.link', { note: '.create-note', link: 'a' }],
  ['apart', '#apart', 'nineThings copy.apart', { photo: '.card-front', photoAlt: '.card-front', icon: '.card-art svg', title: '.card h3', text: '.card p', frontNote: '.card .doodle-note', eyebrow: '.eyebrow', intro: '.sub' }],
  ['founder', '#founder', 'founder.aboutLine founder.storyLink', { aboutLine: '.sub', storyLink: 'a' }],
  ['family', '#familycoachmd', 'copy.family', { title: 'h2', bio: '.familycoach-copy .sub:nth-of-type(2)', program: '.familycoach-copy .sub:nth-of-type(3)', button: '.familycoach-copy .btn', aboutUrl: '.familycoach-copy .btn', epUrl: '.family-book-link', bookLine: '.family-book-front small', bookLink: '.family-book-label' }],
  ['partners', '#partners', 'copy.partners', { eyebrow: '.eyebrow', title: 'h2', intro: '.partners-copy p:nth-of-type(2)', offer: '.partners-copy p:nth-of-type(3)', button: 'a.btn', seal: '.seal', sealSecond: '.seal', sealText: '.seal-text' }],
  ['next', '.next-step', 'copy.nextStep', { title: 'h2' }],
]);
crop('about-belief-heading', about, '.beliefs .wrap', { 'about.copy.beliefs.title': { title: 'h2' } });
crop('about-apart-heading', about, '.apart-head', { 'about.copy.apart.title': { title: 'h2' } });
crop('about-card-back', about, '.card:has(.card-back)', { 'about.nineThings.story': { story: '.card-back p' }, 'about.nineThings.storyNote': { storyNote: '.card-back .doodle-note' } }, { prepare: 'story' });
crop('home-founder', home, '#founder', { 'about.founder': { photo: '.founder-visual', photoAlt: '.founder-visual', title: 'h2', name: 'h2', heading: 'h2', eyebrow: '.eyebrow', credentials: '.cred', quote: 'blockquote', bio: '.founder-copy blockquote + p', signature: '.signature', moreLink: '.founder-more a' } });

crop('site-header', home, '.site-head', {
  'site.ticker': { golf: '.ticker li:nth-child(1)', afterSchool: '.ticker li:nth-child(2)', microschool: '.ticker li:nth-child(3)' },
  'site.tickerLinks': { golf: '.ticker li:nth-child(1) a', afterSchool: '.ticker li:nth-child(2) a', microschool: '.ticker li:nth-child(3) a' },
  'site.copy.menu.announcements': { announcements: '.ticker' },
  'site.brand.mark': { mark: '.nav-mark' },
  'site.navigation': { home: '.nav-word', brandEmphasis: '.nav-word em', enrichment: '.nav-links a[href="/enrichment/"]', summer: '.nav-links a[href="/summer/"]', microschool: '.nav-links a[href="/microschool/"]', about: '.nav-links a[href="/about/"]' },
  'site.copy.menu.skip': { skip: '.nav-brand' },
});
crop('site-tagline', home, '#top', { 'site.tagline': { tagline: '.hero-tag' }, 'site.brand.drawings': { drawings: '.hero-fallback' } });
// Targeted previews for shared drawings where they actually appear on the site
crop('drawing-flag', enrichment, '#golf', { 'site.brand.drawings.d-flag': { 'd-flag': '.golf-badge' } });
crop('drawing-hammer', enrichment, '#enr-create', { 'site.brand.drawings.d-hammer': { 'd-hammer': '.day-card-icon' } });
crop('drawing-whisk', enrichment, '#enr-cuisine', { 'site.brand.drawings.d-whisk': { 'd-whisk': '.day-card-icon' } });
crop('drawing-arrow', home, '#programs', { 'site.brand.drawings.d-arrow': { 'd-arrow': '.doors-note svg' } });
crop('drawing-underline', home, '#top', { 'site.brand.drawings.d-underline': { 'd-underline': '.rot-underline' } });
crop('drawing-learners', micro, '#learner', {
  'site.brand.drawings.i-builder': { 'i-builder': '.chip[data-learner="builder"] svg:first-child' },
  'site.brand.drawings.i-talker': { 'i-talker': '.chip[data-learner="talker"] svg:first-child' },
  'site.brand.drawings.i-explorer': { 'i-explorer': '.chip[data-learner="explorer"] svg:first-child' },
  'site.brand.drawings.i-artist': { 'i-artist': '.chip[data-learner="artist"] svg:first-child' },
  'site.brand.drawings.i-thinker': { 'i-thinker': '.chip[data-learner="thinker"] svg:first-child' },
  'site.brand.drawings.i-sprout': { 'i-sprout': '.chip[data-learner="littlest"] svg:first-child' },
});
crop('drawing-subjects', micro, '#domains', {
  'site.brand.drawings.p-chart': { 'p-chart': '.packets li:nth-child(6) svg' },
  'site.brand.drawings.p-adults': { 'p-adults': '.packets li:nth-child(10) svg' },
});
crop('drawing-form', home, '#visit', {
  'site.brand.drawings.d-mail': { 'd-mail': 'input[value="general"] + span svg' },
  'site.brand.drawings.p-hands': { 'p-hands': 'input[value="partner"] + span svg' },
}, { prepare: 'form' });

crop('site-footer', home, '.foot', { 'site.footerLine': { footerLine: '.foot-brand p:last-child' }, 'site.socials': { instagram: '.socials li:nth-child(1)', facebook: '.socials li:nth-child(2)', substack: '.socials li:nth-child(3)' }, 'site.settings': { email: '.foot-contact a[href^="mailto:"]', copyrightYear: '.foot-bottom p' }, 'site.copy.footer': { city: '.foot-contact p:nth-child(2)', programLine: '.foot-contact p:nth-child(3)' }, 'site.navigation.homeLabel': { homeLabel: '.foot-links a:first-child' }, 'site.navigation.partners': { partners: '.foot-links a[href$="#partners"]' }, 'site.navigation.contact': { contact: '.foot-links a[href="#visit"]' }, 'site.copy.menu.socialPending': { socialPending: '.socials' } });
crop('site-opening-date', micro, '.micro-timeline', { 'site.settings.openingDate': { openingDate: '.mt-now span' } });
crop('site-door-label', home, '.doors-row .door-enrichment', { 'site.navigation.doorOpen': { doorOpen: '.door-go' } });
crop('site-family-mark', about, '.familycoach-copy', { 'site.brand.familyMark': { familyMark: '.fc-lockup img' } });
const menuFields = Object.fromEntries(['enrichment', 'summer', 'microschool', 'about'].map((key, index) => {
  const card = '.menu-programs li:nth-child(' + (index + 1) + ')';
  return ['site.menuCards.' + key, { kicker: card + ' small', description: card + ' a > span' }];
}));
crop('site-menu', home, '#menu', { ...menuFields, 'site.copy.menu': { explore: '.menu-group-main h2', more: '.menu-group:nth-of-type(2) h2' } }, { prepare: 'menu', mobile: true });
crop('site-menu-on-page', micro, '#menu', { 'site.copy.menu.onPage': { onPage: '.menu-group:nth-of-type(2) h2' } }, { prepare: 'menu', mobile: true });
crop('site-menu-toggle', home, '.site-head', { 'site.copy.menu.toggle': { toggle: '.burger' }, 'site.copy.menu.close': { close: '.burger' } }, { mobile: true });
crop('site-form', home, '#visit', {
  'site.copy.form': { emailNote: '.visit-mail', prepare: '.request-intro', copyAddress: '.copy', program: 'legend', selectProgram: 'legend', childAge: '.field-age label', selectAge: '#f-age', otherAge: '#f-age', email: 'label[for=f-email]', message: 'label[for=f-msg]', optional: 'label[for=f-msg] span', submit: '.btn-submit', emailHelp: '.form-note', copyRequest: '.copy-request', programHint: '.form-summary', parentName: 'label[for=f-name]', copied: '.copy-request', copyFallback: '.copy-request', emailOpened: '.btn-submit', ageRestriction: '.field-age', summaryPrefix: '.form-summary' },
  'site.copy.formChoices': {
    summer: 'input[value=summer] + span',
    summerNote: 'input[value=summer] + span small',
    summerEmail: 'input[value=summer] + span b',
    microschool: 'input[value=microschool] + span',
    microschoolNote: 'input[value=microschool] + span small',
    microschoolEmail: 'input[value=microschool] + span b',
    hatch: 'input[value=hatch] + span',
    hatchNote: 'input[value=hatch] + span small',
    generalHeading: '#pick-oth',
    general: 'input[value=general] + span',
    generalNote: 'input[value=general] + span small',
    partner: 'input[value=partner] + span',
    partnerNote: 'input[value=partner] + span small',
  },
}, { prepare: 'form' });
crop('site-about-form', about, '.visit-form', { 'site.copy.form.yourName': { yourName: 'label[for=f-name]' }, 'site.copy.form.topic': { topic: 'legend' }, 'site.copy.form.moreTopics': { moreTopics: '.pick-more summary' }, 'site.copy.form.morePrograms': { morePrograms: '.pick-more summary' } }, { prepare: 'form' });
crop('missing', '/404.html', 'main', { 'site.copy.missing': { title: 'h1', intro: 'p', home: '.primary', enrichment: '.ghost' } });
crop('missing-seo', '/404.html', '#guide-seo', { 'site.copy.missing.tab': { tab: '.seo-tab' } }, { prepare: 'seo' });

const SHORTCUT_TARGETS = {
  enrichment: { enrichment: '.subnav a[href="#enrichment"]', faq: '.subnav a[href="#faq"]', visit: '.subnav a[href="#visit"]' },
  summer: { summer: '.subnav a[href="#summer"]', summerFavorites: '.subnav a[href="#summer-favorites"]', visit: '.subnav a[href="#visit"]' },
  microschool: { pathways: '.subnav a[href="#pathways"]', world: '.subnav a[href="#world"]', day: '.subnav a[href="#day"]', domains: '.subnav a[href="#domains"]', visit: '.subnav a[href="#visit"]' },
  about: { name: '.subnav a[href="#name"]', believe: '.subnav a[href="#believe"]', create: '.subnav a[href="#create"]', apart: '.subnav a[href="#apart"]', founder: '.subnav a[href="#founder"]', familycoachmd: '.subnav a[href="#familycoachmd"]', partners: '.subnav a[href="#partners"]', visit: '.subnav a[href="#visit"]' },
};

for (const [page, key] of [[home, 'home'], [enrichment, 'enrichment'], [summer, 'summer'], [micro, 'microschool'], [about, 'about']]) {
  crop(key + '-seo', page, '#guide-seo', { [key + '.seo']: { title: '.seo-title', description: '.seo-description', shareTitle: '.seo-share' }, ...(key === 'home' ? { 'site.brand.favicon': { favicon: '.seo-tab img' }, 'site.brand.touchIcon': { touchIcon: '.seo-touch img' }, 'site.brand.shareImage': { shareImage: '.seo-image' }, 'site.brand.shareAlt': { shareAlt: '.seo-image' } } : {}) }, { prepare: 'seo' });
  crop(key + '-contact', page, '.visit-copy', { [key + '.contact']: { title: '#visit-title', intro: '.request-intro' } });
  const navFields = { ['site.headerCta.' + key]: { [key]: '.nav-cta' }, ['site.headerProgram.' + key]: { [key]: '.nav-cta' } };
  if (key !== 'home') navFields[key + '.copy.shortcuts'] = SHORTCUT_TARGETS[key];
  crop(key + '-nav', page, '#site-head', navFields, { prepare: key === 'home' ? undefined : 'navigation' });
}
