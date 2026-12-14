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
// Every field here matches a key in content/*.json. Fields inside each page are
// arranged in top-to-bottom webpage order (with photos first inside cards) so
// Dr. Che can find and swap pictures and words right away.
import { config, fields, singleton } from '@keystatic/core';
import { createElement as h, useState } from 'react';
import { PHOTO_LIBRARY } from './photo-library';
import { DRAWINGS } from './illustrations';
import { VisualGuideToggle, visualGuide } from './visual-guide/field-location';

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
    description: `${hint ? `${hint} ` : ''}(max ${max} characters)${optional ? ' Optional.' : ''}`,
    multiline,
    validation: { length: { max }, isRequired: !optional },
  });

const link = (label: string, hint?: string) =>
  fields.url({ label, description: hint ?? 'Starts with https://. Leave empty if there is none yet.' });

const yesNo = (label: string, description: string) =>
  fields.checkbox({ label, description, defaultValue: false });

const WEBSITE = 'https://entrepreneurs-at-play.vercel.app';

// Friendly orientation banner at the top of each page (stores no value).
const pageGuide = (path: string, description: string, label = 'Open live page ↗') => ({
  ...fields.empty(),
  Input: () => h(
    'aside',
    {
      style: {
        padding: '16px 18px',
        border: '1px solid #b9aecf',
        borderRadius: 12,
        background: 'rgba(96, 65, 203, 0.08)',
        lineHeight: 1.5,
      },
    },
    h('strong', { style: { fontSize: 15, display: 'block', marginBottom: 6 } }, 'Quick guide for this page'),
    h('p', { style: { margin: '0 0 8px', fontSize: 14 } }, description),
    h('p', { style: { margin: '0 0 12px', fontSize: 13, opacity: 0.9 } },
      'The screenshots on the right show a purple arrow pointing to where each edit appears on the website (click any screenshot to zoom in). When you finish, press the blue Save button at the top right — changes go live in 1–2 minutes.',
    ),
    h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' } },
      h('a', {
        href: WEBSITE + path,
        target: '_blank',
        rel: 'noopener noreferrer',
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          padding: '6px 12px',
          borderRadius: 999,
          border: '1px solid currentColor',
          textDecoration: 'none',
          fontSize: 13,
          fontWeight: 600,
          color: 'inherit',
        },
      }, label),
      h(VisualGuideToggle, null),
    ),
  ),
});

function LibraryPhotoInput(props: {
  selectInput: ReturnType<typeof fields.select>['Input'];
  selectProps: any;
}) {
  const { selectInput: SelectInput, selectProps } = props;
  const [galleryOpen, setGalleryOpen] = useState(false);
  const current = PHOTO_LIBRARY.find(({ value }) => value === selectProps.value);

  return h(
    'div',
    null,
    current && h(
      'div',
      {
        style: {
          marginBottom: 10,
          padding: 10,
          borderRadius: 10,
          border: '1px solid #d5cfe3',
          background: '#faf8fc',
          color: '#23261f',
        },
      },
      h('img', {
        src: `${WEBSITE}/img/${current.value}-sm.webp`,
        alt: current.label,
        loading: 'lazy',
        style: { display: 'block', maxWidth: '100%', maxHeight: 165, width: 'auto', borderRadius: 8 },
      }),
      h('div', {
        style: {
          marginTop: 8,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          fontSize: 13,
        },
      },
        h('span', null, h('strong', null, 'Current photo: '), current.label),
        h('button', {
          type: 'button',
          onClick: () => setGalleryOpen((open) => !open),
          style: {
            padding: '5px 11px',
            borderRadius: 8,
            border: '1px solid #3b5e1a',
            background: galleryOpen ? '#3b5e1a' : '#fff',
            color: galleryOpen ? '#fff' : '#3b5e1a',
            cursor: 'pointer',
            font: 'inherit',
            fontSize: 12.5,
            fontWeight: 600,
          },
        }, galleryOpen ? 'Hide photo gallery' : `Browse all ${PHOTO_LIBRARY.length} site photos`),
      ),
    ),
    galleryOpen && h(
      'div',
      {
        role: 'listbox',
        'aria-label': 'Site photo library',
        style: {
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(118px, 1fr))',
          gap: 8,
          maxHeight: 310,
          overflowY: 'auto',
          padding: 10,
          marginBottom: 10,
          borderRadius: 10,
          border: '1px solid #d5cfe3',
          background: '#f6f2ea',
        },
      },
      PHOTO_LIBRARY.map((item) => {
        const selected = item.value === selectProps.value;
        return h(
          'button',
          {
            key: item.value,
            type: 'button',
            role: 'option',
            'aria-selected': selected,
            onClick: () => {
              selectProps.onChange(item.value);
              setGalleryOpen(false);
            },
            style: {
              padding: 5,
              borderRadius: 8,
              border: selected ? '2.5px solid #3b5e1a' : '1px solid #d4cfc3',
              background: selected ? '#e8efe0' : '#fff',
              color: '#23261f',
              cursor: 'pointer',
              textAlign: 'left',
              font: 'inherit',
            },
          },
          h('img', {
            src: `${WEBSITE}/img/${item.value}-sm.webp`,
            alt: item.label,
            loading: 'lazy',
            style: { display: 'block', width: '100%', height: 74, objectFit: 'cover', borderRadius: 5 },
          }),
          h('span', {
            style: {
              display: 'block',
              marginTop: 5,
              fontSize: 11,
              lineHeight: 1.25,
              fontWeight: selected ? 700 : 500,
            },
          }, item.label),
        );
      }),
    ),
    h(SelectInput, selectProps),
  );
}

function libraryPhoto() {
  const select = fields.select({
    label: 'Choose from the site photo library',
    description: 'Click “Browse all site photos” above to see thumbnails, or pick a name from the list.',
    options: PHOTO_LIBRARY,
    defaultValue: PHOTO_LIBRARY[0].value,
  });
  return {
    ...select,
    Input: (props: Parameters<typeof select.Input>[0]) =>
      h(LibraryPhotoInput, { selectInput: select.Input, selectProps: props }),
  };
}

// Photo: pick one from the library, or upload a new one (saved in content/photos/).
// The photo field is always followed by a "Photo description" next to it.
function photo(label: string, shape: string, optional = false) {
  const library = libraryPhoto();
  const upload = fields.image({
    label: 'Upload a photo from your computer',
    description: `Click Choose file to pick a JPG or PNG from your computer (at least 1200 px wide). Best shape: ${shape}.`,
    directory: 'content/photos',
    validation: { isRequired: true },
  });
  const how = (extra: Array<{ label: string; value: 'none' }>) => [
    ...extra,
    { label: 'Use a photo from the library', value: 'library' as const },
    { label: 'Upload a new photo from my computer', value: 'upload' as const },
  ];
  const description = 'The current photo is shown below. Click “Browse all site photos” to pick another one, or switch this box to “Upload a new photo from my computer”. Use real photos with families’ permission.';
  return optional
    ? fields.conditional(
        fields.select({ label, description, options: how([{ label: 'No photo (show a drawing instead)', value: 'none' }]), defaultValue: 'none' }),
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
    hint: `Describe ${what} in one short sentence. Update this whenever you change the picture.`,
    optional,
  });

const ILLUSTRATIONS = Object.entries(DRAWINGS).map(([value, label]) => ({ value, label }));

function illustration(defaultValue = 'd-sparkle', label = 'Drawing icon') {
  const select = fields.select({
    label,
    description: 'Pick which hand-drawn icon appears here.',
    options: ILLUSTRATIONS,
    defaultValue,
  });
  return {
    ...select,
    Input: (props: Parameters<typeof select.Input>[0]) => {
      const current = DRAWINGS[props.value as keyof typeof DRAWINGS];
      return h(
        'div',
        null,
        h(select.Input, props),
        current && h(
          'div',
          {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              marginTop: 8,
              padding: '6px 10px',
              borderRadius: 8,
              border: '1px solid #d5cfe3',
              background: '#faf8fc',
              color: '#23261f',
              fontSize: 12.5,
            },
          },
          h('img', {
            src: `${WEBSITE}/illustrations/${props.value}.svg`,
            alt: current,
            loading: 'lazy',
            style: { width: 26, height: 26, display: 'block' },
          }),
          h('span', null, current),
        ),
      );
    },
  };
}

function artwork(label: string, hint: string, original?: string) {
  const field = fields.image({
    label,
    description: hint + ' Upload a PNG, JPEG or WebP to replace it, or clear to restore the original.',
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
      return h('div', null,
        original && !props.value && h(
          'div',
          {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              margin: '0 0 8px',
              padding: '8px 12px',
              borderRadius: 8,
              border: '1px solid #d5cfe3',
              background: '#faf8fc',
              color: '#23261f',
              fontSize: 12.5,
            },
          },
          h('img', {
            src: WEBSITE + original,
            alt: 'Current ' + label.toLowerCase(),
            loading: 'lazy',
            style: { display: 'block', maxWidth: 160, maxHeight: 90, width: 'auto' },
          }),
          h('span', null, 'Current artwork'),
        ),
        h(field.Input, props),
      );
    },
  };
}

// The first line identifies the spot on the public page. Asterisks keep the
// typographic emphasis used in section headings.
const pageCopy = (label: string, labels: Record<string, string>, extraDesc = '') =>
  fields.object(Object.fromEntries(Object.entries(labels).map(([key, name]) => {
    const multiline = /intro|text|offer|description|note|bio|lead|end|program|invitation|profile/i.test(key);
    return [key, key.endsWith('Url')
      ? fields.url({ label: name, validation: { isRequired: true } })
      : text(name, { max: multiline ? 420 : 140, multiline })];
  })), {
    label,
    description: `${extraDesc ? extraDesc + ' ' : ''}For headings with green/italic emphasis, keep the emphasized words between *asterisks*.`,
  });

const REQUEST_PROGRAMS = [
  { label: 'Golf', value: 'golf' },
  { label: 'CREATE', value: 'create' },
  { label: 'Podcast', value: 'podcast' },
  { label: 'Culture & Cuisine', value: 'cuisine' },
  { label: 'Summer camp', value: 'summer' },
  { label: 'Microschool waitlist', value: 'microschool' },
  { label: 'The Hatch', value: 'hatch' },
  { label: 'General question', value: 'general' },
  { label: 'Partnership', value: 'partner' },
];

const pageSeo = (home = false) => fields.object({
  title: text('Browser tab and Google title', { max: 110 }),
  description: text('Google search and link share summary', { max: 200, multiline: true }),
  ...(home ? { shareTitle: text('Title on shared links', { max: 120, optional: true, hint: 'Leave empty to use the site name and tagline.' }) } : {}),
}, { label: 'Advanced: Google search & link preview', description: 'What appears in browser tabs, Google search results, and when sharing a link by text or email.' });

const contactCopy = () => fields.object({
  title: text('Heading above the contact form', { max: 95, hint: 'Use *word* for emphasis.' }),
  intro: text('Paragraph above the contact form', { max: 300, multiline: true }),
}, { label: 'Contact section (bottom of page)' });

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const weekday = (day: string) => fields.select({
  label: 'Weekday',
  description: 'This activity moves to the selected day everywhere on the site.',
  options: WEEKDAYS.map((label) => ({ value: label, label })),
  defaultValue: day,
});

const itemLabel = (key: string) => (props: any) => props.fields[key].value || 'Untitled';
const photoTag = (photoField: any) => {
  const kind = photoField?.discriminant;
  if (kind === 'none') return 'drawing';
  if (kind === 'upload') return 'custom photo';
  return 'photo';
};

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
  fields.select({ label, description: 'All choices keep text easy to read.', options: SWATCHES, defaultValue });

/* ---------- The singletons (top-to-bottom webpage order) ---------- */

const homeSingleton = singleton({
  label: 'Home page',
  path: 'content/home',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/',
      'Everything here follows the Home page from top to bottom: opening text & visual → three program doors → “What’s in a name?” → weekly intro → dates → contact. To edit your portrait and founder bio on Home, open “Who we are” in the left menu.',
      'Open live Home page ↗',
    ),
    heroLede: text('Opening paragraph (top of Home)', { max: 260, multiline: true, hint: 'Under the tagline at the very top of the home page.' }),
    heroScene: artwork('Main picture beside the opening text (optional)', 'Replaces the floating 3D toys on desktop and phone. Leave empty to keep the 3D toys.'),
    doors: fields.object(
      Object.fromEntries(
        (['enrichment', 'summer', 'microschool'] as const).map((k) => [
          k,
          fields.object(
            {
              art: artwork('Door drawing (optional)', 'Replaces the original drawing on this program’s door. Use a wide transparent image.'),
              kicker: text('Small handwritten word', { max: 16, hint: 'Shown above the door title.' }),
              line: text('Short line under the title', { max: 90, hint: 'Summary on the front of this door.' }),
              status: text('Badge', { max: 22, hint: 'Little badge on the door, such as “Summer 2027”.' }),
            },
            { label: { enrichment: '01 · Enrichment door', summer: '02 · Summer door', microschool: '03 · Microschool door' }[k] },
          ),
        ]),
      ) as any,
      { label: 'The three program doors', description: 'Edit the wording, badge, or custom drawing for each of the three doors.' },
    ),
    nameStrip: fields.object(
      {
        art: artwork('Our story door drawing (optional)', 'Shown on the “Who we are” door on the home page.'),
        result: text('“What’s in a name?” sentence', { max: 110, hint: 'Completes “Entrepreneurs + at Play =” on the home page.' }),
      },
      { label: '“What’s in a name?” door' },
    ),
    week: fields.object(
      { subtitle: text('Paragraph under “Something new every afternoon”', { max: 150, multiline: true, hint: 'Sits right above the weekday list. Edit each weekday under Enrichment → Weekly afternoons.' }) },
      { label: 'A week at EP' },
    ),
    dates: fields.array(
      fields.object({
        date: text('Date', { max: 12, hint: 'For example “Jan 5” or “Summer”.' }),
        year: text('Year', { max: 6, hint: 'Small text inside the date chip.' }),
        title: text('Title', { max: 36, hint: 'Bold heading of the date card.' }),
        text: text('Description', { max: 100, hint: 'Short line below the title.' }),
        link: fields.select({ label: 'Page it opens', description: 'Clicking this date card opens this page or form.', options: LINKS, defaultValue: '/microschool/' }),
      }),
      { label: 'Dates to remember', itemLabel: (p: any) => `${p.fields.date.value || 'Date'} · ${p.fields.title.value || 'Untitled'}`, validation: { length: { min: 1, max: 6 } }, description: 'The date cards near the bottom of Home (1 to 6 cards, in order).' },
    ),
    contact: contactCopy(),
    copy: fields.object({
      opening: pageCopy('Top of the home page', {
        compare: 'Link to the three programs',
        skipIntro: 'Skip button on the animated introduction',
      }),
      programs: pageCopy('Three programs & “Who we are” door', {
        title: 'Headline above the three doors',
        note: 'Handwritten note above the doors',
        storyTitle: 'Small heading on the Who we are door',
        storyKicker: 'Small text on the inside of the Who we are door',
        storyLine: 'Description inside the Who we are door',
      }),
      manifesto: pageCopy('Why Entrepreneurs at Play', {
        eyebrow: 'Small line above the manifesto',
        text: 'Main manifesto sentence',
      }),
      weekAndDates: pageCopy('Weekly schedule and dates headings', {
        weekEyebrow: 'Small line above the weekly schedule',
        weekTitle: 'Headline above the weekdays',
        weekLink: 'Link under the weekdays',
        closed: 'Badge for a Microschool-only day',
        dateEyebrow: 'Small line above the dates heading',
        dateTitle: 'Headline above the date cards',
      }),
    }, { label: 'Other headings & small labels on Home' }),
    heroToys: fields.object(
      Object.fromEntries(
        [
          ['golf', 'Golf ball'],
          ['mic', 'Microphone'],
          ['plane', 'Paper plane'],
          ['key', 'Typewriter key'],
          ['coin', 'Coin'],
          ['guitar', 'Guitar'],
          ['leaf', 'Leaf'],
          ['globe', 'Globe'],
        ].map(([key, label]) => [
          key,
          fields.object({
            name: text('Popup title', { max: 45 }),
            line: text('Popup sentence', { max: 120 }),
          }, { label }),
        ]),
      ) as any,
      { label: 'Advanced: 3D toy popups at the top of Home', description: 'The little popup note shown when a visitor clicks one of the floating 3D toys on desktop.' },
    ),
    seo: pageSeo(true),
  },
});

const afternoon = (name: string, day: string, defaultIcon: string, extra: Record<string, any>) =>
  fields.object({
    weekday: weekday(day),
    icon: illustration(defaultIcon),
    name: text('Short name', { max: 30, hint: 'Used in the weekday strip and contact form.' }),
    weekLabel: text('Name in the weekly overview', { max: 36, hint: 'Shown on the Microschool weekly schedule.' }),
    ...extra,
  }, { label: name });

const afternoonCard = {
  title: text('Card title', { max: 40, optional: true, hint: 'Leave empty to use the short name.' }),
  blurb: text('Description', { max: 210, multiline: true, hint: 'Paragraph on this weekday card on Enrichment.' }),
  hours: text('Hours', { max: 14, hint: 'For example “4–6 PM”. Shown when “Coming soon” is unticked.' }),
  comingSoon: yesNo('Coming soon', 'Tick while not confirmed: shows “Coming soon” instead of hours.'),
  ask: text('Button text', { max: 20, hint: 'Link at the bottom of this card, for example “Get updates”.' }),
};

const enrichmentSingleton = singleton({
  label: 'Enrichment',
  path: 'content/enrichment',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/enrichment/',
      'Follows the Enrichment page top to bottom: opening text → Golf & Finance card (with its main photo right at the top) → weekly afternoon cards → FAQ → contact.',
      'Open live Enrichment page ↗',
    ),
    intro: text('Opening paragraph', { max: 170, multiline: true, hint: 'Under the Enrichment heading. {{golf_day}} automatically shows the golf weekday.' }),
    golf: fields.object(
      {
        photo: photo('Golf card photo', 'landscape, about 3:2'),
        photoAlt: photoAlt('the golf picture'),
        title: text('Title', { max: 30, hint: 'Bold heading inside the golf card.' }),
        chips: fields.array(text('Chip', { max: 24, hint: 'Short fact pill, e.g. “Ages 8–12”.' }), {
          label: 'Small fact pills',
          itemLabel: (p: any) => p.value || 'Chip',
          validation: { length: { min: 1, max: 6 } },
          description: 'For example “Ages 8–12”. {{golf_day}} becomes the weekday.',
        }),
        sessions: fields.array(
          fields.object({
            month: text('Heading', { max: 34, hint: 'For example “Monthly series” or “Week 1 · Every Choice Counts”.' }),
            dates: text('Dates and times', { max: 48, optional: true, hint: 'Schedule shown below this session heading.' }),
            place: text('Place', { max: 40, optional: true, hint: 'Venue name shown in this session.' }),
            placeLink: link('Place link', 'Optional website or map for the venue. Starts with https://.'),
            comingSoon: yesNo('Coming soon', 'Tick to show “Coming soon” instead of dates and place.'),
          }),
          { label: 'Sessions', itemLabel: itemLabel('month'), validation: { length: { min: 1, max: 6 } }, description: 'Rows inside the golf card: where and when, then what each week covers. Drag to reorder.' },
        ),
        button: text('Button text', { max: 30, hint: 'Green registration button at the bottom of the golf card.' }),
        signupLink: link('Sign-up form link', 'Every golf button opens this form (for example Jotform). Starts with https://. Leave empty to use the request form on the page.'),
      },
      { label: 'Golf & Finance card (photo + details)', description: 'The big featured card at the top of the Enrichment page.' },
    ),
    afternoons: fields.object(
      {
        arts: afternoon('Monday · Fine arts', 'Monday', 'i-artist', {}),
        golf: fields.object(
          {
            weekday: weekday('Tuesday'),
            icon: illustration('d-flag'),
            name: text('Full name (for contact form)', { max: 40, hint: 'Used in the contact form dropdown.' }),
            title: text('Short title', { max: 20, hint: 'Used in weekly views.' }),
            weekLabel: text('Name in the weekly overview', { max: 20, hint: 'Short label in the weekly schedule.' }),
            chipNote: text('Small note in contact form', { max: 30, hint: 'Small print beneath Golf in the contact form.' }),
            startsLine: text('“Starts” line on Home', { max: 26, hint: 'Shown in the home page weekly list.' }),
          },
          { label: 'Tuesday · Golf' },
        ),
        create: afternoon('Wednesday · CREATE', 'Wednesday', 'd-hammer', afternoonCard),
        podcast: afternoon('Thursday · Podcast', 'Thursday', 'i-talker', afternoonCard),
        cuisine: afternoon('Friday · Culture & Cuisine', 'Friday', 'd-whisk', afternoonCard),
      },
      { label: 'Weekly afternoons (Monday–Friday)', description: 'Set the weekday, icon, names and details of each afternoon activity.' },
    ),
    faq: fields.array(
      fields.object({
        q: text('Question', { max: 80, hint: 'Line a parent clicks to open the answer.' }),
        a: text('Answer', {
          max: 360,
          multiline: true,
          hint: 'To add a link write [words to click](https://address). Bold: **word**.',
        }),
      }),
      { label: 'Questions parents ask (FAQ)', itemLabel: itemLabel('q'), validation: { length: { min: 1, max: 12 } }, description: 'Expandable FAQ above the sign-up form.' },
    ),
    contact: contactCopy(),
    copy: fields.object({
      opening: pageCopy('Top of the Enrichment page', {
        eyebrow: 'Small line above the main title',
      }),
      golf: pageCopy('Golf card circular badge and strip button', {
        badgeLong: 'Long text on the circular Golf badge',
        badgeShort: 'Short text on the circular Golf badge',
        stripButton: 'Sign-up label in the weekday strip',
      }),
      faq: pageCopy('FAQ section heading', {
        eyebrow: 'Small line above the questions',
        title: 'Headline',
      }),
      nextStep: pageCopy('Next steps at the bottom', {
        title: 'Heading above the next-step doors',
        summer: 'Small label above the summer door',
        microschool: 'Small label above the microschool door',
      }),
      shortcuts: pageCopy('Section shortcuts bar', {
        enrichment: 'Shortcut to Afternoons',
        faq: 'Shortcut to FAQ',
        visit: 'Shortcut to Request a spot',
      }),
    }, { label: 'Other headings & small labels on Enrichment' }),
    seo: pageSeo(),
  },
});

const summerSingleton = singleton({
  label: 'Summer',
  path: 'content/summer',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/summer/',
      'Follows the Summer page top to bottom: main camp photo (right below!) → camp hours & intro → four summer activities → contact.',
      'Open live Summer page ↗',
    ),
    coverPhoto: photo('Main summer camp photo', 'landscape, about 3:2'),
    coverPhotoAlt: photoAlt('the main summer camp picture'),
    hoursFrom: text('Camp starts', { max: 10, hint: 'First time shown in the badge, e.g. “9 a.m.”.' }),
    hoursTo: text('Camp ends', { max: 10, hint: 'Second time shown in the badge, e.g. “3 p.m.”.' }),
    intro: text('Opening paragraph under the hours', { max: 180, multiline: true, hint: 'Main paragraph beside the picture at the top of the Summer page.' }),
    activities: fields.array(
      fields.object({
        icon: illustration('d-flag'),
        name: text('Activity name', { max: 24, hint: 'Bold name in the Summer activities list.' }),
        text: text('Short description', { max: 90, hint: 'Line under this activity’s name.' }),
      }),
      { label: 'The four summer activities', itemLabel: itemLabel('name'), validation: { length: { min: 4, max: 4 } }, description: 'Exactly four activities. Click any row to edit its icon, name and line.' },
    ),
    contact: contactCopy(),
    copy: fields.object({
      opening: pageCopy('Main summer camp card labels', {
        eyebrow: 'Small line above the title',
        title: 'Main title',
        button: 'Button that opens the summer form',
        photoNote: 'Handwritten note below the photo',
      }),
      activities: pageCopy('Summer activities heading', {
        title: 'Headline above the list of activities',
      }),
      shortcuts: pageCopy('Section shortcuts bar', {
        summer: 'Shortcut to Summer camp',
        summerFavorites: 'Shortcut to Favorites',
        visit: 'Shortcut to Get updates',
        mobileFavorites: 'Favorites shortcut in the mobile menu',
      }),
    }, { label: 'Other headings & small labels on Summer' }),
    seo: pageSeo(),
  },
});

const pathway = (label: string, extra: Record<string, any>) =>
  fields.object(
    {
      photo: photo('Pathway card photo', 'landscape, about 3:2'),
      photoAlt: photoAlt('the pathway picture'),
      mark: artwork('Pathway symbol (optional)', 'Shown on the pathway card and the small link near the top. Use a square or portrait image.'),
      name: text('Pathway name', { max: 28 }),
      text: text('Description', { max: 190, multiline: true, hint: 'Paragraph on this pathway card.' }),
      words: fields.array(text('Word', { max: 14, hint: 'One of the three short words on this pathway card.' }), {
        label: 'Three words',
        itemLabel: (p: any) => p.value || 'Word',
        validation: { length: { min: 3, max: 3 } },
        description: 'Exactly three, for example Play, Wonder, Grow.',
      }),
      ...extra,
      button: text('Button text', { max: 30, hint: 'Sign-up or updates link at the bottom of this card.' }),
    },
    { label },
  );

const photoText = (label: string, max: number, shape: string) =>
  fields.object({
    photo: photo(`${label} photo`, shape),
    photoAlt: photoAlt('the picture for this side of the comparison'),
    text: text('Caption', { max, multiline: true, hint: 'Sentence on this photo in “Minds in the morning. The world in the afternoon.”' }),
  }, { label });

const microschoolSingleton = singleton({
  label: 'Microschool',
  path: 'content/microschool',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/microschool/',
      'Follows the Microschool page from top to bottom: Top intro → The Hatch & The Studio (photos) → Mornings & Afternoons (slider photos) → Real-world experiences (4 photos) → Follow the sun through a Thursday (all 9 moments & photos!) → Six learner types → Eleven subjects (front & back photos).',
      'Open live Microschool page ↗',
    ),
    intro: text('Opening paragraph (top of Microschool)', { max: 330, multiline: true, hint: 'Under the Microschool heading. {{opening_long}} inserts the opening date.' }),
    hatch: pathway('The Hatch (ages 2–6 · photo & details)', {
      lastAge: fields.integer({ label: 'Oldest age in The Hatch', defaultValue: 6, validation: { isRequired: true, min: 3, max: 11 }, description: 'The next age starts The Studio. Updates pathway cards, age slider and form.' }),
      comingSoon: yesNo('Coming soon', 'Tick while The Hatch is not open: shows the “Coming soon” stamp and note.'),
      soonNote: text('Note shown while coming soon', { max: 120, optional: true, hint: 'Appears on The Hatch card only while Coming soon is ticked.' }),
    }),
    studio: pathway('The Studio (ages 7–12 · photo & details)', {}),
    morning: photoText('Mornings (comparison slider)', 120, 'landscape, 3:2'),
    afternoon: photoText('Afternoons (comparison slider)', 190, 'landscape, 3:2'),
    experiences: fields.array(
      fields.object({
        photo: photo('Experience photo', 'landscape, about 3:2'),
        photoAlt: photoAlt('this experience'),
        title: text('Caption heading', { max: 40 }),
        text: text('Caption', { max: 160, multiline: true }),
      }),
      {
        label: 'Real-world experiences photo gallery (4–8 cards)',
        itemLabel: (p: any) => `${p.fields.title.value || 'Untitled'} — click to edit photo & caption`,
        validation: { length: { min: 4, max: 8 } },
        description: 'The photo grid below the weekly schedule (The farm, The flight deck, The kitchen, The capitol). Click any row to change its photo or caption.',
      },
    ),
    sampleDay: fields.array(
      fields.object({
        photo: photo('Photo for this moment', 'landscape, about 3:2'),
        photoAlt: photoAlt('this moment’s picture'),
        time: text('Time', { max: 8, hint: 'Shown above the activity, e.g. “9:00” or “2:30”.' }),
        title: text('Title', { max: 40, hint: 'Heading for this moment in the day.' }),
        text: text('Description', { max: 130, hint: 'Sentence beneath this moment’s title.' }),
      }),
      {
        label: 'Follow the sun through a Thursday — schedule & photos',
        itemLabel: (p: any) => `${p.fields.time.value || 'Time'} · ${p.fields.title.value || 'Untitled'} — click to change photo & text`,
        validation: { length: { min: 3, max: 12 } },
        description: 'Every stop along the sun-dial (“Follow the sun through a Thursday”). Click any time below — its photo is right at the top when it opens.',
      },
    ),
    learners: fields.object(Object.fromEntries(
      [
        ['builder', 'i-builder', 'The builder'],
        ['talker', 'i-talker', 'The talker'],
        ['explorer', 'i-explorer', 'The explorer'],
        ['artist', 'i-artist', 'The artist'],
        ['thinker', 'i-thinker', 'The deep thinker'],
        ['littlest', 'i-sprout', 'The littlest one'],
      ].map(([key, defIcon, label]) => [
        key,
        fields.object({
          title: text('Button label', { max: 45 }),
          text: text('Text shown when clicked', { max: 250, multiline: true, hint: key === 'littlest' ? 'Keep {{hatch_profile}} to insert The Hatch name, ages and status.' : undefined }),
          icon: illustration(defIcon),
        }, { label }),
      ]),
    ), { label: 'Six learner types (“What kind of learner is your child?”)' }),
    subjects: fields.array(
      fields.object({
        photo: photo('Photo on the back of this card (optional)', 'square or landscape', true),
        photoAlt: photoAlt('the picture on the back', true),
        icon: illustration('d-sparkle'),
        name: text('Subject name (front)', { max: 24, hint: 'Heading on the front of the seed packet card.' }),
        short: text('Small line (front)', { max: 28, hint: 'Second line on the front of the card.' }),
        area: text('Subject area (back)', { max: 50, hint: 'Bold heading after a visitor flips the card.' }),
        details: text('Description (back)', { max: 90, hint: 'Explanation on the back of the card.' }),
      }),
      {
        label: 'The eleven subjects (front & back cards)',
        itemLabel: (p: any) => `${p.fields.name.value || 'Subject'} (${photoTag(p.fields.photo)})`,
        validation: { length: { min: 11, max: 11 } },
        description: 'Exactly eleven subject cards. Click any card to edit its words, icon, or add/change the photo on the back.',
      },
    ),
    contact: contactCopy(),
    copy: fields.object({
      opening: pageCopy('Top of the Microschool page', {
        status: 'Beta status badge',
        eyebrow: 'Small line above the title',
        request: 'Button that opens the waitlist form',
        sample: 'Button that jumps to the sample day',
        pathwayLink: 'Link below the main card',
        beta: 'Timeline: current stage',
        nextDate: 'Timeline: next stage date',
        nextStatus: 'Timeline: next stage status',
      }),
      pathways: pageCopy('Pathways & age slider headings', {
        eyebrow: 'Small line above the pathways title',
        title: 'Headline',
        intro: 'Explanation beside the title',
        ageQuestion: 'Question above the age slider',
        ageUnit: 'Label beside the selected age',
        ageHint: 'Age slider instruction',
      }),
      week: pageCopy('Mornings, afternoons & weekly schedule headings', {
        title: 'Headline above the comparison photos',
        morning: 'Heading on the morning photo',
        afternoon: 'Heading on the afternoon photo',
        legend: 'Legend beside the schedule',
        compare: 'Screen-reader label for the photo slider',
        overview: 'Heading above the weekday schedule',
        invitation: 'Invitation under the weekday schedule. Keep {{open_days}} for the days.',
      }),
      day: pageCopy(
        '“Follow the sun through a Thursday” headings',
        {
          summary: 'Label for the expandable schedule summary',
          eyebrow: 'Small line above the sample day title',
          title: 'Sample day headline',
          introLead: 'First sentence above the sample schedule',
          enrichmentLink: 'Link text to the enrichment activity',
          introEnd: 'Closing note above the sample schedule',
        },
        'To change the 9 photos and times, use “Follow the sun through a Thursday — schedule & photos” further up this page.',
      ),
      learner: pageCopy('Learner types headings', {
        title: 'Headline above the learner buttons',
        intro: 'Explanation above the learner buttons',
        dayLink: 'Link from the opened learner card to the sample day',
      }),
      subjects: pageCopy('Subjects section headings', {
        title: 'Headline above the subject cards',
        intro: 'Paragraph above the subject cards',
        contactQuestion: 'Question below the subject cards',
        emailLink: 'Link below the subject cards',
      }),
      shortcuts: pageCopy('Section shortcuts bar', {
        pathways: 'Shortcut to Pathways',
        world: 'Shortcut to A week',
        day: 'Shortcut to A day',
        domains: 'Shortcut to Subjects',
        visit: 'Shortcut to Waitlist',
      }),
    }, { label: 'Other headings & small labels on Microschool' }),
    seo: pageSeo(),
  },
});

const aboutSingleton = singleton({
  label: 'Who we are',
  path: 'content/about',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/about/',
      'Edit your Founder portrait & bio (shown on Home and Who we are), the Nine things cards (with photos or drawings), What we believe, CREATE, FamilyCoachMD, and Partners.',
      'Open live Who we are page ↗',
    ),
    lede: text('Opening paragraph (top of Who we are)', { max: 260, multiline: true, hint: 'First paragraph beneath the “Who we are” heading.' }),
    founder: fields.object(
      {
        photo: photo('Founder portrait (shown on Home)', 'portrait, about 3:4'),
        photoAlt: photoAlt('the founder portrait'),
        eyebrow: text('Small line above the founder heading', { max: 45 }),
        heading: text('Name on the founder heading', { max: 80, hint: 'Use *word* for emphasis.' }),
        name: text('Full name (plain text)', { max: 55 }),
        quote: text('Quote', { max: 200, multiline: true, hint: 'Shown with quotation marks on Home.' }),
        bio: text('Short bio', { max: 420, multiline: true, hint: 'Paragraph under your quote on Home.' }),
        credentials: fields.array(text('Credential', { max: 120 }), {
          label: 'Credentials list (shown on Home)',
          itemLabel: (item) => item.value || 'Credential',
          validation: { length: { min: 1, max: 9 } },
        }),
        signature: text('Signature below the bio', { max: 45 }),
        moreLink: text('Link from Home to Who we are', { max: 55 }),
        aboutLine: text('Short credential line on Who we are', { max: 130 }),
        storyLink: text('Link on Who we are to the full bio', { max: 55 }),
      },
      { label: 'Founder: Dr. Larisa Che (photo, quote & bio)' },
    ),
    nineThings: fields.array(
      fields.object({
        photo: photo('Picture on the front of this card (optional)', 'portrait or square', true),
        photoAlt: photoAlt('the photo', true),
        icon: illustration('d-sparkle', 'Drawing (used when there is no photo)'),
        title: text('Card title', { max: 50, hint: 'Headline under the image or drawing.' }),
        text: text('Card description', { max: 170, multiline: true, hint: 'Paragraph beneath this card’s headline.' }),
        frontNote: text('Handwritten note on the drawing', { max: 24, optional: true, hint: 'Only shown when there is no photo.' }),
        story: text('Story on the back of the card', { max: 220, multiline: true, optional: true, hint: 'Shown when a visitor clicks the camera icon. Leave empty for no back.' }),
        storyNote: text('Handwritten note on the back', { max: 28, optional: true, hint: 'Small note below the story on the back.' }),
      }),
      {
        label: 'Nine things that set EP apart (9 cards)',
        itemLabel: (p: any) => `${p.fields.title.value || 'Untitled'} (${photoTag(p.fields.photo)})`,
        validation: { length: { min: 9, max: 9 } },
        description: 'Exactly nine cards. Click any card to edit its photo, drawing, text, or back story.',
      },
    ),
    beliefs: fields.array(
      fields.object({
        title: text('Belief', { max: 80, hint: 'Heading of a numbered card in “What we believe”.' }),
        text: text('Explanation', { max: 260, multiline: true, hint: 'Paragraph beneath this belief’s heading.' }),
      }),
      { label: 'What we believe (numbered cards)', itemLabel: itemLabel('title'), validation: { length: { min: 1, max: 16 } }, description: 'Numbered automatically, in this order.' },
    ),
    create: fields.array(
      fields.object({
        name: text('Word', { max: 28, hint: 'The first letter is the big letter on the card.' }),
        text: text('Short line (back of card)', { max: 60, hint: 'Shown when a visitor opens this CREATE card.' }),
      }),
      { label: 'CREATE (6 letter cards)', itemLabel: itemLabel('name'), validation: { length: { min: 6, max: 6 } }, description: 'Exactly six. The home page headline cycles through these same words.' },
    ),
    statPercent: fields.integer({ label: 'Statistic percentage (“What’s in a name”)', defaultValue: 39, validation: { isRequired: true, min: 0, max: 100 } }),
    contact: contactCopy(),
    copy: fields.object({
      opening: pageCopy('Top of Who we are', {
        kicker: 'Small line above the site name',
        founder: 'Shortcut to the founder section',
        partners: 'Shortcut to the partners section',
      }),
      name: pageCopy('What’s in a name', {
        eyebrow: 'Small line above the section title',
        title: 'Section headline',
        intro: 'Paragraph above the equation',
        entrepreneurDefinition: 'Definition under Entrepreneurs',
        entrepreneurFirst: 'First bullet under Entrepreneurs',
        entrepreneurSecond: 'Second bullet under Entrepreneurs',
        entrepreneurThird: 'Third bullet under Entrepreneurs',
        playDefinition: 'Definition under at Play',
        playFirst: 'First bullet under at Play',
        playSecond: 'Second bullet under at Play',
        playThird: 'Third bullet under at Play',
        result: 'Conclusion of the equation',
        statNote: 'Explanation beside the statistic',
        statSource: 'Organization name for the statistic',
        statLink: 'Source link text',
        statUrl: 'Source link web address',
      }),
      beliefs: pageCopy('What we believe headings', {
        eyebrow: 'Small line above the section title',
        title: 'Section headline',
        intro: 'Paragraph above the beliefs list',
      }),
      create: pageCopy('CREATE and flow', {
        eyebrow: 'Small line above the section title',
        title: 'Section headline',
        intro: 'Paragraph above the letter cards',
        why: 'First flow card heading',
        whyText: 'First flow card paragraph',
        whyNote: 'Handwritten note on the first flow card',
        how: 'Second flow card heading',
        howFirst: 'First bullet on the second flow card',
        howSecond: 'Second bullet on the second flow card',
        howThird: 'Third bullet on the second flow card',
        howFourth: 'Fourth bullet on the second flow card',
        learn: 'Learn step in the four-word flow strip',
        explore: 'Explore step in the four-word flow strip',
        aspire: 'Aspire step in the four-word flow strip',
        play: 'Play step in the four-word flow strip',
        note: 'Sentence beside the link to Enrichment',
        link: 'Link to CREATE on the Enrichment page',
      }),
      apart: pageCopy('Nine things headings', {
        eyebrow: 'Small line above the section title',
        title: 'Section headline',
        intro: 'Paragraph above the carousel',
      }),
      family: pageCopy('FamilyCoachMD section', {
        title: 'Section headline',
        bio: 'First paragraph',
        program: 'Second paragraph',
        button: 'Button to see the FamilyCoachMD bio',
        aboutUrl: 'Address of the FamilyCoachMD bio',
        epUrl: 'Address of EP on the FamilyCoachMD site',
        bookLine: 'Small line on the illustrated book',
        bookLink: 'Link beneath the illustrated book',
      }),
      partners: pageCopy('Partners section', {
        eyebrow: 'Small line above the section title',
        title: 'Section headline',
        intro: 'First paragraph on the partners card',
        offer: 'Second paragraph on the partners card',
        seal: 'First word in the Founding Partner seal',
        sealSecond: 'Second word in the Founding Partner seal',
        sealText: 'Explanation below the Founding Partner seal',
        button: 'Button that opens the partnership form',
      }),
      nextStep: pageCopy('Next steps at the bottom', {
        title: 'Heading above the next-step doors',
      }),
      shortcuts: pageCopy('Section shortcuts bar', {
        name: 'Shortcut to Our name',
        believe: 'Shortcut to What we believe',
        create: 'Shortcut to CREATE',
        apart: 'Shortcut to Nine things',
        founder: 'Shortcut to Founder',
        familycoachmd: 'Shortcut to FamilyCoachMD',
        partners: 'Shortcut to Partners',
        visit: 'Shortcut to Contact',
      }),
    }, { label: 'Other headings & sections on Who we are' }),
    seo: pageSeo(),
  },
});

const siteSingleton = singleton({
  label: 'Whole site',
  path: 'content/site',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/',
      'Settings that appear on every page: main tagline, top announcement bar, logos & link preview image, social links, header buttons, contact email and footer.',
      'Open live Home page ↗',
    ),
    tagline: text('Main tagline', { max: 70, hint: 'Shown under the site name on Home, on Who we are, in the footer, and in link previews.' }),
    ticker: fields.object(
      {
        golf: text('Announcement 1', { max: 60, hint: 'First message in the moving bar at the top of every page.' }),
        afterSchool: text('Announcement 2', { max: 60, hint: 'Second message in the moving bar.' }),
        microschool: text('Announcement 3', { max: 60, hint: 'Third message in the moving bar.' }),
      },
      { label: 'Top announcement bar (text)' },
    ),
    tickerLinks: fields.object({
      golf: fields.text({ label: 'Link for announcement 1', description: 'A site path such as /enrichment/#golf or a full https:// address.' }),
      afterSchool: fields.text({ label: 'Link for announcement 2', description: 'A site path or full https:// address.' }),
      microschool: fields.text({ label: 'Link for announcement 3', description: 'A site path or full https:// address.' }),
    }, { label: 'Top announcement bar (links)' }),
    brand: fields.object({
      mark: artwork('Entrepreneurs at Play logo', 'Header, footer, loading screen and 404 page. Use a square transparent image.', '/logo/arch-sun-bricks.svg'),
      familyMark: artwork('FamilyCoachMD logo', 'Logo beside the FamilyCoachMD section on Who we are. Use a wide transparent image.', '/logo/familycoachmd-logo.svg'),
      favicon: artwork('Browser tab icon', 'Shown in browser tabs and bookmarks. Use a square image.', '/favicon.svg'),
      touchIcon: artwork('Phone home screen icon', 'Shown when someone saves the website to a phone home screen. Use a square image.', '/apple-touch-icon.png'),
      shareImage: artwork('Link preview image', 'Shown when someone shares the website link on WhatsApp, social media or email (1200 × 630 works best).', '/ep-social-preview-new.jpg'),
      shareAlt: text('Link preview image description', { max: 150 }),
      drawings: fields.object(Object.fromEntries(Object.entries(DRAWINGS).map(([id, label]) => [
        id, artwork(label, 'Replaces this built-in drawing everywhere it is used on the site.', '/illustrations/' + id + '.svg'),
      ])), { label: 'Shared drawings & icons (optional replacements)', description: 'Replace any built-in drawing everywhere it appears. Leave empty to keep the original.' }),
    }, { label: 'Logos, browser icons & link preview image' }),
    socials: fields.object(
      {
        instagram: link('Instagram link', 'Leave empty until live — the site shows “Coming soon”.'),
        facebook: link('Facebook link', 'Leave empty until live — the site shows “Coming soon”.'),
        substack: link('Substack link'),
      },
      { label: 'Social media links', description: 'Shown in the footer, contact section, and near the founder bio.' },
    ),
    headerCta: fields.object(
      {
        home: text('Button on Home', { max: 24 }),
        enrichment: text('Button on Enrichment', { max: 24 }),
        summer: text('Button on Summer', { max: 24 }),
        microschool: text('Button on Microschool', { max: 24 }),
        about: text('Button on Who we are', { max: 24 }),
      },
      { label: 'Top-right green button (text)', description: 'The green button in the header (and floating button on phones).' },
    ),
    headerProgram: fields.object(Object.fromEntries(
      ['home', 'enrichment', 'summer', 'microschool', 'about'].map((key) => [
        key, fields.select({ label: key[0].toUpperCase() + key.slice(1), options: REQUEST_PROGRAMS, defaultValue: key === 'about' ? 'general' : key === 'home' || key === 'enrichment' ? 'golf' : key }),
      ]),
    ), { label: 'Top-right green button (which program it selects)' }),
    settings: fields.object({
      email: fields.text({ label: 'Public contact email', description: 'Shown in the footer and contact areas. Form requests also go here.', validation: { isRequired: true, pattern: { regex: /^[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i, message: 'Enter an email address.' } } }),
      openingDate: text('Microschool opening date', { max: 45, hint: 'Shown on the Microschool timeline and intro.' }),
      copyrightYear: fields.integer({ label: 'Copyright year in the footer', defaultValue: 2026, validation: { isRequired: true, min: 2020, max: 2100 } }),
    }, { label: 'Contact email & key dates' }),
    footerLine: text('Footer line', { max: 70, hint: 'Under the logo at the bottom of every page.' }),
    navigation: pageCopy('Site name & navigation links', {
      home: 'First line of the site name',
      brandEmphasis: 'Second line of the site name',
      homeLabel: 'Home link',
      enrichment: 'Enrichment link',
      summer: 'Summer link',
      microschool: 'Microschool link',
      about: 'Who we are link',
      partners: 'Partners link',
      contact: 'Contact link',
      doorOpen: '“Open” label on program doors',
    }),
    menuCards: fields.object({
      enrichment: pageCopy('Enrichment menu card', { kicker: 'Small label', description: 'Description' }),
      summer: pageCopy('Summer menu card', { kicker: 'Small label', description: 'Description' }),
      microschool: pageCopy('Microschool menu card', { kicker: 'Small label', description: 'Description' }),
      about: pageCopy('Who we are menu card', { kicker: 'Small label', description: 'Description' }),
    }, { label: 'Cards in the mobile menu' }),
    copy: fields.object({
      footer: pageCopy('Footer details', {
        city: 'Location above the social links',
        programLine: 'Program line under the site name',
      }),
      form: pageCopy('Contact form labels and instructions', {
        emailNote: 'Instruction above the email address',
        prepare: 'Instruction at the end of the opening paragraph',
        emailHelp: 'Instruction under the send button',
        copyRequest: 'Button to copy the request',
        submit: 'Button that opens the visitor’s email app',
        programHint: 'Instruction before the visitor selects a program',
        childAge: 'Age field label',
        copyAddress: 'Button to copy the email address',
        email: 'Email field label',
        message: 'Message field label',
        optional: 'Indicator next to the message field',
        selectAge: 'Placeholder in the age dropdown',
        otherAge: 'Other age choice',
        topic: 'Legend on Who we are',
        program: 'Legend on program pages',
        moreTopics: 'Expand choices on Who we are',
        morePrograms: 'Expand choices on program pages',
        yourName: 'Name field on Who we are',
        parentName: 'Name field on program pages',
        selectProgram: 'Default choice in the program picker',
        summaryPrefix: 'Label before the selected program',
        copied: 'Message after copying the request',
        copyFallback: 'Message when clipboard access fails',
        emailOpened: 'Message after opening the visitor’s email app',
        ageRestriction: 'Age restriction message. Keep {min} and {max}.',
      }),
      formChoices: pageCopy('Program choices in the contact form', {
        summer: 'Summer',
        summerNote: 'Summer note',
        summerEmail: 'Summer email subject',
        microschool: 'Microschool',
        microschoolNote: 'Microschool note',
        microschoolEmail: 'Microschool email subject',
        hatch: 'Hatch',
        hatchNote: 'Hatch note',
        generalHeading: 'General heading',
        general: 'General',
        generalNote: 'General note',
        partner: 'Partner',
        partnerNote: 'Partner note',
      }),
      menu: pageCopy('Mobile menu & accessibility labels', {
        explore: 'Heading above the four cards on the mobile menu',
        onPage: 'Heading above page shortcuts in the mobile menu',
        more: 'Heading above the extra links in the mobile menu',
        socialPending: 'Label for social links without a web address',
        toggle: 'Button label to open the menu',
        close: 'Button label to close the menu',
        announcements: 'Label for the announcement bar',
        skip: 'Screen-reader shortcut at the start of each page',
      }),
      missing: pageCopy('Page not found (404)', {
        tab: 'Browser tab title',
        title: 'Main headline',
        intro: 'Text that explains the missing page',
        home: 'Link back to Home',
        enrichment: 'Link to Enrichment',
      }),
    }, { label: 'Advanced: Contact form labels, footer & 404 page' }),
  },
});

const themeSingleton = singleton({
  label: 'Colors',
  path: 'content/theme',
  format: { data: 'json' },
  schema: {
    editorGuide: pageGuide(
      '/#programs',
      'Pick the colors of the three program doors (also used on menus and page top cards) and the background color across the whole site.',
      'Open the three doors on Home ↗',
    ),
    doors: fields.object(
      {
        enrichment: doorColor('Enrichment color', 'Sand'),
        summer: doorColor('Summer color', 'Mist'),
        microschool: doorColor('Microschool color', 'Sage'),
      },
      { label: 'Program colors', description: 'Used on the home doors, mobile menu, program page top cards, and next-step doors.' },
    ),
    background: fields.select({
      label: 'Page background',
      description: 'The subtle notebook grid always stays.',
      options: [
        { label: 'White (current look)', value: 'White' },
        { label: 'Milk (almost white)', value: 'Milk' },
        { label: 'Linen (warm off-white)', value: 'Linen' },
        { label: 'Cream (original warmer look)', value: 'Cream' },
      ],
      defaultValue: 'White',
    }),
  },
});

const singletons = {
  home: homeSingleton,
  enrichment: enrichmentSingleton,
  summer: summerSingleton,
  microschool: microschoolSingleton,
  about: aboutSingleton,
  site: siteSingleton,
  theme: themeSingleton,
};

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
  singletons: Object.fromEntries(Object.entries(singletons).map(([key, entry]) => [
    key, { ...entry, schema: visualGuide(entry.schema, key) },
  ])),
} as any);
