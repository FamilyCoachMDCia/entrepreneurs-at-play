// The content editor for the Entrepreneurs at Play site.
//
// One "singleton" per file in the repo-root content/ folder:
//   content/site.json, home.json, enrichment.json, summer.json, microschool.json,
//   about.json, theme.json   (read by the site build, see ../build/content.js)
// Uploaded photos go to content/photos/ (exported to WebP at build time).
//
// Paths are relative to the REPOSITORY ROOT, not to editor/. Cloud and GitHub modes
// work that way already; in local mode scripts/run.mjs starts Astro from the repo root.
//
// Every field here matches a key in content/*.json. Layout, sections, animations
// and the forms stay in code. If a field is added here, the build (build/content.js
// and build/partials.js) has to read it too.
import { config, fields, singleton } from '@keystatic/core';
import { createElement } from 'react';
import { PHOTO_LIBRARY } from './photo-library';
import { DRAWINGS } from './illustrations';

// Set by astro.config.mjs from the environment (see editor/README.md). They are
// not secrets: the cloud project name is public by design.
declare const __KS_STORAGE__: string; // '' (local) | 'cloud' | 'github'
declare const __KS_CLOUD_PROJECT__: string; // 'team/project'
declare const __KS_GITHUB_REPO__: string; // 'owner/name'

const storage =
  __KS_STORAGE__ === 'cloud'
    ? ({ kind: 'cloud' } as const)
    : __KS_STORAGE__ === 'github'
      ? ({ kind: 'github', repo: (__KS_GITHUB_REPO__ || 'FamilyCoachMDCia/entrepreneurs-at-play') as `${string}/${string}` } as const)
      : ({ kind: 'local' } as const);

if (__KS_STORAGE__ === 'cloud' && !__KS_CLOUD_PROJECT__) {
  throw new Error('KEYSTATIC_STORAGE=cloud needs KEYSTATIC_CLOUD_PROJECT (the "team/project" of the Keystatic Cloud project).');
}

/* ---------- Field helpers ---------- */

type TextOpts = { max: number; hint?: string; multiline?: boolean; optional?: boolean };

// Short text with a character limit, so a long sentence cannot break the layout.
const text = (label: string, { max, hint, multiline, optional }: TextOpts) =>
  fields.text({
    label,
    description: `${hint ? `${hint} ` : ''}(max ${max} characters)${optional ? ' Can be left empty.' : ''}`,
    multiline,
    validation: { length: { max }, isRequired: !optional },
  });

const link = (label: string, hint?: string) => fields.url({ label, description: hint ?? 'Starts with https://. Leave empty if there is none yet.' });

const yesNo = (label: string, description: string) => fields.checkbox({ label, description, defaultValue: false });

const WEBSITE = 'https://entrepreneurs-at-play.vercel.app';

// A field with no stored value: it guides editing without changing content JSON.
const pageGuide = (path: string, description: string, label = 'Open the live page') => ({
  ...fields.empty(),
  Input: () => createElement(
    'aside',
    { style: { padding: '14px 16px', border: '1px solid currentColor', borderRadius: 8 } },
    createElement('strong', null, 'Where your edits appear'),
    createElement('p', { style: { margin: '6px 0 8px' } }, description),
    createElement('a', { href: WEBSITE + path, target: '_blank', rel: 'noopener', style: { textDecoration: 'underline' } }, label),
  ),
});

function libraryPhoto() {
  const select = fields.select({
    label: 'Photo from the library',
    description: 'The picture below follows your selection. Select a different name to preview it before saving.',
    options: PHOTO_LIBRARY,
    defaultValue: PHOTO_LIBRARY[0].value,
  });
  return {
    ...select,
    Input: (props: Parameters<typeof select.Input>[0]) => {
      const name = PHOTO_LIBRARY.find(({ value }) => value === props.value);
      return createElement(
        'div',
        null,
        createElement(select.Input, props),
        name && createElement(
          'figure',
          { style: { margin: '12px 0 0' } },
          createElement('img', {
            src: `${WEBSITE}/img/${name.value}-sm.webp`,
            alt: name.label,
            loading: 'lazy',
            style: { display: 'block', maxWidth: '100%', maxHeight: 150, width: 'auto', borderRadius: 8 },
          }),
          createElement('figcaption', { style: { marginTop: 6, fontSize: '0.875rem' } }, `Selected photo: ${name.label}`),
        ),
      );
    },
  };
}

// Photo: pick one from the library, or upload a new one (saved in content/photos/).
// The photo field is always followed by a required "Photo description" next to it.
function photo(label: string, shape: string, optional = false) {
  const library = libraryPhoto();
  const upload = fields.image({
    label: 'New photo',
    description: `The picture shown here is the selected upload. To replace it, choose a JPG or PNG at least 1200 pixels wide. Best shape: ${shape}.`,
    directory: 'content/photos',
    validation: { isRequired: true },
  });
  const how = (extra: Array<{ label: string; value: 'none' }>) => [
    ...extra,
    { label: 'A photo from the library', value: 'library' as const },
    { label: 'Upload a new photo', value: 'upload' as const },
  ];
  const description = 'The current selection is shown below. Choose a library photo or upload a replacement. Use real photos with the families’ permission.';
  return optional
    ? fields.conditional(
        fields.select({ label, description, options: how([{ label: 'No photo (show a drawing)', value: 'none' }]), defaultValue: 'none' }),
        { none: fields.empty(), library, upload },
      )
    : fields.conditional(
        fields.select({ label, description, options: how([]), defaultValue: 'library' }),
        { library, upload } as never,
      );
}

const photoAlt = (what: string, optional = false) =>
  text('Photo description (for screen readers)', {
    max: 140,
    hint: `Describe ${what} in one sentence, as if telling someone who cannot see it. Update this whenever you change the picture.`,
    optional,
  });

const ILLUSTRATIONS = Object.entries(DRAWINGS).map(([value, label]) => ({ value, label }));

const illustration = () => fields.select({
  label: 'Illustration',
  options: ILLUSTRATIONS,
  defaultValue: 'd-sparkle',
});

function artwork(label: string, hint: string, original?: string) {
  const field = fields.image({
    label,
    description: hint + ' Choose a PNG, JPEG or WebP. Clear it to restore the original.',
    directory: 'content/artwork',
  });
  return {
    ...field,
    validate(value: Parameters<typeof field.validate>[0]) {
      if (value && !/^(png|jpe?g|webp)$/i.test(value.extension)) {
        throw new Error('Please choose a PNG, JPEG or WebP file.');
      }
      return field.validate(value);
    },
    Input(props: Parameters<typeof field.Input>[0]) {
      return createElement('div', null,
        createElement(field.Input, props),
        original && !props.value && createElement('img', {
          src: WEBSITE + original, alt: 'Current ' + label.toLowerCase(), loading: 'lazy',
          style: { display: 'block', maxWidth: '100%', maxHeight: 130, margin: '8px 0' },
        }),
      );
    },
  };
}


// The first line identifies the spot on the public page. Asterisks keep the
// typographic emphasis used in section headings.
const pageCopy = (label: string, labels: Record<string, string>) =>
  fields.object(Object.fromEntries(Object.entries(labels).map(([key, name]) => {
    const multiline = /intro|text|offer|description|note|bio|lead|end|program|invitation|profile/i.test(key);
    return [key, key.endsWith('Url')
      ? fields.url({ label: name, validation: { isRequired: true } })
      : text(name, { max: multiline ? 420 : 140, multiline })];
  })), { label, description: 'For headings with emphasis, keep the emphasized words between asterisks.' });


const REQUEST_PROGRAMS = [
  {
    "label": "Golf",
    "value": "golf"
  },
  {
    "label": "CREATE",
    "value": "create"
  },
  {
    "label": "Podcast",
    "value": "podcast"
  },
  {
    "label": "Culture & Cuisine",
    "value": "cuisine"
  },
  {
    "label": "Summer camp",
    "value": "summer"
  },
  {
    "label": "Microschool waitlist",
    "value": "microschool"
  },
  {
    "label": "The Hatch",
    "value": "hatch"
  },
  {
    "label": "General question",
    "value": "general"
  },
  {
    "label": "Partnership",
    "value": "partner"
  }
];

const pageSeo = (home = false) => fields.object({
  title: text('Browser tab and search title', { max: 110 }),
  description: text('Search and share description', { max: 200, multiline: true }),
  ...(home ? { shareTitle: text('Title on shared links', { max: 120, optional: true, hint: 'Leave empty to use the site name and tagline.' }) } : {}),
}, { label: 'Search and link previews' });

const contactCopy = () => fields.object({
  title: text('Heading above the form', { max: 95, hint: 'Use *word* for emphasis.' }),
  intro: text('Paragraph above the form', { max: 300, multiline: true }),
}, { label: 'Contact section on this page' });

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const weekday = (day: string) => fields.select({
  label: 'Weekday', description: 'This activity follows the selected day throughout the site.',
  options: WEEKDAYS.map((label) => ({ value: label, label })), defaultValue: day,
});

const itemLabel = (key: string) => (props: any) => props.fields[key].value || 'Untitled';

/* ---------- Pages people can link to ---------- */

const LINKS = [
  { label: 'Microschool', value: '/microschool/' },
  { label: 'Microschool · waitlist form', value: '/microschool/#visit' },
  { label: 'Enrichment', value: '/enrichment/' },
  { label: 'Enrichment · Golf', value: '/enrichment/#golf' },
  { label: 'Summer camp', value: '/summer/' },
  { label: 'Who we are', value: '/about/' },
  { label: 'Contact form (home page)', value: '/#visit' },
];

/* ---------- Colors ---------- */

const SWATCHES = [
  { label: 'Sand (warm beige)', value: 'Sand' },
  { label: 'Sun (soft yellow)', value: 'Sun' },
  { label: 'Tan (light brown)', value: 'Tan' },
  { label: 'Clay blush (pale rose)', value: 'Clay blush' },
  { label: 'Sage (soft green)', value: 'Sage' },
  { label: 'Mist (pale blue)', value: 'Mist' },
];
const doorColor = (label: string, defaultValue: string) =>
  fields.select({ label, description: 'Colors are fixed so the text always stays easy to read.', options: SWATCHES, defaultValue });

/* ---------- The singletons ---------- */

const siteSingleton = singleton({
  label: 'Whole site',
  path: 'content/site',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/', 'These edits appear across the site. Open Logos and link preview image to change the brand, browser icons, preview image or shared drawings. The tagline, announcements, and social links also live here.', 'Open the live home page'),
    copy: fields.object({
      missing: pageCopy("Page not found", {
        tab: "Browser tab title",
        title: "Main headline",
        intro: "Text that explains the missing page",
        home: "Link back to Home",
        enrichment: "Link to Enrichment",
      }),
      footer: pageCopy("Footer", {
        city: "Location above the social links",
        programLine: "Program attribution under the site name",
        credit: "Label before the developer credit",
        creditName: "Credit link text",
        creditUrl: "Credit web address",
      }),
      menu: pageCopy("Navigation and menu", {
        explore: "Heading above the four cards on the mobile menu",
        onPage: "Heading above page shortcuts in the mobile menu",
        more: "Heading above the extra links in the mobile menu",
        skip: "Screen-reader shortcut at the start of each page",
        socialPending: "Label for social links without a web address",
        toggle: "Label for the button that opens the menu",
        close: "Label for the button that closes the menu",
        announcements: "Label for the announcement bar",
      }),
      form: pageCopy("Contact form labels and instructions", {
        emailNote: "Instruction above the email address",
        prepare: "Instruction at the end of the opening paragraph",
        emailHelp: "Instruction under the send button",
        copyRequest: "Button to copy the request",
        submit: "Button that opens the visitor’s email app",
        programHint: "Instruction before the visitor selects a program",
        childAge: "Age field label",
        copyAddress: "Button to copy the email address",
        email: "Email field label",
        message: "Message field label",
        optional: "Indicator next to the message field",
        selectAge: "Placeholder in the age dropdown",
        otherAge: "Other age choice",
        topic: "Legend on Who we are",
        program: "Legend on program pages",
        moreTopics: "Expand choices on Who we are",
        morePrograms: "Expand choices on program pages",
        yourName: "Name field on Who we are",
        parentName: "Name field on program pages",
        selectProgram: "Default choice in the program picker",
        summaryPrefix: "Label before the selected program",
        copied: "Message after copying the request",
        copyFallback: "Message when clipboard access fails",
        emailOpened: "Message after opening the visitor’s email app",
        ageRestriction: "Age restriction message. Keep {min} and {max}.",
      }),
      formChoices: pageCopy("Program choices in the contact form", {
        summer: "Summer",
        summerNote: "Summer note",
        summerEmail: "Summer email",
        microschool: "Microschool",
        microschoolNote: "Microschool note",
        microschoolEmail: "Microschool email",
        hatch: "Hatch",
        hatchNote: "Hatch note",
        generalHeading: "General heading",
        general: "General",
        generalNote: "General note",
        partner: "Partner",
        partnerNote: "Partner note",
      }),
    }, { label: 'Shared labels and messages' }),
    tagline: text('Tagline', { max: 70, hint: 'The sentence under the name on the home page, on Who we are and in the footer and share previews.' }),
    ticker: fields.object(
      {
        golf: text('Announcement 1 (links to Golf)', { max: 60, hint: 'Moving bar at the top of every page.' }),
        afterSchool: text('Announcement 2 (links to Enrichment)', { max: 60, hint: 'Second message in the moving bar at the top of every page.' }),
        microschool: text('Announcement 3 (links to the waitlist)', { max: 60, hint: 'Third message in the moving bar at the top of every page.' }),
      },
      { label: 'Announcement bar' },
    ),
    headerCta: fields.object(
      {
        home: text('Button on the home page', { max: 24 }),
        enrichment: text('Button on Enrichment', { max: 24 }),
        summer: text('Button on Summer', { max: 24 }),
        microschool: text('Button on Microschool', { max: 24 }),
        about: text('Button on Who we are', { max: 24 }),
      },
      { label: 'Header button', description: 'The green button at the top right (and the floating button on phones).' },
    ),
    settings: fields.object({
      email: fields.text({ label: 'Public contact email', description: 'Shown in the footer and contact areas. Prepared requests also go to this address.', validation: { isRequired: true, pattern: { regex: /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i, message: 'Enter an email address.' } } }),
      openingDate: text('Opening date', { max: 45, hint: 'Shown on the Microschool timeline.' }),
      copyrightYear: fields.integer({ label: 'Copyright year in the footer', defaultValue: 2026, validation: { isRequired: true, min: 2020, max: 2100 } }),
    }, { label: 'Contact details and dates' }),
    navigation: pageCopy('Site name and navigation labels', {
      home: 'First line of the site name', brandEmphasis: 'Second line of the site name',
      homeLabel: 'Home link', about: 'Who we are link', partners: 'Partners link', contact: 'Contact link',
      enrichment: 'Enrichment name', summer: 'Summer name', microschool: 'Microschool name', doorOpen: 'Open label on program doors',
    }),
    tickerLinks: fields.object({
      golf: fields.text({ label: 'Destination of announcement 1', description: 'Use a site path such as /enrichment/#golf or a full https:// address.' }),
      afterSchool: fields.text({ label: 'Destination of announcement 2', description: 'Use a site path or a full https:// address.' }),
      microschool: fields.text({ label: 'Destination of announcement 3', description: 'Use a site path or a full https:// address.' }),
    }, { label: 'Announcement destinations' }),
    headerProgram: fields.object(Object.fromEntries(
      ['home', 'enrichment', 'summer', 'microschool', 'about'].map((key) => [
        key, fields.select({ label: key[0].toUpperCase() + key.slice(1), options: REQUEST_PROGRAMS, defaultValue: key === 'about' ? 'general' : key === 'home' || key === 'enrichment' ? 'golf' : key }),
      ]),
    ), { label: 'Program selected by each page’s header button' }),
    menuCards: fields.object({
      enrichment: pageCopy('Enrichment menu card', { kicker: 'Small label', description: 'Description' }),
      summer: pageCopy('Summer menu card', { kicker: 'Small label', description: 'Description' }),
      microschool: pageCopy('Microschool menu card', { kicker: 'Small label', description: 'Description' }),
      about: pageCopy('Who we are menu card', { kicker: 'Small label', description: 'Description' }),
    }, { label: 'Cards in the mobile menu' }),
    brand: fields.object({
      drawings: fields.object(Object.fromEntries(Object.entries(DRAWINGS).map(([id, label]) => [
        id, artwork(label, 'This illustration is shared wherever this symbol is used on the site.', '/illustrations/' + id + '.svg'),
      ])), { label: 'Shared illustrations', description: 'Replace a built-in drawing everywhere it appears. The original appears below each field.' }),
      mark: artwork('Entrepreneurs at Play logo', 'Header, footer, loading screen and missing-page screen. Use a square transparent image.', '/logo/arch-sun-bricks.svg'),
      familyMark: artwork('FamilyCoachMD logo', 'The logo beside the FamilyCoachMD section on Who we are. Use a wide transparent image.', '/logo/familycoachmd-logo.svg'),
      favicon: artwork('Browser tab icon', 'Shown in browser tabs and bookmarks. Use a square image.', '/favicon.svg'),
      touchIcon: artwork('Home screen icon', 'Shown when a visitor saves the website to a phone’s home screen. Use a square image.', '/apple-touch-icon.png'),
      shareImage: artwork('Link preview image', 'Shown when someone shares a link. A 1200 × 630 image works best.', '/og-image.png'),
      shareAlt: text('Link preview image description', { max: 150 }),
    }, { label: 'Logos and link preview image' }),
    footerLine: text('Footer line', { max: 70, hint: 'Under the logo at the bottom of every page.' }),
    socials: fields.object(
      {
        instagram: link('Instagram link', 'Leave empty until the account exists: the site shows "Coming soon".'),
        facebook: link('Facebook link', 'Leave empty until the page exists: the site shows "Coming soon".'),
        substack: link('Substack link'),
      },
      { label: 'Social links', description: 'These appear in the footer and contact section, and near the founder bio on the home page.' },
    ),
  },
});

const homeSingleton = singleton({
  label: 'Home page',
  path: 'content/home',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/', 'Edit the opening, the main visual and the illustrations on the doors. The founder photo is under Who we are → Founder. The tagline and logos are under Whole site.'),
    seo: pageSeo(true),
    contact: contactCopy(),
    copy: fields.object({
      opening: pageCopy("Top of the home page", {
        skipIntro: "Skip button on the animated introduction",
        compare: "Link to the three programs",
      }),
      programs: pageCopy("Three programs and Who we are door", {
        title: "Headline above the three doors",
        note: "Handwritten note above the doors",
        storyTitle: "Small heading on the Who we are door",
        storyKicker: "Small text on the inside of the Who we are door",
        storyLine: "Description inside the Who we are door",
      }),
      manifesto: pageCopy("Why Entrepreneurs at Play", {
        eyebrow: "Small line above the manifesto",
        text: "Main manifesto sentence",
      }),
      weekAndDates: pageCopy("Weekly schedule and dates", {
        weekTitle: "Headline above the weekdays",
        weekLink: "Link under the weekdays",
        dateEyebrow: "Small line above the dates heading",
        dateTitle: "Headline above the date cards",
        closed: "Badge for a Microschool-only day",
        weekEyebrow: "Small line above the weekly schedule",
      }),
    }, { label: 'Headings and supporting text' }),
    heroScene: artwork('Main visual alongside the opening text', 'Use a transparent landscape or square image to replace the animated toy scene on desktop and phone.'),
    heroLede: text('Opening paragraph', { max: 260, multiline: true, hint: 'Under the tagline at the top of the home page.' }),
    doors: fields.object(
      Object.fromEntries(
        (['enrichment', 'summer', 'microschool'] as const).map((k) => [
          k,
          fields.object(
            {
              art: artwork('Door artwork', 'Shown on this program’s door on Home and anywhere the door repeats. A wide transparent image works best.'),
              kicker: text('Small handwritten word', { max: 16, hint: 'Shown above the door title.' }),
              line: text('Short line under the title', { max: 90, hint: 'The program summary on the front of this door.' }),
              status: text('Badge', { max: 22, hint: 'The little label on the door, such as "Summer 2027".' }),
            },
            { label: { enrichment: 'Enrichment door', summer: 'Summer door', microschool: 'Microschool door' }[k] },
          ),
        ]),
      ) as any,
      { label: 'The three doors', description: 'Use the artwork field to replace the original drawing for each program.' },
    ),
    nameStrip: fields.object(
      { art: artwork('Our story door artwork', 'Shown on the illustrated Who we are door on Home.'), result: text("What's in a name: the result", { max: 110, hint: 'Completes "Entrepreneurs + at Play =" on the home page.' }) },
      { label: "What's in a name" },
    ),
    week: fields.object({ subtitle: text('Text under "Something new every afternoon"', { max: 150, multiline: true, hint: 'This paragraph sits immediately above the weekday cards. Edit the cards themselves in Enrichment → The week.' }) }, { label: 'A week at EP' }),
    dates: fields.array(
      fields.object({
        date: text('Date', { max: 12, hint: 'For example "Jan 4" or "Summer".' }),
        year: text('Year', { max: 6, hint: 'Small text in the date badge.' }),
        title: text('Title', { max: 36, hint: 'Bold heading of the date card.' }),
        text: text('Text', { max: 100, hint: 'The sentence below this card’s heading.' }),
        link: fields.select({ label: 'Where it leads', description: 'The whole date card opens this page or form when clicked.', options: LINKS, defaultValue: '/microschool/' }),
      }),
      { label: 'Dates to remember', itemLabel: itemLabel('title'), validation: { length: { min: 1, max: 6 } }, description: 'The cards below the weekly section on the home page. Keep up to 6, in the order you want them to appear.' },
    ),
  },
});

const afternoon = (name: string, day: string, extra: Record<string, any>) =>
  fields.object({
    weekday: weekday(day),
    name: text('Name', { max: 30, hint: 'Short program name used in the weekday navigation and form, when this day is open.' }),
    weekLabel: text('Name in the week overview', { max: 36, hint: 'Short name on the Microschool weekly schedule, where this weekday is shown.' }),
    ...extra,
  }, { label: name });

const afternoonCard = {
  title: text('Card title', { max: 40, optional: true, hint: 'Leave empty to use the name.' }),
  blurb: text('Description', { max: 210, multiline: true, hint: 'The paragraph under the title on this weekday card on the Enrichment page.' }),
  hours: text('Hours', { max: 14, hint: 'For example "4–6 PM". Shown when the box below is not ticked.' }),
  comingSoon: yesNo('Coming soon', 'Tick while the day is not confirmed: the card shows a "Coming soon" tag instead of the hours.'),
  ask: text('Button text', { max: 20, hint: 'The link at the bottom of this weekday card opens the form. For example, “Get updates”.' }),
};

const enrichmentSingleton = singleton({
  label: 'Enrichment',
  path: 'content/enrichment',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/enrichment/', 'Open Golf block → Golf card photo to see or replace the large photo. The week holds the days and details of each activity.'),
    seo: pageSeo(),
    contact: contactCopy(),
    copy: fields.object({
      nextStep: pageCopy("Next steps at the bottom", {
        title: "Heading above the next-step doors",
        summer: "Small label above the summer door",
        microschool: "Small label above the microschool door",
      }),
      shortcuts: pageCopy("Section shortcuts in the navigation", {
        enrichment: "Shortcut to Afternoons",
        faq: "Shortcut to FAQ",
        visit: "Shortcut to Request a spot",
      }),
      opening: pageCopy("Top of the Enrichment page", {
        eyebrow: "Small line above the main title",
      }),
      golf: pageCopy("Golf card graphics and links", {
        badgeLong: "Long text on the circular Golf badge",
        badgeShort: "Short text on the circular Golf badge",
        stripButton: "Sign-up label in the weekday strip",
      }),
      faq: pageCopy("Questions parents ask", {
        eyebrow: "Small line above the questions",
        title: "Headline",
      }),
    }, { label: 'Headings and supporting text' }),
    intro: text('Opening paragraph', { max: 170, multiline: true, hint: 'The paragraph under the Enrichment heading. {{golf_day}} automatically shows the golf weekday.' }),
    golf: fields.object(
      {
        title: text('Title', { max: 30, hint: 'The bold heading inside the golf card.' }),
        chips: fields.array(text('Chip', { max: 24, hint: 'A short fact in a small pill at the top of the golf card.' }), {
          label: 'Chips (small facts)',
          itemLabel: (p: any) => p.value || 'Chip',
          validation: { length: { min: 1, max: 6 } },
          description: 'For example "Ages 8–12". {{golf_day}} becomes the weekday.',
        }),
        sessions: fields.array(
          fields.object({
            month: text('Heading', { max: 28, hint: 'For example "January · Golf".' }),
            dates: text('Dates and times', { max: 48, optional: true, hint: 'The schedule shown below this session heading.' }),
            place: text('Place', { max: 40, optional: true, hint: 'Venue name shown in this session.' }),
            placeLink: link('Place link', 'Optional website or map for the venue. Paste the full link starting with https://.'),
            comingSoon: yesNo('Coming soon', 'Tick to show "Coming soon" instead of dates and place.'),
          }),
          { label: 'Sessions', itemLabel: itemLabel('month'), validation: { length: { min: 1, max: 6 } }, description: 'The month-by-month rows inside the golf card. Drag to change their order.' },
        ),
        button: text('Button text', { max: 30, hint: 'The green registration button at the bottom of the golf card.' }),
        photo: photo('Golf card photo', 'landscape, about 3:2'),
        photoAlt: photoAlt('the golf picture'),
      },
      { label: 'Golf block', description: 'The big card at the top of the Enrichment page.' },
    ),
    afternoons: fields.object(
      {
        arts: afternoon('Fine arts', 'Monday', {}),
        golf: fields.object(
          {
            weekday: weekday('Tuesday'),
            name: text('Name', { max: 40, hint: 'Used in the contact form.' }),
            title: text('Title', { max: 20, hint: 'Short golf title used in weekly views. Edit the larger Enrichment heading under Golf block.' }),
            weekLabel: text('Name in the week overview', { max: 20, hint: 'Short label in the weekly schedule.' }),
            chipNote: text('Small note on the form choice', { max: 30, hint: 'Small print beneath Golf in the contact form’s program choices.' }),
            startsLine: text('"Starts" line', { max: 26, hint: 'Shown in the home page week.' }),
          },
          { label: 'Golf' },
        ),
        create: afternoon('CREATE', 'Wednesday', afternoonCard),
        podcast: afternoon('Podcast', 'Thursday', afternoonCard),
        cuisine: afternoon('Culture & Cuisine', 'Friday', afternoonCard),
      },
      { label: 'The week', description: 'Set the weekday, names and public details of each activity here.' },
    ),
    faq: fields.array(
      fields.object({
        q: text('Question', { max: 80, hint: 'The line a parent clicks to open the answer.' }),
        a: text('Answer', {
          max: 360,
          multiline: true,
          hint: 'To add a link write [words to click](https://address). Bold: **word**.',
        }),
      }),
      { label: 'Questions parents ask', itemLabel: itemLabel('q'), validation: { length: { min: 1, max: 12 } }, description: 'The expandable FAQ near the bottom of Enrichment, above the sign-up form.' },
    ),
  },
});

const summerSingleton = singleton({
  label: 'Summer',
  path: 'content/summer',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/summer/', 'Open Main summer camp photo to view or replace the large photo. You can also edit the camp hours, activities, headings and contact section.'),
    seo: pageSeo(),
    contact: contactCopy(),
    copy: fields.object({
      shortcuts: pageCopy("Section shortcuts in the navigation", {
        summer: "Shortcut to Summer camp",
        summerFavorites: "Shortcut to Favorites",
        visit: "Shortcut to Get updates",
        mobileFavorites: "Favorites shortcut in the mobile menu",
      }),
      opening: pageCopy("Main summer camp card", {
        eyebrow: "Small line above the title",
        title: "Main title",
        button: "Button that opens the summer form",
        photoNote: "Handwritten note above the photo",
      }),
      activities: pageCopy("Summer activities", {
        title: "Headline above the list of activities",
      }),
    }, { label: 'Headings and supporting text' }),
    coverPhoto: photo('Main summer camp photo', 'landscape, about 3:2'),
    coverPhotoAlt: photoAlt('the main summer camp picture'),
    hoursFrom: text('Camp starts', { max: 10, hint: 'The first time shown near the top of the Summer page. For example, “9 a.m.”.' }),
    hoursTo: text('Camp ends', { max: 10, hint: 'The second time shown near the top of the Summer page. For example, “3 p.m.”.' }),
    intro: text('Text under the hours', { max: 180, multiline: true, hint: 'The main paragraph next to the picture at the top of the Summer page.' }),
    activities: fields.array(
      fields.object({
        icon: illustration(),
        name: text('Name', { max: 24, hint: 'Bold name of an activity in the Summer activities list.' }),
        text: text('Short description', { max: 90, hint: 'The line under this activity’s name.' }),
      }),
      { label: 'The four activities', itemLabel: itemLabel('name'), validation: { length: { min: 4, max: 4 } }, description: 'Exactly four. Each activity keeps its own illustration when you reorder the list.' },
    ),
  },
});

const pathway = (label: string, extra: Record<string, any>) =>
  fields.object(
    {
      name: text('Pathway name', { max: 28 }),
      mark: artwork('Pathway symbol', 'Shown on the pathway card and the small link near the top. Use a square or portrait image.'),
      text: text('Description', { max: 190, multiline: true, hint: 'The paragraph on this pathway card in “Two pathways”.' }),
      words: fields.array(text('Word', { max: 14, hint: 'One of the three short words displayed on this pathway card.' }), {
        label: 'Three words',
        itemLabel: (p: any) => p.value || 'Word',
        validation: { length: { min: 3, max: 3 } },
        description: 'Exactly three, for example Play, Wonder, Grow.',
      }),
      ...extra,
      button: text('Button text', { max: 30, hint: 'The sign-up or updates link at the bottom of this pathway card.' }),
      photo: photo('Pathway card photo', 'landscape, about 3:2'),
      photoAlt: photoAlt('the pathway picture'),
    },
    { label },
  );

const photoText = (label: string, max: number, shape: string) =>
  fields.object({
    text: text('Caption', { max, multiline: true, hint: 'The sentence beside this photo in “Minds in the morning. The world in the afternoon.”' }),
    photo: photo(`${label} photo`, shape),
    photoAlt: photoAlt('the picture for this side of the comparison'),
  }, { label });

const microschoolSingleton = singleton({
  label: 'Microschool',
  path: 'content/microschool',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/microschool/', 'Photos are inside The Hatch, The Studio, Mornings, Afternoons, A sample day, Photos of real-world experiences and the individual subject cards.'),
    seo: pageSeo(),
    contact: contactCopy(),
    copy: fields.object({
      shortcuts: pageCopy("Section shortcuts in the navigation", {
        pathways: "Shortcut to Pathways",
        world: "Shortcut to A week",
        day: "Shortcut to A day",
        domains: "Shortcut to Subjects",
        visit: "Shortcut to Waitlist",
      }),
      opening: pageCopy("Top of the Microschool page", {
        status: "Beta status badge",
        eyebrow: "Small line above the title",
        request: "Button that opens the waitlist form",
        sample: "Button that opens the sample day",
        pathwayLink: "Link below the main card",
        beta: "Timeline: current stage",
        nextDate: "Timeline: next stage date",
        nextStatus: "Timeline: next stage status",
      }),
      pathways: pageCopy("The pathways and age slider", {
        eyebrow: "Small line above the pathways title",
        title: "Headline",
        intro: "Explanation beside the title",
        ageQuestion: "Question above the age slider",
        ageUnit: "Label beside the selected age",
        ageHint: "Age slider instruction",
      }),
      week: pageCopy("Mornings, afternoons and the weekly schedule", {
        title: "Headline above the interactive photos",
        morning: "Heading on the morning photo",
        afternoon: "Heading on the afternoon photo",
        legend: "Legend beside the schedule",
        compare: "Screen reader label for the photo slider",
        overview: "Heading above the weekday schedule",
        invitation: "Invitation under the weekday schedule. Keep {{open_days}} for the days.",
      }),
      day: pageCopy("Sample day", {
        summary: "Label for the expandable schedule",
        eyebrow: "Small line above the sample day title",
        title: "Sample day headline",
        introLead: "First sentence above the sample schedule",
        enrichmentLink: "Text on the link to the enrichment activity",
        introEnd: "Closing note above the sample schedule",
      }),
      learner: pageCopy("Learner profiles", {
        title: "Headline above the learner profiles",
        intro: "Explanation above the learner profiles",
        dayLink: "Link from the selected profile to the sample day",
      }),
      subjects: pageCopy("Subject section", {
        title: "Headline above the subject cards",
        intro: "Paragraph above the subject cards",
        contactQuestion: "Question below the subject cards",
        emailLink: "Link below the subject cards",
      }),
    }, { label: 'Headings and supporting text' }),
    intro: text('Text at the top', { max: 330, multiline: true, hint: 'The paragraph under the Microschool heading. {{opening_long}} inserts the opening date.' }),
    hatch: pathway('The Hatch', {
      lastAge: fields.integer({ label: 'Oldest age in The Hatch', defaultValue: 6, validation: { isRequired: true, min: 3, max: 11 }, description: 'The next age starts The Studio. This updates the pathway cards, age slider and form.' }),
      comingSoon: yesNo('Coming soon', 'Tick while The Hatch is not open: shows the "Coming soon" stamp and note.'),
      soonNote: text('Note shown while it is coming soon', { max: 120, optional: true, hint: 'Appears on The Hatch card only while Coming soon is checked.' }),
    }),
    studio: pathway('The Studio', {}),
    learners: fields.object(Object.fromEntries(
      ['builder', 'talker', 'explorer', 'artist', 'thinker', 'littlest'].map((key) => [
        key, fields.object({
          title: text('Name on the button', { max: 45 }),
          text: text('Text shown when the profile is opened', { max: 250, multiline: true, hint: key === 'littlest' ? 'Keep {{hatch_profile}} to insert the name, ages and availability of The Hatch.' : undefined }),
          icon: illustration(),
        }, { label: key[0].toUpperCase() + key.slice(1) }),
      ]),
    ), { label: 'Six learner profiles' }),
    morning: photoText('Mornings', 120, 'landscape, 3:2'),
    afternoon: photoText('Afternoons', 190, 'landscape, 3:2'),
    sampleDay: fields.array(
      fields.object({
        time: text('Time', { max: 8, hint: 'Printed above the activity in the sample-day timeline, for example “9:10”.' }),
        title: text('Title', { max: 40, hint: 'The heading for this moment in the day.' }),
        text: text('Text', { max: 130, hint: 'The sentence beneath this moment’s title.' }),
        photo: photo('Sample-day photo', 'landscape, about 3:2'),
        photoAlt: photoAlt('this moment’s picture'),
      }),
      { label: 'A sample day', itemLabel: (p: any) => `${p.fields.time.value} ${p.fields.title.value}`, validation: { length: { min: 3, max: 12 } }, description: 'From 3 to 12 moments, in time order.' },
    ),
    experiences: fields.array(
      fields.object({
        title: text('Caption heading', { max: 40 }),
        text: text('Caption', { max: 160, multiline: true }),
        photo: photo('Photo above the caption', 'landscape, about 3:2'),
        photoAlt: photoAlt('this experience'),
      }),
      { label: 'Photos of real-world experiences', itemLabel: itemLabel('title'), validation: { length: { min: 4, max: 8 } }, description: 'The photo grid below the weekly schedule, in the order shown here.' },
    ),
    subjects: fields.array(
      fields.object({
        icon: illustration(),
        photo: photo('Picture on the back', 'square or landscape', true),
        photoAlt: photoAlt('the picture on the back', true),
        name: text('Name on the card', { max: 24, hint: 'The heading on the front of this subject card.' }),
        short: text('Line under the name', { max: 28, hint: 'The second line on the front of the card.' }),
        area: text('Subject area (back of the card)', { max: 50, hint: 'Bold heading after a visitor flips the card.' }),
        details: text('Description (back of the card)', { max: 90, hint: 'The explanation beneath the heading on the back.' }),
      }),
      { label: 'The eleven subjects', itemLabel: itemLabel('name'), validation: { length: { min: 11, max: 11 } }, description: 'Exactly eleven. Each subject keeps its own illustration and picture when reordered.' },
    ),
  },
});

const aboutSingleton = singleton({
  label: 'Who we are',
  path: 'content/about',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/about/', 'Open a card in Nine things that set EP apart to see its picture or drawing. The founder portrait, quote and bio appear on the home page.'),
    seo: pageSeo(),
    contact: contactCopy(),
    copy: fields.object({
      nextStep: pageCopy("Next steps at the bottom", {
        title: "Heading above the next-step doors",
      }),
      shortcuts: pageCopy("Section shortcuts in the navigation", {
        name: "Shortcut to Our name",
        believe: "Shortcut to What we believe",
        create: "Shortcut to CREATE",
        apart: "Shortcut to Nine things",
        founder: "Shortcut to Founder",
        familycoachmd: "Shortcut to FamilyCoachMD",
        partners: "Shortcut to Partners",
        visit: "Shortcut to Contact",
      }),
      opening: pageCopy("Top of Who we are", {
        kicker: "Small line above the site name",
        founder: "Shortcut to the founder section",
        partners: "Shortcut to the partners section",
      }),
      name: pageCopy("What’s in a name", {
        title: "Section headline",
        intro: "Paragraph above the equation",
        entrepreneurDefinition: "Definition under Entrepreneurs",
        entrepreneurFirst: "First bullet under Entrepreneurs",
        entrepreneurSecond: "Second bullet under Entrepreneurs",
        entrepreneurThird: "Third bullet under Entrepreneurs",
        playDefinition: "Definition under at Play",
        playFirst: "First bullet under at Play",
        playSecond: "Second bullet under at Play",
        playThird: "Third bullet under at Play",
        result: "Conclusion of the equation",
        statNote: "Explanation beside the statistic",
        statSource: "Name of the organization that published the statistic",
        statLink: "Text of the source link",
        statUrl: "Web address of the source link",
        eyebrow: "Small line above the section title",
      }),
      beliefs: pageCopy("What we believe", {
        title: "Section headline",
        intro: "Paragraph above the beliefs list",
        eyebrow: "Small line above the section title",
      }),
      create: pageCopy("CREATE and flow", {
        eyebrow: "Small line above the section title",
        title: "Section headline",
        intro: "Paragraph above the letter cards",
        why: "First flow card heading",
        whyText: "First flow card paragraph",
        whyNote: "Handwritten note on the first flow card",
        how: "Second flow card heading",
        howFirst: "First bullet on the second flow card",
        howSecond: "Second bullet on the second flow card",
        howThird: "Third bullet on the second flow card",
        howFourth: "Fourth bullet on the second flow card",
        note: "Sentence beside the link to Enrichment",
        link: "Link to CREATE on the Enrichment page",
        learn: "Learn step in the four-word flow strip",
        explore: "Explore step in the four-word flow strip",
        aspire: "Aspire step in the four-word flow strip",
        play: "Play step in the four-word flow strip",
      }),
      apart: pageCopy("Nine things that set EP apart", {
        eyebrow: "Small line above the section title",
        title: "Section headline",
        intro: "Paragraph above the carousel",
      }),
      family: pageCopy("FamilyCoachMD", {
        title: "Section headline",
        bio: "First paragraph",
        program: "Second paragraph",
        button: "Button to see the FamilyCoachMD bio",
        aboutUrl: "Address of the FamilyCoachMD bio",
        epUrl: "Address of EP on the FamilyCoachMD site",
        bookLine: "Small line on the illustrated book",
        bookLink: "Link beneath the illustrated book",
      }),
      partners: pageCopy("Partners", {
        eyebrow: "Small line above the section title",
        title: "Section headline",
        intro: "First paragraph on the partners card",
        offer: "Second paragraph on the partners card",
        seal: "First word in the Founding Partner seal",
        sealText: "Explanation below the Founding Partner seal",
        sealSecond: "Second word in the Founding Partner seal",
        button: "Button that opens the partnership form",
      }),
    }, { label: 'Headings and supporting text' }),
    statPercent: fields.integer({ label: 'Percentage in the What’s in a name statistic', defaultValue: 39, validation: { isRequired: true, min: 0, max: 100 } }),
    lede: text('Opening paragraph', { max: 260, multiline: true, hint: 'The first paragraph beneath the “Who we are” heading.' }),
    beliefs: fields.array(
      fields.object({
        title: text('Belief', { max: 80, hint: 'Heading of a numbered card in “What we believe”.' }),
        text: text('Explanation', { max: 260, multiline: true, hint: 'Paragraph beneath this belief’s heading.' }),
      }),
      { label: 'What we believe', itemLabel: itemLabel('title'), validation: { length: { min: 1, max: 16 } }, description: 'Numbered automatically, in this order.' },
    ),
    create: fields.array(
      fields.object({ name: text('Word', { max: 28, hint: 'The first letter is the big letter on the card.' }), text: text('Short line', { max: 60, hint: 'Shown when a visitor opens this CREATE card.' }) }),
      { label: 'CREATE', itemLabel: itemLabel('name'), validation: { length: { min: 6, max: 6 } }, description: 'Exactly six. The home page headline cycles through the same words.' },
    ),
    nineThings: fields.array(
      fields.object({
        title: text('Title', { max: 50, hint: 'The headline under the image or drawing on this card.' }),
        text: text('Text', { max: 170, multiline: true, hint: 'The paragraph beneath this card’s headline.' }),
        photo: photo('Picture on the front', 'portrait or square', true),
        photoAlt: photoAlt('the photo', true),
        frontNote: text('Handwritten note on the drawing', { max: 24, optional: true, hint: 'Only used when there is no photo.' }),
        story: text('Story on the back', { max: 220, multiline: true, optional: true, hint: 'Leave empty for a card without a back.' }),
        storyNote: text('Handwritten note on the back', { max: 28, optional: true, hint: 'Small note below the story after the visitor opens the card.' }),
      }),
      { label: 'Nine things that set EP apart', itemLabel: itemLabel('title'), validation: { length: { min: 9, max: 9 } }, description: 'Exactly nine, in this order.' },
    ),
    founder: fields.object(
      {
        photo: photo('Founder portrait on the home page', 'portrait, about 3:4'),
        photoAlt: photoAlt('the founder portrait'),
        name: text('Full name', { max: 55 }),
        heading: text('Name on the founder heading', { max: 80, hint: 'Use *word* for emphasis.' }),
        eyebrow: text('Small line above the founder heading', { max: 45 }),
        aboutLine: text('Short credential line on Who we are', { max: 130 }),
        storyLink: text('Link on Who we are to the full bio', { max: 55 }),
        moreLink: text('Link from the home page to Who we are', { max: 55 }),
        signature: text('Signature below the bio', { max: 45 }),
        credentials: fields.array(text('Credential', { max: 120 }), {
          label: 'Credentials on the home page',
          itemLabel: (item) => item.value || 'Credential',
          validation: { length: { min: 1, max: 9 } },
        }),
        quote: text('Quote', { max: 200, multiline: true, hint: 'Shown with quotation marks.' }),
        bio: text('Short bio', { max: 420, multiline: true, hint: 'The paragraph under Dr. Che’s quote. The credentials have their own fields.' }),
      },
      { label: 'Founder (home page and Who we are)' },
    ),
  },
});

const themeSingleton = singleton({
  label: 'Colors',
  path: 'content/theme',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide('/#programs', 'Edit the colors on the program doors, menus, and program pages, or change the background across the whole site.', 'Open the three doors on the home page'),
    doors: fields.object(
      {
        enrichment: doorColor('Enrichment', 'Sand'),
        summer: doorColor('Summer', 'Mist'),
        microschool: doorColor('Microschool', 'Sage'),
      },
      { label: 'Program colors', description: 'Used on the home page doors, the menu, the page top card and the "next step" doors.' },
    ),
    background: fields.select({
      label: 'Page background',
      description: 'The notebook grid always stays.',
      options: [
        { label: 'Cream (the earlier look)', value: 'Cream' },
        { label: 'Linen (a bit lighter)', value: 'Linen' },
        { label: 'Milk (almost white)', value: 'Milk' },
        { label: 'White (the current look)', value: 'White' },
      ],
      defaultValue: 'White',
    }),
  },
});

export default config({
  storage,
  ...(storage.kind === 'cloud' ? { cloud: { project: __KS_CLOUD_PROJECT__ } } : {}),
  ui: {
    brand: { name: 'EP Site Editor' },
    navigation: {
      Pages: ['home', 'enrichment', 'summer', 'microschool', 'about'],
      'Whole site': ['site', 'theme'],
    },
  },
  singletons: {
    site: siteSingleton,
    home: homeSingleton,
    enrichment: enrichmentSingleton,
    summer: summerSingleton,
    microschool: microschoolSingleton,
    about: aboutSingleton,
    theme: themeSingleton,
  },
} as any);

