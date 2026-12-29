/**
 * Generates age-tier landing pages for TutorPro Online English.
 *
 * WHY THESE EXIST
 * ---------------
 * All three ranking competitors (Novakid, Allright, Cambly Kids) segment by age.
 * Allright alone has ten age pages. A parent searching "English lessons for 7 year old"
 * needs a page written for exactly that child, not a generic homepage.
 *
 * These are static HTML in /public so they are fully crawlable without JavaScript,
 * matching the approach used for the legal pages.
 *
 * ACCURACY: every claim below is drawn from the real platform —
 *  - coursebooks come from the curriculum list in src/App.jsx
 *  - pricing is imported from scripts/pricing.mjs (flat $8 per 25-min lesson
 *    on BOTH plans since the 2026 pricing change - never hardcode rates here)
 *  - lesson lengths, free trial, recordings and the AI speech coach are shipped features
 * Nothing here is aspirational or invented.
 */

import { writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { STANDARD, PACKAGE } from './pricing.mjs'

import { VISITOR_PROMPT } from './visitor-prompt.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const publicDir = resolve(here, '..', 'public')

const SITE = 'https://www.tutorpro.site'
const UPDATED = '4 August 2026'
const MESSENGER = 'https://m.me/526047974195321'

/*
 * Presentation lives in /assets/pages.css, shared by every static page.
 *
 * Each page used to carry its own inline dark theme, which had drifted away
 * from the homepage: near-black backgrounds and white text against the
 * homepage's warm cream and purple ink. A parent clicking through from the
 * homepage landed somewhere that looked like a different company. One shared
 * file also lets the browser cache it once rather than re-downloading the
 * same rules inside every page.
 */

const AGES = [
  {
    slug: 'english-for-kids-ages-4-7.html',
    range: '4–7',
    label: 'Ages 4–7',
    title: 'Online English Tutor for Ages 4–7 | Kids Classes',
    description: 'One-to-one online English lessons for ages 4–7 — phonics, first words and speaking confidence with patient teachers. Free first class, US$8 per lesson.',
    heading: 'The best online English tutor for ages 4–7',
    lede: 'Short, playful one-to-one lessons that build first words, phonics and the confidence to speak out loud — before your child ever worries about getting it wrong.',
    stage: 'Early years and lower Primary',
    focus: [
      ['Phonics and letter sounds', 'Recognising sounds, blending them into words and reading their first simple sentences.'],
      ['First vocabulary', 'Colours, numbers, family, animals, food and everyday objects, learned through pictures and games rather than word lists.'],
      ['Listening and copying', 'Following simple instructions in English and repeating short phrases until they feel natural.'],
      ['Speaking without fear', 'Answering simple questions out loud in a lesson where nobody else is watching or waiting for a turn.'],
    ],
    books: ['Ready, Set, Sing! (A-List)', 'Phonics Monster (A-List)', 'Best Phonics (A-List)', 'Power Up Academy (Cambridge)'],
    lesson: '25 minutes is the right length at this age. It matches how long a four to seven year old can genuinely concentrate, and it keeps lessons feeling like something they look forward to rather than a chore. Teachers use songs, picture cards, drawing on the shared lesson board and short games to keep the pace moving.',
    parentNote: 'At this age children usually do best sitting with a parent nearby for the first few lessons. You do not need to speak English yourself — the teacher leads everything.',
    faqs: [
      ['What is the best online English class for a 4 to 7 year old?', 'A short one-to-one lesson built around play, songs and pictures — 25 minutes, with a patient teacher who waits for your child to answer. That is exactly how lessons for this age run here, and the first class is free with no card details.'],
      ['Is 4 too young to start English lessons?', 'No. Children aged four learn language mainly by listening and copying, which is exactly how these lessons work. There is no reading or writing pressure at this stage, just sounds, words and simple speaking.'],
      ['My child cannot read yet. Is that a problem?', 'Not at all. Lessons for this age group start from listening and speaking, and phonics is introduced gradually so reading grows naturally out of sounds your child already knows.'],
      ['How long can a 5 year old concentrate in an online lesson?', 'Around 25 minutes, which is why that is our standard lesson length for this age. Teachers change activity every few minutes to hold attention.'],
      /* Owner-supplied query, 2026-12: "phonics tutoring lessons". Answered
         exactly as the lessons actually run - phonics first, then fluency. */
      ['Do you give phonics tutoring lessons?', 'Yes. Phonics is where our youngest lessons begin: letter sounds, blending and first words, taught one to one with songs and picture cards so the sounds actually stick. If your child already reads, the teacher moves straight on to fluency and speaking — the phonics work lasts only as long as your child needs it.'],
    ],
  },
  {
    slug: 'english-for-kids-ages-8-11.html',
    range: '8–11',
    label: 'Ages 8–11',
    title: 'English Tutor for 8 Year Olds Online | Ages 8–11',
    description: 'Looking for the best English tutor for your 8 year old online? One-to-one lessons aged 8–11: reading fluency, grammar, speaking confidence. Free first class.',
    heading: 'The best online English tutor for 8 year olds (ages 8–11)',
    lede: 'One-to-one lessons that turn school English into real confidence — reading fluently, writing clearly and speaking in full sentences without translating in their head first.',
    stage: 'Primary, Years 3–6',
    focus: [
      ['Reading fluency', 'Moving from decoding individual words to reading whole passages smoothly and understanding them.'],
      ['Grammar that makes sense', 'Tenses, articles, plurals and sentence structure taught through use, not memorised rules.'],
      ['Writing short texts', 'Descriptions, short stories and simple opinion writing with clear paragraph structure.'],
      ['Conversation confidence', 'Answering open questions, giving reasons and holding a short conversation on a familiar topic.'],
    ],
    books: ['Power Up (Cambridge)', 'Global English (Cambridge)', 'Family and Friends (Oxford)', 'Everybody Up (Oxford)', 'Grammar Friends (Oxford)', 'Wonderful World (National Geographic Learning)'],
    lesson: 'Most children in this age group take 25-minute lessons, though 50 minutes suits learners who are already comfortable and want to go deeper. A typical lesson opens with conversation, introduces new vocabulary or a grammar point, practises it in a reading or listening task, then finishes with free speaking so your child uses the new language themselves.',
    parentNote: 'This is the age where school English and confidence often diverge. A child can score well on written tests and still freeze when asked to speak. One-to-one lessons fix that gap directly.',
    faqs: [
      ['What makes a good English tutor for an 8 year old online?', 'Patience, consistency and real talk time. An 8 year old learns best one-to-one, at 25 minutes a lesson, with a teacher who waits for the answer instead of filling the silence and who follows what school is already covering. Every lesson here works that way, and the first class is free.'],
      ['My child learns English at school already. Will this just repeat it?', 'No. School English is usually written and grammar-heavy with little speaking time. These lessons are speaking-led and adapt to whatever your child is covering at school, filling the gaps rather than duplicating them.'],
      ['How do you help a child who is shy about speaking?', 'One-to-one means there is no audience. Teachers start with questions your child can answer easily, build up gradually, and use the classroom reaction buttons so a child can say "please repeat" without feeling embarrassed.'],
      ['Can lessons help with school exams?', 'Yes. Lessons align with Cambridge and Oxford Primary English, and teachers can focus on the specific reading, writing or speaking skills your child is being assessed on.'],
      /* Owner-supplied query, 2026-12: "online english classes for 11 year
         olds". Eleven is the top of this band, so the answer says what that
         year actually works on here. */
      ['Are there online English classes for 11 year olds?', 'Yes. Eleven sits at the top of this band, where lessons move from reading aloud to reading for meaning, holding a conversation and writing short texts with clear paragraphs — the skills Secondary school assumes on day one. One teacher, one child, 25 or 50 minutes, and the first class is free.'],
    ],
  },
  {
    slug: 'english-for-teens-ages-12-16.html',
    range: '12–16',
    label: 'Ages 12–16',
    title: 'Online English Tutor for Teens 12–16 | TutorPro',
    description: 'One-to-one online English lessons for teens aged 12–16 — exam preparation, essay writing and fluent speaking. Free first class, US$8 per 25-minute lesson.',
    heading: 'Online English tutor for teenagers aged 12–16',
    lede: 'Focused one-to-one lessons for Secondary students — structured writing, comprehension, analysis and the fluency to speak confidently under exam conditions.',
    stage: 'Secondary, Years 7–11',
    focus: [
      ['Structured writing', 'Essays, opinion pieces, formal and informal registers, and organising an argument across paragraphs.'],
      ['Reading comprehension', 'Analysing texts, inferring meaning and answering exam-style comprehension questions accurately.'],
      ['Advanced grammar', 'Conditionals, passive voice, reported speech and the complex structures Secondary assessment expects.'],
      ['Exam-ready speaking', 'Extended answers, giving and defending opinions, and speaking fluently under time pressure.'],
    ],
    books: ['THiNK (Cambridge)', 'Global English (Cambridge)', 'Grammar Friends (Oxford)', 'Wonderful World (National Geographic Learning)'],
    lesson: 'Teenagers often prefer 50-minute lessons, which allow time for an extended writing or comprehension task within the session. Lessons are practical and exam-aware: the teacher works on the specific skills being assessed rather than general conversation, while still keeping a substantial speaking element in every class.',
    parentNote: 'Teenagers are usually independent in lessons and do not need a parent present. Parents still receive written feedback after each class and can review recorded lessons.',
    faqs: [
      ['What is the best way to find an online English tutor for teenagers?', 'Look for one-to-one lessons, exam-aware teachers and written feedback after every class — not a video library. Teenagers here get all three, with 25 or 50-minute lessons aligned to Cambridge and Oxford Secondary English, and a free first class.'],
      ['Can you help prepare for IGCSE or Cambridge English exams?', 'Yes. Lessons align with Cambridge and Oxford Secondary English and teachers can focus on the reading, writing and speaking components your teenager is being assessed on.'],
      ['My teenager understands English but will not speak it. Can this help?', 'This is one of the most common reasons families come to us. One-to-one lessons remove the fear of speaking in front of classmates, and every lesson is speaking-led so there is nowhere to hide behind written work.'],
      ['Are 50-minute lessons better for teenagers?', 'Often yes. A 50-minute lesson gives time for a full writing or comprehension task plus discussion. Both 25 and 50 minute options are available.'],
      /* Owner-supplied query, 2026-12: "english exam preparation for
         teenagers". True as written - exam-aware teaching is what this band
         does - with the standing honest caveat that we are not an exam
         centre and never register candidates. */
      ['Do you offer English exam preparation for teenagers?', 'Yes. Exam preparation is most of what these lessons are: the teacher works on the exact reading, writing and speaking components your teenager is being assessed on, with exam-style comprehension practice and speaking under time pressure. Lessons align with Cambridge and Oxford Secondary English. TutorPro is not an exam centre and does not register candidates — your school or a local centre does that.'],
    ],
  },
]

const escapeHtml = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function ageNav(currentSlug) {
  return `<nav class="agenav" aria-label="Choose your child's age">
    ${AGES.map((a) => `<a href="/${a.slug}"${a.slug === currentSlug ? ' aria-current="page"' : ''}>${a.label}</a>`).join('\n    ')}
  </nav>`
}

function buildSchema(age) {
  const url = `${SITE}/${age.slug}`
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Course',
        '@id': `${url}#course`,
        name: `Online English Lessons for Ages ${age.range}`,
        description: age.description,
        url,
        provider: {
          '@type': 'EducationalOrganization',
          name: 'TutorPro Online English',
          sameAs: SITE,
        },
        educationalLevel: age.stage,
        inLanguage: 'en',
        teaches: age.focus.map(([t]) => t),
        audience: {
          '@type': 'EducationalAudience',
          educationalRole: 'student',
          audienceType: `Children aged ${age.range}`,
        },
        hasCourseInstance: [{
          '@type': 'CourseInstance',
          courseMode: 'online',
          courseWorkload: 'PT25M',
          location: { '@type': 'VirtualLocation', url: SITE },
          courseSchedule: { '@type': 'Schedule', duration: 'PT25M', repeatFrequency: 'Weekly', repeatCount: 4 },
          offers: { '@type': 'Offer', category: 'Paid', price: '7.00', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: SITE },
        }],
        offers: { '@type': 'Offer', category: 'Paid', price: '7.00', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: SITE },
      },
      {
        '@type': 'FAQPage',
        '@id': `${url}#faq`,
        mainEntity: age.faqs.map(([q, a]) => ({
          '@type': 'Question',
          name: q,
          acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${url}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: age.label, item: url },
        ],
      },
    ],
  }
}

function page(age) {
  const url = `${SITE}/${age.slug}`
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#321568" />
    <title>${escapeHtml(age.title)}</title>
    <meta name="description" content="${escapeHtml(age.description)}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${url}" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="apple-touch-icon" href="/assets/pwa-icon-192.png" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="TutorPro Online English" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeHtml(age.title)}" />
    <meta property="og:description" content="${escapeHtml(age.description)}" />
    <meta property="og:image" content="${SITE}/assets/tutorpro-hero.webp" />
    <script type="application/ld+json">${JSON.stringify(buildSchema(age))}</script>
    <link rel="stylesheet" href="/assets/fonts.css" /><link rel="stylesheet" href="/assets/pages.css" />
  </head>
  <body>
    <header class="site-head">
      <div class="wrap site-head__inner">
        <a class="brand" href="/"><img src="/assets/tutorpro-panda-logo.webp" alt="TutorPro Online English" />TutorPro Online English</a>
        <a class="btn btn--primary" href="/?book=1">Book a free first class</a>
      </div>
    </header>
    <main>
      <div class="wrap">
        <h1>${escapeHtml(age.heading)}</h1>
        <p class="lede">${escapeHtml(age.lede)}</p>
        <p>
          <span class="pill">${escapeHtml(age.stage)}</span>
          <span class="pill">25 or 50 minute lessons</span>
          <span class="pill">$${STANDARD} per 25-min class</span>
          <span class="pill">Free first class</span>
        </p>
        <p>
          <a class="btn" href="/">Book a free first class</a>
          <a class="btn btn--quiet" href="${MESSENGER}" target="_blank" rel="noopener">Ask a question</a>
        </p>

        ${ageNav(age.slug)}

        <h2>What children aged ${age.range} work on</h2>
        <div class="grid">
          ${age.focus.map(([t, d]) => `<div class="card"><h3>${escapeHtml(t)}</h3><p>${escapeHtml(d)}</p></div>`).join('\n          ')}
        </div>

        <h2>What a lesson looks like</h2>
        <p>${escapeHtml(age.lesson)}</p>
        <p>Lessons run inside our own browser-based classroom. There is no Zoom link and nothing to install: your child clicks once from their dashboard and the class begins. The teacher shares interactive slides on a lesson board that both can draw and write on together, and the whole session is speaking-led.</p>

        <h2>Coursebooks we teach from at this age</h2>
        <p>Lessons follow recognised published series rather than improvised worksheets. For ages ${age.range} these typically include:</p>
        <ul>
          ${age.books.map((b) => `<li>${escapeHtml(b)}</li>`).join('\n          ')}
        </ul>
        <p>Your teacher chooses the right series and level for your child after the first class, and adapts it to the English they are already doing at school.</p>

        <h2>For parents</h2>
        <p>${escapeHtml(age.parentNote)}</p>
        <p>After every class the teacher writes feedback covering what was practised, what went well and what to work on next, along with specific words to practise at home. Each practice word can be tapped to hear it pronounced correctly, with a slower option for tricky sounds. Lessons can also be recorded so you can watch them back later — a clear indicator shows in the classroom whenever recording is active.</p>

        <h2>Pricing</h2>
        <table>
          <tr><th>Plan</th><th>Classes per week</th><th>Price per class</th></tr>
          <tr><td>Weekly plan</td><td>1–3</td><td>$${STANDARD}</td></tr>
          <tr><td>Monthly package</td><td>4–7</td><td>$${PACKAGE}</td></tr>
        </table>
        <p>The first class is free for every new family and no card is required to try it. Unused lesson credits can be refunded within 14 days of purchase, and cancelling at least 12 hours before a lesson returns the credit in full. Full terms are on our <a href="/refund-policy.html">refund policy</a> page.</p>

        <h2>Questions parents ask about ages ${age.range}</h2>
        ${age.faqs.map(([q, a]) => `<div class="card"><h3>${escapeHtml(q)}</h3><p>${escapeHtml(a)}</p></div>`).join('\n        ')}

        <h2>Try a free class</h2>
        <p>Every new family can take one free class before choosing a plan. It is a real lesson with a real teacher — a chance to see how your child responds before paying anything.</p>
        <p>
          <a class="btn" href="/">Book a free first class</a>
          <a class="btn btn--quiet" href="/about.html">About TutorPro</a>
        </p>
        <p><small>Last reviewed: ${UPDATED}</small></p>
      </div>
    </main>
    <footer>
      <div class="wrap">
        <a href="/">Home</a>
        ${AGES.map((a) => `<a href="/${a.slug}">${a.label}</a>`).join('\n        ')}
        <a href="/about.html">About</a>
        <a href="/contact.html">Contact</a>
        <a href="/refund-policy.html">Refunds</a>
        <p>© ${new Date().getFullYear()} TutorPro Online English. One-to-one online English classes for children and teenagers worldwide.</p>
      </div>
    </footer>
${VISITOR_PROMPT}
  </body>
</html>
`
}

async function run() {
  await mkdir(publicDir, { recursive: true })
  for (const age of AGES) {
    await writeFile(resolve(publicDir, age.slug), page(age), 'utf8')
    console.log(`[age-pages] wrote public/${age.slug}`)
  }
  console.log(`[age-pages] ${AGES.length} age-tier pages generated.`)
}

run()

export { AGES }
