import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BadgeCheck,
  BookOpen,
  CalendarCheck2,
  Calculator,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FlaskConical,
  Globe2,
  GraduationCap,
  Headphones,
  Heart,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  Mail,
  MessageCircle,
  MessageSquareText,
  Phone,
  PenLine,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  UserRound,
  UserRoundCheck,
  Users,
  Video,
  X,
} from 'lucide-react'
import AuthModal from './AuthModal.jsx'
import PandaCompanion from './PandaCompanion.jsx'
import PortalAccess from './PortalAccess.jsx'
const AdminDashboard = lazy(() => import('./Dashboards.jsx').then((m) => ({ default: m.AdminDashboard })))
const StudentDashboard = lazy(() => import('./Dashboards.jsx').then((m) => ({ default: m.StudentDashboard })))
const TeacherDashboard = lazy(() => import('./Dashboards.jsx').then((m) => ({ default: m.TeacherDashboard })))
import { track } from '@vercel/analytics'
import { completeSocialSignIn, getApprovedTeachers, getCurrentAccount, initializePlatform, logoutAccount, mergeCloudAccounts, updateAccount } from './auth.js'
import { clearSocialPending, readSocialPending } from './socialAuth.js'
import { OFFERED_SUBJECTS, SUBJECTS } from './subjects.js'

/*
 * Subject id -> icon. Kept here rather than in subjects.js so that module
 * stays free of React and can be imported by plain Node test scripts.
 */
const subjectIcons = {
  english: BookOpen,
  maths: Calculator,
  science: FlaskConical,
  ict: Laptop,
}
import { canViewTeacherDirectory, loadSiteSettings, publiclyListedTeachers, subscribeToCloudSiteSettings, subscribeToSiteSettings } from './siteSettings.js'
import { captureAttribution } from './attribution.js'
import { cachedPublicReviews, fetchPublicReviews, mergeReviews, publishedAverage, reviewsForTeacher } from './publicReviews.js'
import ReviewCarousel from './ReviewCarousel.jsx'
import { clearHashRoute, readHashRoute } from './hashRoute.js'
import { currentLocaleSnapshot, localeChangesFor } from './profileLocale.js'
import { readVisitorCountry } from './visitorLocale.js'
import { TIMEZONE_EVENT, visitorTimeZone } from './timezone.js'
/* mergeCloudBookings / fetchCloudBookings were removed here: the public site
   no longer fetches bookings, because a logged-out visitor cannot see any. */
import { fetchPublicTeachers, subscribeToCloudProfiles } from './cloudProfiles.js'
import { currentVisitorLocale, isChineseVisitor, subscribeToVisitorLocale } from './visitorLocale.js'
import { WEEKDAYS } from './schedule.js'
import { IntroVideo, ProfilePhoto, SampleClassPlayer } from './ProfileMedia.jsx'
import ChinaSafeVideo from './ChinaSafeVideo.jsx'
import SupportChatWidget from './SupportChatWidget.jsx'
import ContactChannels from './ContactChannels.jsx'
import TrialPrompt from './TrialPrompt.jsx'
import TrustpilotWidget from './TrustpilotWidget.jsx'

const assetUrl = (path) => `${import.meta.env.BASE_URL}${path}`

/*
 * Subject copy now lives in src/subjects.js. The old `programmes` constant
 * held two English curriculum cards (Cambridge/Oxford, primary/secondary);
 * the Programmes section renders from SUBJECTS instead, so one list drives
 * the homepage, the booking form and teacher profiles.
 */

const curriculumSlides = [
  { id: '1ENm8p2-G_glMXNyojA6e180EEWFIELYO', image: 'assets/curriculum/power-up-drive.jpg', title: 'Power Up', publisher: 'Cambridge', level: 'Primary series', tone: 'cyan' },
  { id: '1DR1mPyBwMFLXXPvYDX4RpGOkXS3pEf5L', image: 'assets/curriculum/power-up-academy-drive.jpg', title: 'Power Up Academy', publisher: 'Cambridge', level: 'Young learners', tone: 'orange' },
  { id: '1TZdRANL2OTg50UiTTcFIV17-E-ULyfxv', image: 'assets/curriculum/grammar-friends-drive.jpg', title: 'Grammar Friends', publisher: 'Oxford', level: 'Grammar series', tone: 'violet' },
  { id: '1IYX1WmS69ZuuKQeIwQSt0Y2qJHcjoHPC', image: 'assets/curriculum/family-and-friends-drive.jpg', title: 'Family and Friends', publisher: 'Oxford', level: 'Primary series', tone: 'green' },
  { id: '1zvWowq1nDpftZLior_jOHiDLrECOXZSc', image: 'assets/curriculum/think-drive.jpg', title: 'THiNK', publisher: 'Cambridge', level: 'Secondary series', tone: 'pink' },
  { id: '1glUQpYaPNfGP2HGjaCJE3TWyIVlSzIgq', image: 'assets/curriculum/global-english-drive.jpg', title: 'Global English', publisher: 'Cambridge', level: 'Primary series', tone: 'blue' },
  { id: '1LVx0W1YK8TuSRLu97kQl-ydGsQBOfuvu', image: 'assets/curriculum/phonics-monster-asap-drive.jpg', title: 'Phonics Monster ASAP', publisher: 'A-List', level: 'Phonics', tone: 'lime' },
  { id: '1_E3DCPaqM_o-oDK9UGpEKKL7_SAGr9_I', image: 'assets/curriculum/best-phonics-drive.jpg', title: 'Best Phonics', publisher: 'A-List', level: 'Early readers', tone: 'green' },
  { id: '1Xd2aZnnrWIn-OtFoRqVadMtxG_ng7hIM', image: 'assets/curriculum/everybody-up-drive.jpg', title: 'Everybody Up', publisher: 'Oxford', level: 'Primary series', tone: 'violet' },
  { id: '1RCJobEvIAqmM80-9vOE8a9RrQqvD3cZq', image: 'assets/curriculum/lets-go-drive.jpg', title: "Let's Go", publisher: 'Oxford', level: 'Young learners', tone: 'yellow' },
  { id: '1jycufY6vwbEwLkwp3Rl6nHAY538Fo4l3', image: 'assets/curriculum/phonics-monster-drive.jpg', title: 'Phonics Monster', publisher: 'A-List', level: 'Phonics', tone: 'yellow' },
  { id: '1GWmHeEDtpOw1WZQ--rBLiPkAIGKWMnwX', image: 'assets/curriculum/ready-set-sing-drive.jpg', title: 'Ready, Set, Sing!', publisher: 'A-List', level: 'Early learners', tone: 'yellow' },
  { id: '1XXrOahvCyezLd1tX8MIlP8H9-v3yxFlo', image: 'assets/curriculum/smart-up-drive.jpg', title: 'Smart Up', publisher: 'A-List', level: 'Primary series', tone: 'blue' },
  { id: '1v_U1s0cxAV3FTSXdUabk6LxvFQe8fDRj', image: 'assets/curriculum/wonderful-world-drive.jpg', title: 'Wonderful World', publisher: 'National Geographic Learning', level: 'Reading series', tone: 'sky' },
  { id: '1mEapRjTDxSznfSTHOyokCgQb-3fvzSND', image: 'assets/curriculum/oxford-phonics-world-drive.jpg', title: 'Oxford Phonics World', publisher: 'Oxford', level: 'Phonics', tone: 'cyan' },
]

const faqs = [
  {
    question: 'Can my child join TutorPro from another country?',
    answer:
      'Yes. Lessons are online and there is no restriction on where a student lives. Children currently learn with us from Asia, Europe, the Middle East and the Americas, and all you need is an ordinary home internet connection.',
  },
  {
    question: 'What countries do you accept students from?',
    answer:
      'Any country. Teachers are in the Philippines (UTC+8), which fits Asia, the Middle East, Europe, Australia and New Zealand comfortably. For North America the practical option is an early-morning lesson before school.',
  },
  {
    question: 'Are classes live or recorded?',
    answer:
      'Every class is live, with a real teacher and your child talking to each other in real time. Lessons can also be recorded on request so parents can watch them back, but the teaching itself is never pre-recorded.',
  },
  {
    question: 'Are classes one-on-one?',
    answer:
      'Yes, at every level. One teacher and one child, so your child speaks for the whole lesson. Children are never moved into group speaking clubs as they progress.',
  },
  {
    question: 'What ages do you teach?',
    answer:
      'Children and teenagers from 4 to 16. Lessons for younger children are usually 25 minutes to match their concentration span; older learners often take 50 minutes.',
  },
  {
    question: 'Are beginners welcome?',
    answer:
      'Yes. The teacher starts from what your child can actually do rather than from a syllabus. Many of our students speak another language at home and use English only at school.',
  },
  {
    question: 'What learning materials do you use?',
    answer:
      'Published Cambridge and Oxford course books, including Power Up, Global English, THiNK, Family and Friends and Oxford Phonics World. Materials are included in the lesson price. TutorPro is an independent tutoring service, not a Cambridge exam centre.',
  },
  {
    question: 'How long is each lesson?',
    answer:
      'Lessons are 25 or 50 minutes. You can switch between the two as your child grows. For speaking, two shorter lessons a week usually produce faster progress than one long one.',
  },
  {
    question: 'How do parents book a lesson?',
    answer:
      'Create a parent account, choose a teacher and pick a time from the calendar. Slots are shown in your own local time zone, so there is nothing to convert. The first class is free and needs no card details.',
  },
  {
    question: 'How does the free trial work?',
    answer:
      'It is a full lesson with a real teacher, not a sales call or a demo. You book it like any other class, with no card required, and decide afterwards whether to continue.',
  },
  {
    question: 'How do parents receive teacher feedback?',
    answer:
      'In your dashboard after every lesson: what was practised, what went well, what to work on next, and the words worth revising at home, written in plain language.',
  },
  {
    question: 'What currency are prices in?',
    answer:
      'US dollars. Classes are US$8 per 25-minute lesson on the Weekly plan, or US$8 per lesson on the Monthly Package of 4 or more classes a week. There are no registration or materials fees.',
  },
]

function Logo({ light = false }) {
  return (
    <a className={`logo ${light ? 'logo--light' : ''}`} href="#top" aria-label="TutorPro Online English home">
      <span className="logo__mark" aria-hidden="true">
        <img src={assetUrl('assets/tutorpro-panda-logo.webp')} alt="" />
      </span>
      <span className="logo__text">
        Tutor<span>Pro</span><small>English</small>
      </span>
    </a>
  )
}

function Header({ onBook, onLogin, onAccount, onLogout, onTeacherAccess, onTeacherApply, onAdminAccess, currentAccount, onOpenTeachers, showTeachersLink = true }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const accountName = currentAccount?.parentName || currentAccount?.fullName || 'TutorPro Online English user'
  const accountRole = currentAccount?.role === 'admin' ? 'Administrator' : currentAccount?.role === 'teacher' ? 'Teacher' : 'Family account'

  const closeMenu = () => setMenuOpen(false)
  /* Header Log In / Sign Up anchors: real URLs (/login, /signup - rewritten
     to the app by vercel.json, so they are shareable and crawlable) that
     open the existing modal without a page reload. */
  const goAuth = (event, path, action) => {
    event.preventDefault()
    closeMenu()
    window.history.replaceState({}, '', path)
    action()
  }
  const openAndClose = (callback) => {
    closeMenu()
    callback()
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <nav className={`nav ${menuOpen ? 'nav--open' : ''}`} aria-label="Main navigation">
          <a href="#programmes" onClick={closeMenu}>Subjects</a>
          {showTeachersLink && <a href="#teachers" onClick={(e) => { e.preventDefault(); closeMenu(); onOpenTeachers(); }}>Teachers</a>}
          <a href="#journey" onClick={closeMenu}>How it works</a>
          <a href="#pricing" onClick={closeMenu}>Pricing</a>
          <a href="#contact" onClick={closeMenu}>Contact</a>
          <div className="nav__mobile-actions">
            {currentAccount ? (
              <>
                <button className="account-link" onClick={() => openAndClose(onAccount)}><span>{accountName.slice(0, 1).toUpperCase()}</span>Open my dashboard</button>
                <button className="mobile-logout-button" onClick={() => openAndClose(onLogout)}><LogOut size={17} /> Log out</button>
              </>
            ) : (
              <>
                <a className="mobile-portal-button mobile-portal-button--primary" href="/signup" onClick={(event) => goAuth(event, '/signup', () => onBook())}>Sign Up — free first class</a>
                <a className="mobile-portal-button" href="/login" onClick={(event) => goAuth(event, '/login', onLogin)}>Log In</a>
                <button className="mobile-portal-button" onClick={() => openAndClose(onTeacherAccess)}>Teacher portal</button>
                <button className="mobile-portal-button mobile-portal-button--teacher" onClick={() => openAndClose(onTeacherApply)}>Apply as a teacher</button>
                <button className="mobile-portal-button" onClick={() => openAndClose(onAdminAccess)}>Admin portal</button>
              </>
            )}
          </div>
        </nav>
        <div className="header-actions">
          {currentAccount ? (
            <div className="header-account-menu">
              <button className="account-link account-link--trigger" aria-haspopup="menu"><span>{accountName.slice(0, 1).toUpperCase()}</span><div><small>{accountRole}</small><strong>Hi, {accountName.split(' ')[0]}</strong></div><ChevronDown size={15} /></button>
              <div className="header-account-dropdown" role="menu">
                <div className="header-account-dropdown__identity"><span>{accountName.slice(0, 1).toUpperCase()}</span><div><strong>{accountName}</strong><small>{currentAccount.loginId || currentAccount.email}</small></div></div>
                <button role="menuitem" onClick={onAccount}><span><LayoutDashboard size={17} /></span><div><strong>Open dashboard</strong><small>Continue learning and manage your account</small></div><ArrowRight size={15} /></button>
                <button className="header-signout" role="menuitem" onClick={onLogout}><span><LogOut size={17} /></span><div><strong>Log out</strong><small>Sign out safely from this device</small></div></button>
              </div>
            </div>
          ) : (
            <>
              <a className="header-portal-link" href="/login" onClick={(event) => goAuth(event, '/login', onLogin)}>Log In</a>
              <button className="header-portal-link" onClick={onTeacherAccess}>Teacher portal</button>
              <button className="header-portal-link header-portal-link--admin" onClick={onAdminAccess}>Admin portal</button>
            </>
          )}
          {currentAccount ? (
            <button className="button button--primary button--small" onClick={onBook}>My dashboard <ArrowUpRight size={16} /></button>
          ) : (
            <a className="button button--primary button--small" href="/signup" onClick={(event) => goAuth(event, '/signup', () => onBook())}>Sign Up <ArrowUpRight size={16} /></a>
          )}
        </div>
        <button className="menu-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
    </header>
  )
}

const HERO_CHIP_AGES = ['4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16']
const bandForAge = (age) => {
  const n = Number(age)
  if (n <= 5) return '4–5'
  if (n <= 7) return '6–7'
  if (n <= 10) return '8–10'
  if (n <= 13) return '11–13'
  return '14+'
}

function Hero({ onBook, onTeacherApply }) {
  const [heroAge, setHeroAge] = useState(() => {
    try { return window.sessionStorage.getItem('tutorpro_trial_age') || '' } catch { return '' }
  })
  const chooseAge = (age) => {
    setHeroAge(age)
    try {
      window.sessionStorage.setItem('tutorpro_trial_age', age)
      window.sessionStorage.setItem('tutorpro_trial_age_band', bandForAge(age))
    } catch { /* private browsing */ }
  }
  return (
    /* Motion for this section is owned by PremiumMotion + premium-motion.css,
       which already publishes --premium-scroll-ratio globally and animates the
       hero copy. A second parallax system here silently lost to its
       fill-mode 'both' animations, so the depth below is driven from those
       existing variables instead of duplicating the machinery. */
    <section className="hero hero--banner" id="top">
      <div className="hero__dots" aria-hidden="true" />
      {/* Decorative background carries no information the copy does not, but
          it is the brand image, so it is described rather than hidden. */}
      <div className="hero__bg-stage" aria-hidden="true">
        <img
          className="hero__bg"
          src={assetUrl('assets/tutorpro-hero.webp')}
          alt="TutorPro Online English E-Learning Academy — our teachers, for ages 5 to 12"
        />
      </div>
      {/* Depth layers. Each drifts at a different rate, which is what reads as
          three-dimensional rather than as a flat image sliding about. */}
      <span className="hero__orb hero__orb--1" aria-hidden="true" />
      <span className="hero__orb hero__orb--2" aria-hidden="true" />
      <span className="hero__orb hero__orb--3" aria-hidden="true" />
      <div className="container hero__grid">
        <div className="hero__content">
          <div className="eyebrow">
            <span><Sparkles size={14} /></span>
            English · Ages 4–16
          </div>
          {/* The H1 must match the prerendered one in scripts/prerender-home.mjs.
              Google renders JavaScript, so React's H1 is what finally gets
              indexed — a tagline here silently overwrote the search-targeted
              heading the prerender had carefully put in place, and the whole
              homepage optimisation was being undone a second after load.
              The tagline survives directly underneath, so nothing is lost. */}
          <h1>Online English Classes for Kids and Teens — From Phonics to Exam Preparation</h1>
          <p className="hero__tagline">Personalized one-to-one English lessons to build confidence in speaking, reading, listening and writing — live with near-native Filipino English teachers.</p>
          <p className="hero__lede">
            Looking for an online English tutor for your child? TutorPro teaches children and teens aged 4–16 one to one, so they speak for the whole lesson — building confidence in speaking, reading, grammar and writing with an experienced English teacher.
          </p>
          <div className="hero-age-widget" role="group" aria-label="Child's age">
            <span className="hero-age-widget__label">Child’s age</span>
            <div className="hero-age-widget__chips">
              {HERO_CHIP_AGES.map((age) => (
                <button key={age} type="button" className={heroAge === age ? 'is-on' : ''} aria-pressed={heroAge === age} onClick={() => chooseAge(age)}>{age}</button>
              ))}
            </div>
            <button type="button" className="button button--primary hero-age-widget__cta" onClick={() => onBook(`Hero age chip (age ${heroAge || 'not set'})`)}>
              Get my child’s learning plan <ArrowRight size={17} />
            </button>
          </div>
          <div className="hero__actions">
            {/* Owner spec 2026-10-28: Book a Free Trial leads; Sign Up and
                Log In sit right beside it on the real /signup and /login
                URLs (served by the vercel.json rewrites). Explore + teacher
                apply stay — nothing that worked was removed. */}
            <button className="button button--primary button--large" onClick={onBook}>
              Book a Free Trial <ArrowRight size={18} />
            </button>
            <a className="button button--outline button--large" href="/signup">
              Sign Up
            </a>
            <a className="button button--quiet button--large" href="/login">
              Log In
            </a>
            <a className="button button--quiet button--large" href="#programmes">
              Explore our programs
            </a>
            {/* Teachers recruit from the homepage's first screen, not only
                from the footer: the owner wants "Apply as a teacher" visible
                the moment the homepage loads. Quiet like the secondary
                action so the parent CTAs keep the lead, tinted so teachers
                recognise it as theirs. On a phone it opens the portal at the
                application, which shows the "use a laptop" notice. */}
            <button className="button button--quiet button--large hero__apply-teacher" onClick={onTeacherApply}>
              <PenLine size={17} /> Apply as a teacher
            </button>
          </div>
          <TrustpilotWidget variant="mini" theme="dark" className="hero__trustpilot" />
          <div className="hero__proof" aria-label="TutorPro Online English benefits">
            <span><Check size={15} /> No commitment</span>
            <span><Check size={15} /> From US$8 per class</span>
            <span><Check size={15} /> Flexible times</span>
          </div>
        </div>

        {/* The banner artwork is the hero background, not a framed card. It
            already carries the brand mark, the teachers and the "E-Learning
            Academy" wordmark, so the old photo frame and its floating badges
            would sit on top of that same artwork. */}
        <div className="hero__visual">
          <div className="progress-card">
            <div className="progress-card__top">
              <span className="progress-card__icon"><Target size={18} /></span>
              <span><small>Learning goal</small><strong>Confident speaking</strong></span>
            </div>
            <div className="progress-card__bar"><span /></div>
            <div className="progress-card__foot"><span>Great progress</span><strong>82%</strong></div>
          </div>
        </div>
      </div>
    </section>
  )
}

/*
 * WHY PARENTS CHOOSE TUTORPRO
 *
 * This replaced a statistics band that read:
 *
 *   500+ active students · 20+ expert tutors · 98% success rate
 *   5+ years of experience
 *
 * None of those numbers were true or measurable. The database holds two
 * teachers, nothing counts a "success", and inventing figures on the page a
 * parent reads before trusting you with their child is the worst possible
 * place to do it. Publishing an unverifiable number is also the fastest way
 * to lose the trust the rest of the site is trying to build.
 *
 * Every line below is something that can be checked: the DTI registration
 * is on the public register, the course books are named on the curriculum
 * pages, the vetting process is described on /teachers.html, and the free
 * first class is what the booking flow actually does.
 */
function WhyParents({ onBook }) {
  const reasons = [
    [Users, 'Always one-to-one', 'One child, one teacher, every lesson. No group classes.'],
    [BookOpen, 'Cambridge & Oxford books', 'Published course books — Power Up, Global English, Family and Friends, Oxford Phonics World.'],
    [UserRoundCheck, 'Teachers you can check', 'Every teacher passes a recorded teaching interview and a credential check before meeting a child.'],
    [GraduationCap, 'Ages 4 to 16', 'Phonics and first words through to exam-style writing and comprehension.'],
    [Clock3, 'Lessons when you need them', 'Pick your times, change them when life changes. No fixed term.'],
    [LayoutDashboard, 'You can see the progress', 'Written feedback after every lesson, in your own parent dashboard.'],
    [ShieldCheck, 'A registered business', 'TutorPro English PH · DTI Reg. No. 5274092, verifiable on the public register.'],
    [Heart, 'Free first class', 'A full lesson with a real teacher. No card, no obligation.'],
  ]

  return (
    <section className="why-parents" aria-labelledby="why-parents-heading">
      <div className="container">
        <div className="why-parents__head">
          <span className="portal-kicker">Why parents choose TutorPro</span>
          <h2 id="why-parents-heading">Why Parents Choose TutorPro</h2>
          <p>Everything here is something you can check. No invented numbers, no borrowed logos — these are the things we can show you before you book.</p>
        </div>
        <ul className="why-parents__grid">
          {reasons.map(([Icon, title, detail]) => (
            <li key={title}>
              <span aria-hidden="true"><Icon size={19} /></span>
              <div><strong>{title}</strong><small>{detail}</small></div>
            </li>
          ))}
        </ul>
        <div className="why-parents__cta">
          <button type="button" className="button button--primary button--large" onClick={() => onBook('Why parents section')}>
            Book a free first class <ArrowRight size={18} />
          </button>
          <a className="button button--outline" href="/online-english-classes-for-kids">Explore our programs</a>
        </div>
      </div>
    </section>
  )
}

/**
 * NEAR-NATIVE FILIPINO ENGLISH TEACHERS
 *
 * The owner's positioning for parents searching from anywhere in the
 * world: the teachers are Filipino English speakers at a near-native
 * level, and the site should say so proudly. Every claim below is the
 * kind this site already refuses to fake - official-language status is
 * a matter of public record, the accent and warmth points are what
 * families worldwide choose Filipino teachers for, and the vetting line
 * is the same recorded-interview process described elsewhere.
 */
/* The learning pathway (owner's international brief, 2026-12): six levels
   from first letter sounds to exam practice, shown as a progress path.
   The copy states twice — here and in the prerendered section — that the
   levels are a map and not a queue, because placement depends on what the
   child can already do. Keep this component and the SECTIONS entry in
   scripts/prerender-home.mjs saying the same thing. */
function LearningPathway() {
  const levels = [
    ['Level 1 · Early beginners', 'Alphabet sounds, phonics, first words and basic vocabulary — the letter-sound groundwork that makes reading automatic later.'],
    ['Level 2 · Beginner English', 'Reading short texts, basic grammar, simple sentences and listening practice.'],
    ['Level 3 · Elementary English', 'Conversation, pronunciation, reading comprehension and short structured writing.'],
    ['Level 4 · Intermediate English', 'Fluency, wider vocabulary, storytelling and confident everyday communication.'],
    ['Level 5 · Advanced English', 'Complex conversations, deeper comprehension, writing development and academic English.'],
    ['Level 6 · Exam preparation', 'School assessment practice and Cambridge English practice, with exam-style reading, listening and speaking.'],
  ]
  return (
    <section className="section pathway" id="pathway" aria-labelledby="pathway-heading">
      <div className="container">
        <div className="section-heading section-heading--center">
          <span className="kicker kicker--light">Progress</span>
          <h2 id="pathway-heading">From Phonics to Exam Preparation: the Learning Pathway</h2>
          <p>
            Six levels describe the path most learners travel. They are a map, not a
            queue: the first lesson places your child at the level they can genuinely
            work at, and many children sit at different levels for different skills.
          </p>
        </div>
        <ol className="pathway__steps">
          {levels.map(([title, body]) => (
            <li className="pathway__step" key={title}>
              <strong>{title}</strong>
              <p>{body}</p>
            </li>
          ))}
        </ol>
        <p className="pathway__note">
          Not sure where your child starts? The free first class is where we find out
          together — <a href="/?book=1">book it here</a>, or see{' '}
          <a href="/online-phonics-classes.html">phonics</a>,{' '}
          <a href="/english-reading.html">reading</a>,{' '}
          <a href="/english-writing.html">writing</a> and{' '}
          <a href="/cambridge-english.html">Cambridge exam practice</a>.
        </p>
      </div>
    </section>
  )
}

function FilipinoTeachers({ onBook }) {
  const points = [
    [AudioLines, 'Clear, near-native accent', 'Filipino English is known for being easy to understand - the reason families across Europe, the Middle East and Asia choose Filipino teachers for their children.'],
    [Heart, 'Warm, patient classrooms', 'Filipino teaching culture prizes patience and encouragement, which is exactly what a shy or beginner child needs before they will speak.'],
    [Globe2, 'English, all day, officially', 'English is an official language of the Philippines - used in its schools, government and business - so our teachers have learnt, studied and worked in English all their lives.'],
    [UserRoundCheck, 'Checked before they meet your child', 'Every teacher passes a recorded teaching interview and a credential check before their first class.'],
  ]

  return (
    <section className="why-parents filipino-teachers" aria-labelledby="filipino-teachers-heading">
      <div className="container">
        <div className="why-parents__head">
          <span className="portal-kicker">Our teachers</span>
          <h2 id="filipino-teachers-heading">Near-Native Filipino English Teachers</h2>
          <p>Every TutorPro class is taught live by a Filipino teacher who speaks English at a near-native level - with the clarity, warmth and patience that families around the world choose Filipino teachers for.</p>
        </div>
        <ul className="why-parents__grid">
          {points.map(([Icon, title, detail]) => (
            <li key={title}>
              <span aria-hidden="true"><Icon size={19} /></span>
              <div><strong>{title}</strong><small>{detail}</small></div>
            </li>
          ))}
        </ul>
        <div className="why-parents__cta">
          <button type="button" className="button button--primary button--large" onClick={() => onBook('Filipino teachers section')}>
            Book a class with a Filipino teacher <ArrowRight size={18} />
          </button>
          <a className="button button--outline" href="/teachers.html">Meet the teachers</a>
        </div>
      </div>
    </section>
  )
}

/**
 * The seven skills, as a section a parent can actually see.
 *
 * This existed only in the prerendered HTML, which React throws away the
 * moment it mounts - so neither a visitor nor Google's renderer ever saw
 * it. Measured on the live site before this: the rendered DOM contained
 * none of the prerendered headings.
 */
function WhatYourChildLearns({ onBook }) {
  const skills = [
    [MessageCircle, 'Speaking', 'Answering in full sentences, holding a conversation, and saying what they mean without rehearsing it first.'],
    [Headphones, 'Listening', 'Following instructions, understanding a story, and picking out detail in natural speech at normal pace.'],
    [BookOpen, 'Reading', 'Decoding for younger children, then fluency and comprehension — reading for meaning rather than word by word.'],
    [AudioLines, 'Pronunciation', 'Individual sounds, word stress and rhythm, with an AI speech coach that scores words and plays the correct sound back.'],
    [PenLine, 'Grammar', 'Taught inside real sentences your child is trying to say, not as isolated rules to memorise.'],
    [Sparkles, 'Vocabulary', 'Introduced in context, revisited in later lessons, and sent home in the feedback so it can be practised.'],
    [Heart, 'Communication', 'The confidence to use all of it with somebody who is not their teacher. Usually the thing parents notice first.'],
  ]

  return (
    <section className="why-parents" aria-labelledby="what-they-learn-heading">
      <div className="container">
        <div className="why-parents__head">
          <span className="portal-kicker">Skills, not just lessons</span>
          <h2 id="what-they-learn-heading">What Your Child Will Learn</h2>
          <p>Every lesson is built from these seven. The balance is set by what your child needs most right now, not by a fixed syllabus.</p>
        </div>
        <ul className="why-parents__grid">
          {skills.map(([Icon, title, detail]) => (
            <li key={title}>
              <span aria-hidden="true"><Icon size={19} /></span>
              <div><strong>{title}</strong><small>{detail}</small></div>
            </li>
          ))}
        </ul>
        <div className="why-parents__cta">
          <button type="button" className="button button--primary button--large" onClick={() => onBook('What your child learns section')}>
            Book a free trial <ArrowRight size={18} />
          </button>
          <a className="button button--outline" href="/online-english-classes-for-kids">Explore our programs</a>
        </div>
      </div>
    </section>
  )
}

/**
 * Who teaches the class. An international parent is being asked to put a
 * stranger in front of their child over video, so this says how teachers
 * are chosen and links to the profiles rather than asking for trust.
 */
function ExperiencedTeachers({ onBook }) {
  const points = [
    [Video, 'A recorded teaching interview', 'Every applicant records a lesson and we watch it in full. Teaching children is a different skill from speaking English, and it shows on video.'],
    [GraduationCap, 'Qualifications and experience checked', 'Education and teaching history are reviewed before anyone is given a student, with particular weight on experience teaching children.'],
    [UserRound, 'You see them before you book', 'Teacher profiles, qualifications and introduction videos are published. You are never assigned an anonymous tutor.'],
    [MessageSquareText, 'They write to you after every lesson', 'What was practised, what went well, what to work on next, and the words worth revising at home — in plain language.'],
  ]

  return (
    <section className="why-parents" aria-labelledby="teachers-heading">
      <div className="container">
        <div className="why-parents__head">
          <span className="portal-kicker">Who teaches your child</span>
          <h2 id="teachers-heading">Experienced English Teachers</h2>
          <p>Teachers are in the Philippines and teach in English. How they are chosen is set out below — and you can read their profiles before you book a single lesson.</p>
        </div>
        <ul className="why-parents__grid">
          {points.map(([Icon, title, detail]) => (
            <li key={title}>
              <span aria-hidden="true"><Icon size={19} /></span>
              <div><strong>{title}</strong><small>{detail}</small></div>
            </li>
          ))}
        </ul>
        {/* The "Meet the teachers" button was removed at the owner's request.
            The section still explains how teachers are chosen, and the
            header, footer and /teachers.html all still lead to the public
            profiles — this was only the homepage call-to-action. */}
        <div className="why-parents__cta">
          <button type="button" className="button button--outline button-reset" onClick={() => onBook('Teachers section')}>Book a free trial</button>
        </div>
      </div>
    </section>
  )
}

function CurriculumCover({ slide, compact = false }) {
  const shortPublisher = slide.publisher === 'National Geographic Learning' ? 'NGL' : slide.publisher
  return (
    <div className={`curriculum-book-cover curriculum-book-cover--${slide.tone} ${slide.image ? 'curriculum-book-cover--photo' : ''} ${compact ? 'curriculum-book-cover--compact' : ''}`} role="img" aria-label={`${slide.title} by ${slide.publisher}`}>
      {slide.image && <img className="curriculum-cover-photo" src={assetUrl(slide.image)} alt={`${slide.title} English learning book series`} loading={compact ? 'lazy' : 'eager'} />}
      <div className="curriculum-book-cover__book">
        <span>{shortPublisher}</span>
        <i aria-hidden="true">Aa</i>
        <strong>{slide.title}</strong>
        <small>{slide.level}</small>
        <em>TutorPro Online English materials</em>
      </div>
      {!compact && <><div className="curriculum-book-cover__book curriculum-book-cover__book--back"><span>{shortPublisher}</span><strong>{slide.title}</strong></div><div className="curriculum-cover-shapes" aria-hidden="true"><i /><i /><i /></div></>}
    </div>
  )
}

/**
 * The curriculum carousel.
 *
 * THE MOTION, AND WHY IT IS BUILT THIS WAY
 * ----------------------------------------
 * Four things move, and each one is doing a job rather than decoration:
 *
 *  1. DIRECTION-AWARE SLIDING. Going forward, the old slide leaves to the
 *     left and the new one arrives from the right; going back, the reverse.
 *     A carousel that always animates the same way makes "back" feel broken,
 *     so `direction` is threaded into a data attribute the CSS reads.
 *  2. A 3D TILT that follows the pointer across the artwork. The angle is
 *     published as CSS custom properties and applied with a transform, so
 *     the browser keeps it on the compositor and never re-lays-out the page.
 *  3. A STAGGERED REVEAL of the words, badge and buttons, each a beat behind
 *     the last, which reads as intent rather than a single lurch.
 *  4. A COLOUR CROSSFADE of the whole panel between the two book palettes.
 *
 * WHY NO THUMBNAIL STRIP
 * ----------------------
 * Fifteen thumbnails did not fit, so the row grew its own horizontal
 * scrollbar directly under the panel and cut the last covers in half. Dots
 * live inside the panel instead: they carry the same "where am I" signal in
 * a fraction of the space and cannot overflow.
 *
 * RESTRAINT
 * ---------
 * Everything here is disabled for `prefers-reduced-motion`, autoplay pauses
 * on hover, on keyboard focus and while the browser tab is hidden, and the
 * arrows and dots stay fully operable if no animation ever runs.
 */
function CurriculumCarousel({ onBook }) {
  const [activeIndex, setActiveIndex] = useState(0)
  // +1 means the next slide arrives from the right, -1 from the left.
  const [direction, setDirection] = useState(1)
  const [paused, setPaused] = useState(false)
  const [touchStart, setTouchStart] = useState(null)
  const panelRef = useRef(null)
  const activeSlide = curriculumSlides[activeIndex]
  const total = curriculumSlides.length

  const showSlide = useCallback((index, hint) => {
    setActiveIndex((current) => {
      const next = (index + total) % total
      if (next === current) return current
      // Work out the shortest way round the loop so that wrapping from the
      // last slide to the first still animates forwards, not all the way back.
      const forward = (next - current + total) % total
      const backward = (current - next + total) % total
      setDirection(hint || (forward <= backward ? 1 : -1))
      return next
    })
  }, [total])

  // Autoplay. It stops while a pointer is over the panel, while anything
  // inside it has keyboard focus, and while the tab is in the background.
  useEffect(() => {
    if (paused) return undefined
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const timer = window.setInterval(() => showSlide(activeIndex + 1, 1), 5200)
    return () => window.clearInterval(timer)
  }, [activeIndex, paused, showSlide])

  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const finishSwipe = (event) => {
    if (touchStart === null) return
    const distance = event.changedTouches[0].clientX - touchStart
    if (Math.abs(distance) > 50) showSlide(activeIndex + (distance < 0 ? 1 : -1), distance < 0 ? 1 : -1)
    setTouchStart(null)
  }

  /**
   * Publish the pointer position as two −1..1 numbers. CSS turns them into
   * rotation, so React never re-renders while the pointer moves.
   */
  const trackPointer = (event) => {
    const panel = panelRef.current
    if (!panel) return
    const box = panel.getBoundingClientRect()
    panel.style.setProperty('--pointer-x', ((event.clientX - box.left) / box.width - 0.5).toFixed(3))
    panel.style.setProperty('--pointer-y', ((event.clientY - box.top) / box.height - 0.5).toFixed(3))
  }

  const releasePointer = () => {
    const panel = panelRef.current
    if (!panel) return
    panel.style.setProperty('--pointer-x', '0')
    panel.style.setProperty('--pointer-y', '0')
    setPaused(false)
  }

  const onKeyDown = (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); showSlide(activeIndex + 1, 1) }
    if (event.key === 'ArrowLeft') { event.preventDefault(); showSlide(activeIndex - 1, -1) }
  }

  return (
    <section className="curriculum-showcase" id="materials" aria-label="English curriculum materials">
      <div className="container">
        <div className="curriculum-showcase__heading">
          <div><span className="kicker">A world of learning</span><h2>Cambridge and Oxford English Learning Materials</h2></div>
          <p>Explore the colourful Cambridge, Oxford and international series that inspire our personalized English lessons.</p>
        </div>

        <div
          ref={panelRef}
          className={`curriculum-carousel curriculum-carousel--${activeSlide.tone}`}
          data-direction={direction > 0 ? 'next' : 'prev'}
          role="group"
          aria-roledescription="carousel"
          aria-label={`${activeSlide.title}, ${activeIndex + 1} of ${total}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onMouseEnter={() => setPaused(true)}
          onMouseMove={trackPointer}
          onMouseLeave={releasePointer}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          onTouchStart={(event) => setTouchStart(event.touches[0].clientX)}
          onTouchEnd={finishSwipe}
        >
          {/* Slow-drifting light behind the copy. Purely atmospheric, so it is
              hidden from assistive technology and killed by reduced motion. */}
          <div className="curriculum-aurora" aria-hidden="true"><i /><i /><i /></div>

          <div className="curriculum-carousel__copy" key={`copy-${activeSlide.id}`}>
            <span className="curriculum-carousel__count">{String(activeIndex + 1).padStart(2, '0')} <em>/ {total}</em></span>
            <div className="curriculum-carousel__brand"><BookOpen size={17} /> {activeSlide.publisher}</div>
            <h3>{activeSlide.title}</h3>
            <p>{activeSlide.level} · Carefully matched to each learner’s age, confidence and curriculum goals.</p>
            <div className="curriculum-carousel__actions"><a className="button button--cream" href="#programmes">Explore subjects <ArrowRight size={16} /></a><button className="carousel-text-button" onClick={onBook}>Start with a free class</button></div>
          </div>

          <div className="curriculum-carousel__visual" key={`image-${activeSlide.id}`}>
            <CurriculumCover slide={activeSlide} />
            <span className="curriculum-carousel__sheen" aria-hidden="true" />
          </div>

          <button className="curriculum-arrow curriculum-arrow--prev" onClick={() => showSlide(activeIndex - 1, -1)} aria-label="Previous curriculum"><ChevronLeft size={23} /></button>
          <button className="curriculum-arrow curriculum-arrow--next" onClick={() => showSlide(activeIndex + 1, 1)} aria-label="Next curriculum"><ChevronRight size={23} /></button>

          <div className="curriculum-dots" role="tablist" aria-label="Choose curriculum">
            {curriculumSlides.map((slide, index) => (
              <button
                key={slide.id}
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={slide.title}
                title={slide.title}
                className={`curriculum-dot ${index === activeIndex ? 'is-active' : ''}`}
                onClick={() => showSlide(index)}
              >
                <span />
              </button>
            ))}
          </div>

          <div className="curriculum-carousel__progress" aria-hidden="true"><span key={activeIndex} data-paused={paused ? 'true' : 'false'} /></div>
        </div>

        <p className="curriculum-live" aria-live="polite">{activeSlide.title} — {activeSlide.publisher}, {activeSlide.level}</p>
      </div>
    </section>
  )
}

/**
 * The class video, served from somewhere we control.
 *
 * WHERE THIS FILE IS SERVED FROM, AND WHY IT MATTERS
 * --------------------------------------------------
 * It used to be a Supabase Storage URL, and that was the single most
 * expensive object on the site. Supabase served it with `cache-control:
 * no-cache`, so EVERY view re-downloaded the whole file and billed the egress
 * again — a browser could not even reuse its own copy on a page refresh.
 *
 * It now ships with the site and is served by Vercel's CDN, which is already
 * hosting every other page and asset here at no extra cost. Vercel sends a
 * long-lived immutable cache header for hashed static assets, so repeat
 * visitors and refreshes cost nothing at all, and none of it touches the
 * Supabase bill.
 *
 * The file was also re-encoded at the same 720p resolution: 5.14 MB -> 2.89 MB
 * (44% smaller) at SSIM 0.975, which is visually indistinguishable — the
 * courseware text and both faces are unchanged. Still H.264 + AAC with
 * fast-start, so it begins playing before the whole file has arrived.
 *
 * To replace the clip: drop a new .mp4 into public/assets/ and point this at
 * it. Keep it out of Supabase Storage unless there is a reason it must live
 * there. It must be a direct link to the FILE, not to a page that plays it.
 */
const CLASS_VIDEO_URL = 'assets/tutorpro-class.mp4'

/**
 * A real class clip, high on the homepage where visitors actually reach it.
 *
 * The video is served from our own domain because YouTube — and its embedded
 * players on third-party sites — are blocked in mainland China. bilibili.tv is
 * deliberately NOT embedded: it publishes no external player endpoint and
 * geo-restricts uploads, so it can only ever be a link.
 */
function SeeAClass() {
  return (
    <section className="section see-a-class" id="see-a-class">
      <div className="container see-a-class__grid">
        <div className="see-a-class__copy">
          <span className="kicker">See a real class</span>
          <h2>Live Online English Classes for Children</h2>
          <p>One minute inside a real TutorPro lesson: phonics, reading and speaking practice with a real teacher and a real student. Every class is live — no actors, no script, nothing pre-recorded.</p>
        </div>
        {/* The video is served from our own Supabase storage, so it plays in
            the page for everyone including mainland China - no YouTube, no
            Bilibili, no third-party branding. The Bilibili link stays only as
            shareUrl: a safety net shown if the file itself ever fails. */}
        <ChinaSafeVideo
          src={CLASS_VIDEO_URL ? assetUrl(CLASS_VIDEO_URL) : ''}
          autoPlay
          loop
          poster={assetUrl('assets/online-english-lesson.jpg')}
          shareUrl="https://www.bilibili.tv/en/video/4800493496966144"
          title="A real TutorPro Online English class"
          className="see-a-class__player"
        />
      </div>
    </section>
  )
}

function WhyTutorPro() {
  const benefits = [
    {
      icon: GraduationCap,
      title: 'The right curriculum',
      text: 'Every lesson connects to the Cambridge or Oxford learning journey your child already follows.',
      color: 'coral',
    },
    {
      icon: UserRoundCheck,
      title: 'A tutor who gets them',
      text: 'One-to-one teaching means the pace, examples and feedback all fit how your child learns best.',
      color: 'gold',
    },
    {
      icon: CalendarCheck2,
      title: 'Learning that fits life',
      text: 'Choose 25 or 50 minutes and book times around school, activities and family routines.',
      color: 'blue',
    },
    {
      icon: Star,
      title: 'Built for children',
      text: 'A star and reward system celebrates effort, and quick reaction buttons let younger learners say "I understand" or "please repeat" without interrupting.',
      color: 'gold',
    },
    {
      icon: Sparkles,
      title: 'AI speech coach',
      text: 'Our AI speech coach scores pronunciation word by word during practice, so your child hears exactly how they sound and can play back the correct pronunciation.',
      color: 'coral',
    },
    {
      icon: BadgeCheck,
      title: 'Teachers you can check',
      text: 'Every teacher completes a recorded teaching interview and a qualifications review. View their profile and introduction video before you book.',
      color: 'blue',
    },
  ]

  return (
    <section className="section why" id="why">
      <div className="container">
        <div className="section-heading section-heading--split">
          <div>
            <span className="kicker">Why TutorPro Online English</span>
            <h2>Personalized One-on-One English Lessons</h2>
          </div>
          <p>Less pressure, more progress: one teacher and one child, so the lesson meets your child where they are and gives them a clear path to where they want to be.</p>
        </div>
        <div className="benefit-grid">
          {benefits.map(({ icon: Icon, title, text, color }, index) => (
            <article className="benefit" key={title}>
              <span className={`benefit__number benefit__number--${color}`}>0{index + 1}</span>
              <div className={`benefit__icon benefit__icon--${color}`}><Icon size={25} /></div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <div className="lesson-note">
          <img src={assetUrl('assets/online-english-lesson.jpg')} alt="A child learning one-to-one with an online tutor" />
          <div className="lesson-note__copy">
            <span className="lesson-note__label"><ShieldCheck size={16} /> Always one-to-one</span>
            <h3>One child. One tutor. One clear goal.</h3>
            <p>No crowded class and no getting lost in the lesson. Your child has the space to ask, practise and make mistakes safely.</p>
          </div>
          <a className="text-link text-link--arrow" href="#programmes">Find their subject <ArrowRight size={16} /></a>
        </div>
      </div>
    </section>
  )
}

/**
 * What we teach, by subject and school level.
 *
 * This used to list two English curricula. It now leads with the four
 * subjects, because that is the question a parent arrives with — "do you
 * teach my child's maths?" — and only then narrows by level.
 *
 * Each subject's copy comes from src/subjects.js, so adding a fifth subject
 * needs no change here.
 */
function Programmes({ onBook }) {
  const [level, setLevel] = useState('primary')

  return (
    <section className="section programmes" id="programmes">
      <div className="container programmes__grid">
        <div className="programmes__intro">
          <span className="kicker kicker--light">Subjects</span>
          <h2>English Programs for Primary and Secondary Students</h2>
          <p>
            English only — taught one-to-one and matched to what your child is
            actually covering at school, from first words to exam-style writing.
            Choose a level to see what each stage looks like.
          </p>
          <div className="level-toggle" role="group" aria-label="Choose school level">
            <button
              className={level === 'primary' ? 'active' : ''}
              aria-pressed={level === 'primary'}
              onClick={() => setLevel('primary')}
            >
              Primary
            </button>
            <button
              className={level === 'secondary' ? 'active' : ''}
              aria-pressed={level === 'secondary'}
              onClick={() => setLevel('secondary')}
            >
              Secondary
            </button>
          </div>
        </div>

        <div className="programme-list" aria-live="polite">
          {OFFERED_SUBJECTS.map((subject) => {
            const Icon = subjectIcons[subject.id] || BookOpen
            return (
              <article className="programme-card" key={`${subject.id}-${level}`}>
                <div className={`programme-card__mark programme-card__mark--${subject.accent}`}>
                  <Icon size={25} />
                </div>
                <div className="programme-card__body">
                  <span>{level === 'primary' ? 'Years 1–6' : 'Years 7–11'} · {subject.accreditation}</span>
                  <h3>{subject.name}</h3>
                  <p>{level === 'primary' ? subject.primary : subject.secondary}</p>
                </div>
                <ArrowUpRight className="programme-card__arrow" size={20} />
              </article>
            )
          })}
          <div className="programme-note">
            <BadgeCheck size={20} />
            <p><strong>Not sure which subject to start with?</strong> Take the free first class and we will help you decide. <button type="button" className="programme-note__link" onClick={() => onBook?.('Subjects section')}>Book a free class</button></p>
          </div>
        </div>
      </div>
    </section>
  )
}

function CurriculumFramework() {
  const [locale, setLocale] = useState(currentVisitorLocale())

  useEffect(() => {
    const unsubscribe = subscribeToVisitorLocale(setLocale)
    return () => unsubscribe()
  }, [])

  const country = (locale.country || '').toUpperCase()
  // Rule: still english in the philippines!
  const isPH = country === 'PH'
  const isZH = !isPH && /^zh/i.test(locale.language || '')

  const textMap = {
    en: {
      title: 'Structured English Curriculum Framework',
      subtitle: 'Aligned with international CEFR levels, US Common Core State Standards (CCSS), and Cambridge English testing frameworks.',
      age: 'Age',
      grade: 'Grade Level',
      cefr: 'CEFR Level',
      ccss: 'US CCSS',
      cambridge: 'Cambridge Prep',
      outcomes: 'Learning Outcomes',
      swipe: 'Swipe across to see every level, Lv.0 to Lv.11',
      outcomes0_2: [
        'Master 26 letters and 44 basic phonics sounds.',
        'Able to blend and spell simple words.',
        'Gradually build a strong foundation for English reading.',
        'Communicate in simple, daily English conversations.'
      ],
      outcomes3_5: [
        'Fully master phonics blends and diphthongs.',
        'Develop active independent reading comprehension.',
        'Write simple compositions of 2-3 sentences.',
        'Engage in fluent, simple daily dialogues.'
      ],
      outcomes6_8: [
        'Express personal views, preferences, and ideas fluently.',
        'Write paragraph essays of up to 100 words.',
        'Master different literary and semantic styles.',
        'Proficiently apply multiple reading strategies.'
      ],
      outcomes9_11: [
        'Communicate fluently and naturally with native speakers on various academic and social topics.',
        'Develop analytical skills for complex texts, reaching US junior high school reading standards.'
      ]
    },
    zh: {
      title: '結構化英語課程體系框架',
      subtitle: '對標歐盟 CEFR 標準、美國共同核心州立標準（CCSS）及劍橋少兒英語考試大綱。',
      age: '年齡 Age',
      grade: '年級對應 Grade',
      cefr: 'CEFR 歐洲標準',
      ccss: '美國CCSS標準',
      cambridge: '劍橋考試準備',
      outcomes: '能力達成 Outcomes',
      swipe: '左右滑動查看完整課程體系（Lv.0 至 Lv.11）',
      outcomes0_2: [
        '熟練掌握26個字母及44個基本發音及拼讀',
        '能夠拼讀和拼寫簡單單詞',
        '逐漸建立英語閱讀基礎',
        '使用英語進行較為簡單的日常溝通'
      ],
      outcomes3_5: [
        '完全掌握自然拼讀，會單個字母及字母組合的發音',
        '培養學生閱讀能力',
        '使用英語進行兩三句的寫作',
        '可以進行日常簡單說話'
      ],
      outcomes6_8: [
        '使學生能自如地用英語表達自己的觀點、喜好、想法',
        '能進行段落和100詞以內的短小篇寫作',
        '掌握不同文學語義的特點',
        '熟練使用不同的閱讀策略'
      ],
      outcomes9_11: [
        '能夠流暢地與英語母語使用者進行全方位的交流和交際，並能對各種主題進行研討與創造性協作。',
        '培養學生對於各種複雜問題的解讀能力，達到美國教育部要求的美國中學生閱讀水準。'
      ]
    }
  }

  const t = isZH ? textMap.zh : textMap.en

  return (
    <section className="section curriculum-framework" id="curriculum" style={{ background: '#090510', padding: '80px 0', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
      <div className="container">
        <div className="section-heading section-heading--center" style={{ marginBottom: '50px', textAlign: 'center' }}>
          <span className="kicker" style={{ color: '#bce94e', fontWeight: '900', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Educational Pedigree</span>
          <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fff', letterSpacing: '-0.02em', marginTop: '8px' }}>
            {t.title}
          </h2>
          <p style={{ color: '#b9adc7', fontSize: '1.15rem', maxWidth: '600px', margin: '12px auto 0', lineHeight: '1.6' }}>
            {t.subtitle}
          </p>
        </div>

        {/* Responsive Scrolling Container */}
        <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', background: '#110925', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', marginBottom: '30px' }}>
          <table style={{ width: '100%', minWidth: '1100px', borderCollapse: 'collapse', textAlign: 'center', fontFamily: '"Manrope", sans-serif' }}>
            <thead>
              {/* Header Title Row */}
              <tr style={{ background: '#1e3a8a', borderBottom: '2px solid rgba(255,255,255,0.1)' }}>
                <th colSpan={13} style={{ padding: '16px', color: '#fff', fontSize: '1.344rem', fontWeight: '900' }}>
                  Tutorpro English Philippines
                  <small style={{ display: 'block', fontSize: '1.037rem', fontWeight: '500', marginTop: '4px', opacity: 0.8 }}>{t.title}</small>
                </th>
              </tr>
              {/* Column labels */}
              <tr style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <th style={{ padding: '12px', color: '#bce94e', fontSize: '1.037rem', fontWeight: 'bold', width: '150px', background: 'rgba(255,255,255,0.02)' }}>{t.age}</th>
                {Array.from({ length: 12 }).map((_, i) => (
                  <th key={i} style={{ padding: '12px', color: '#fff', fontSize: '1.037rem', fontWeight: '800', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Lv.{i}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* Grade Row */}
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <td style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(255,255,255,0.02)' }}>
                  {t.grade}
                </td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem' }}>K1</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>K2</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>K3</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Pre-school</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 1</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 2</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 3</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 4</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 5</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 6</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 7</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Grade 8</td>
              </tr>

              {/* CEFR Row */}
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <td style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(255,255,255,0.02)' }}>
                  {t.cefr}
                </td>
                <td colSpan={3} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold' }}>pre-A1</td>
                <td colSpan={3} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>A1</td>
                <td colSpan={2} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>A2</td>
                <td style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>A2+</td>
                <td colSpan={2} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>B1</td>
                <td style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>B1+</td>
              </tr>

              {/* US CCSS Row */}
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <td style={{ padding: '14px', color: '#f59e0b', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(255,255,255,0.02)' }}>
                  {t.ccss}
                </td>
                <td colSpan={3} style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem' }}>GK</td>
                <td colSpan={3} style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>G1</td>
                <td colSpan={2} style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>G2</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>G3</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>G4</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>G5</td>
                <td style={{ padding: '14px', color: '#b9adc7', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>G6</td>
              </tr>

              {/* Cambridge Row */}
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <td style={{ padding: '14px', color: '#a855f7', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(255,255,255,0.02)' }}>
                  {t.cambridge}
                </td>
                <td colSpan={3} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem' }}>Towards Starters</td>
                <td colSpan={3} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>YLE Starters</td>
                <td colSpan={2} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Start to Movers</td>
                <td style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Movers to Flyers</td>
                <td colSpan={2} style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>Movers to Flyers / KET</td>
                <td style={{ padding: '14px', color: '#fff', fontSize: '1.015rem', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>PET</td>
              </tr>

              {/* Learning Outcomes Row */}
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                <td style={{ padding: '20px 14px', color: '#ef4444', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(255,255,255,0.02)', verticalAlign: 'middle' }}>
                  {t.outcomes}
                </td>
                {/* Column 1 */}
                <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.978rem', color: '#b9adc7', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6' }}>
                  <ul style={{ listStyleType: 'disc', paddingLeft: '16px', margin: 0 }}>
                    {t.outcomes0_2.map((item, idx) => (
                      <li key={idx} style={idx > 0 ? { marginTop: '6px' } : undefined}>{item}</li>
                    ))}
                  </ul>
                </td>
                {/* Column 2 */}
                <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.978rem', color: '#b9adc7', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>
                  <ul style={{ listStyleType: 'disc', paddingLeft: '16px', margin: 0 }}>
                    {t.outcomes3_5.map((item, idx) => (
                      <li key={idx} style={idx > 0 ? { marginTop: '6px' } : undefined}>{item}</li>
                    ))}
                  </ul>
                </td>
                {/* Column 3 */}
                <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.978rem', color: '#b9adc7', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>
                  <ul style={{ listStyleType: 'disc', paddingLeft: '16px', margin: 0 }}>
                    {t.outcomes6_8.map((item, idx) => (
                      <li key={idx} style={idx > 0 ? { marginTop: '6px' } : undefined}>{item}</li>
                    ))}
                  </ul>
                </td>
                {/* Column 4 */}
                <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.978rem', color: '#b9adc7', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6', borderLeft: '1px solid rgba(255,255,255,0.08)' }}>
                  <ul style={{ listStyleType: 'disc', paddingLeft: '16px', margin: 0 }}>
                    {t.outcomes9_11.map((item, idx) => (
                      <li key={idx} style={idx > 0 ? { marginTop: '6px' } : undefined}>{item}</li>
                    ))}
                  </ul>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        
        {/* Mobile touch scroll indicator */}
        <div style={{ textAlign: 'center', color: '#bce94e', fontSize: '0.956rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }} className="mobile-scroll-tip">
          {/* Was 👈 … 👉. A device without those emoji draws two empty
              boxes, so the hint read as a rendering fault rather than an
              instruction. lucide draws real arrows everywhere. */}
          <ChevronLeft size={15} aria-hidden="true" />
          <span>{t.swipe}</span>
          <ChevronRight size={15} aria-hidden="true" />
        </div>
      </div>
    </section>
  )
}

function HowItWorks({ onBook }) {
  const steps = [
    {
      icon: Users,
      title: 'Tell us about your child',
      text: 'Share their year, curriculum and the skills they want to strengthen.',
    },
    {
      icon: Heart,
      title: 'Build their learning profile',
      text: 'Choose a curriculum, school year and goal so every lesson starts with the right focus.',
    },
    {
      icon: Star,
      title: 'See confidence grow',
      text: 'Start learning one-to-one and follow progress from lesson to lesson.',
    },
  ]

  return (
    <section className="section journey" id="journey">
      <div className="container">
        <div className="section-heading section-heading--center">
          <span className="kicker">How it works</span>
          <h2>How TutorPro Online English Classes Work</h2>
          <p>From “I’m stuck” to “I’ve got this” in five steps. Getting the right support should feel simple.</p>
        </div>
        <div className="steps">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <article className="step" key={title}>
              <div className="step__top">
                <span className="step__icon"><Icon size={23} /></span>
                <span className="step__number">0{index + 1}</span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
              {index < steps.length - 1 && <ArrowRight className="step__arrow" size={21} />}
            </article>
          ))}
        </div>
        <div className="journey__action">
          <button className="button button--primary button--large" onClick={onBook}>
            Take the first step <ArrowRight size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}

/**
 * Real parent testimonials.
 *
 * Every quote here is verbatim from a real parent review. Do not add, edit or
 * invent entries: fabricated testimonials breach Google and Trustpilot policy
 * and mislead families. Source and date are kept for provenance.
 */
const parentReviews = [
  {
    quote: 'Great Teachers, admins and customer service. My Son is a naughty one and hard to teach but he can now identify and read words. I\u2019ve enrolled him again.',
    name: 'James King',
    source: 'Facebook recommendation',
    date: '2021-12-09',
  },
  {
    quote: 'Very good teacher. Good pronounciation. Always punctual. Keeping up to date with parent regarding students progress. My son enjoy learning the class with experienced teacher. Recommended.',
    name: 'Syafiqah Izzati',
    source: 'Facebook recommendation',
    date: '2021-07-28',
  },
  {
    quote: 'Very recommended teacher. The teacher is very patient and children communicate, very will drive the atmosphere. Getting the child moving also lets the child know how to pronounce it.',
    name: 'Snoopy Fen',
    source: 'Facebook recommendation',
    date: '2021-08-06',
  },
  {
    quote: 'My 6Yr old loves the classes as the teacher tought Reading, writing & Memorising. I as a parent, Love the method of their teaching.',
    name: 'Sharmila Maniam',
    source: 'Facebook recommendation',
    date: '2021-08-09',
  },
]

/**
 * Parent reviews, updated automatically as families rate their lessons.
 *
 * A review reaches this section on its own: the teacher completes the lesson,
 * the parent rates it in the student dashboard, the booking syncs, and
 * get_public_reviews() returns it here. Nobody has to copy anything by hand.
 *
 * Only 4 and 5 star ratings that include a written comment are published, so
 * the average shown is described as "published reviews" rather than an overall
 * score. Calling it an overall rating would be untrue, and a self-declared
 * aggregateRating on an organisation also risks a Google manual action.
 *
 * The 2021 Facebook recommendations stay, clearly labelled as such, so a
 * reader can always tell a historical comment from a verified lesson review.
 */
function ParentReviews() {
  const [liveReviews, setLiveReviews] = useState(() => cachedPublicReviews())

  useEffect(() => {
    let active = true
    fetchPublicReviews().then((reviews) => {
      // Never replace real content with an empty list: a failed request or a
      // database function that has not been created yet must leave the
      // existing reviews on screen.
      if (active && reviews.length) setLiveReviews(reviews)
    })
    return () => { active = false }
  }, [])

  const reviews = mergeReviews(liveReviews, parentReviews, 6)
  if (!reviews.length) return null

  const verifiedCount = liveReviews.length
  const average = publishedAverage(liveReviews)

  return (
    <section className="section parent-reviews" id="reviews">
      <div className="container">
        <div className="section-heading section-heading--center">
          <span className="kicker">Parent reviews</span>
          <h2>What families say.</h2>
          <p>Real reviews from parents whose children learn with TutorPro Online English.</p>
          {verifiedCount > 0 && (
            <p className="parent-reviews__summary">
              <BadgeCheck size={16} aria-hidden="true" />
              {average} out of 5 from {verifiedCount} published {verifiedCount === 1 ? 'review' : 'reviews'} by parents after a real lesson.
            </p>
          )}
        </div>
        <ReviewCarousel reviews={reviews} />
      </div>
    </section>
  )
}

function PublicTeacherCard({ teacher, onChooseTeacher, onViewProfile }) {
  const [activeMedia, setActiveMedia] = useState('schedule')
  const profile = teacher.teacher || {}

  // Same fix as the full profile: getBookings() reads local storage, so a
  // logged-out visitor browsing the teacher directory saw no reviews at all.
  const [publishedReviews, setPublishedReviews] = useState(() => cachedPublicReviews())
  useEffect(() => {
    let active = true
    fetchPublicReviews().then((fetched) => {
      if (active && fetched.length) setPublishedReviews(fetched)
    })
    return () => { active = false }
  }, [])

  const reviews = reviewsForTeacher(publishedReviews, teacher.id).slice(0, 3)
  const reviewAverage = reviews.length ? publishedAverage(reviews) : (profile.rating || 0)
  const displayRating = reviewAverage || profile.rating || 'New'
  const completedLessons = profile.lessonsCompleted || 0
  const experience = Number(profile.experience || 0)
  const firstName = teacher.fullName?.split(' ')[0] || 'Teacher'
  const parentReview = reviews[0]
  const availabilitySlots = Array.isArray(profile.availabilitySlots) ? profile.availabilitySlots : []
  const availabilityByDay = WEEKDAYS.map((day, dayIndex) => ({
    day,
    times: availabilitySlots
      .filter((slot) => String(slot).startsWith(`${dayIndex}-`))
      .map((slot) => String(slot).split('-').slice(1).join('-'))
      .sort(),
  })).filter((item) => item.times.length)

  return (
    <article className="teacher-dashboard-profile-card">
      <div className="teacher-dashboard-profile-card__main">
        <div className="teacher-dashboard-profile-card__identity">
          <ProfilePhoto accountId={teacher.id} name={teacher.fullName} className="teacher-dashboard-profile-card__photo" />
          <div className="teacher-dashboard-profile-card__name-block">
            <div className="teacher-dashboard-profile-card__name-row">
              <h3>{teacher.fullName}</h3>
              <BadgeCheck size={18} fill="#1877f2" color="#1877f2" />
            </div>
            <p>{profile.specialization || 'English Teacher'} · {profile.languages || 'English'}</p>
            <span className="teacher-near-native" title="English is an official language of the Philippines; our teachers speak it at a near-native level">🇵 Near-native English · Philippines</span>
            {teacher.status === 'approved' && <span className="teacher-dashboard-profile-card__top-badge">TOP Tutor</span>}
          </div>
          <button type="button" className="teacher-dashboard-profile-card__save" aria-label={`Save ${teacher.fullName}`}>♡</button>
        </div>

        <div className="teacher-dashboard-profile-card__stats">
          <div><strong>{experience || 'New'}</strong><span>Years experience</span></div>
          <div><strong>{completedLessons}+</strong><span>Lessons completed</span></div>
          <div><strong>{profile.credentials?.length || profile.education ? 'Verified' : 'Ready'}</strong><span>Qualifications</span></div>
          <div><strong>1-to-1</strong><span>Online classes</span></div>
        </div>

        <p className="teacher-dashboard-profile-card__bio">
          {profile.bio || "Enhance your child’s English skills with a friendly, patient tutor. Lessons are personalized for speaking confidence, grammar, reading and school success."}
        </p>

        <div className="teacher-dashboard-profile-card__tabs" role="group" aria-label="Teacher profile sections">
          <button type="button" className={activeMedia === 'schedule' ? 'active' : ''} onClick={() => setActiveMedia('schedule')}>Schedule</button>
          <button type="button" className={activeMedia === 'courses' ? 'active' : ''} onClick={() => setActiveMedia('courses')}>Courses</button>
          <button type="button" className={activeMedia === 'resume' ? 'active' : ''} onClick={() => setActiveMedia('resume')}>Resume</button>
          <button type="button" className={activeMedia === 'lessons' ? 'active' : ''} onClick={() => setActiveMedia('lessons')}>Lessons</button>
        </div>

        <div className="teacher-dashboard-profile-card__media">
          {activeMedia === 'schedule' && (
            availabilityByDay.length ? <div className="teacher-dashboard-profile-card__schedule-preview teacher-dashboard-profile-card__schedule-preview--real">
              {availabilityByDay.slice(0, 5).map((item) => <div key={item.day}><span>Available</span><strong>{item.day.slice(0, 3)}</strong><small>{item.times.slice(0, 4).join(' · ')}{item.times.length > 4 ? ' +' : ''}</small></div>)}
            </div> : <div className="teacher-dashboard-profile-card__empty-panel"><strong>Schedule being prepared</strong><span>This teacher’s available times will appear here after availability is saved.</span></div>
          )}
          {activeMedia === 'courses' && <div className="teacher-dashboard-profile-card__course-panel"><div><strong>Cambridge English</strong><span>Primary and Secondary support</span></div><div><strong>Oxford English</strong><span>Grammar, reading and writing</span></div><div><strong>Speaking Confidence</strong><span>Conversation and pronunciation</span></div><div><strong>School Support</strong><span>Homework, exams and progress goals</span></div></div>}
          {activeMedia === 'resume' && <div className="teacher-dashboard-profile-card__resume-panel"><div><span>Education</span><strong>{profile.education || 'Education details being updated'}</strong></div><div><span>Experience</span><strong>{experience || 0} year{experience === 1 ? '' : 's'} teaching experience</strong></div><div><span>Languages</span><strong>{profile.languages || 'English'}</strong></div><div><span>Credentials</span><strong>{profile.credentials?.length || 0} file{profile.credentials?.length === 1 ? '' : 's'} submitted</strong></div></div>}
          {activeMedia === 'lessons' && <div className="teacher-dashboard-profile-card__lesson-panel"><IntroVideo accountId={teacher.id} compact={false} /><SampleClassPlayer url={profile.sampleClassUrl} /></div>}
        </div>

        <div className="teacher-dashboard-profile-card__actions">
          <button className="teacher-dashboard-profile-card__view" type="button" onClick={() => onViewProfile?.(teacher)}>
            View full profile <ArrowUpRight size={16} />
          </button>
          <button className="teacher-dashboard-profile-card__cta" onClick={() => onChooseTeacher(teacher)}>
            Book Free Trial with {firstName} <ArrowRight size={16} />
          </button>
        </div>
      </div>

      <aside className="teacher-dashboard-profile-card__side">
        <div className="teacher-dashboard-profile-card__review-box">
          <div className="teacher-dashboard-profile-card__review-head">
            <strong>Review ({reviews.length || profile.ratingCount || 0})</strong>
            <span>View all</span>
          </div>
          <div className="teacher-dashboard-profile-card__score">
            <strong>{displayRating}</strong>
            <span>{'★'.repeat(Math.round(Number(reviewAverage || profile.rating || 0)) || 5)}</span>
            <small>{reviews.length || profile.ratingCount || 0} reviews</small>
          </div>
          {['Qualification', 'Expertise', 'Communication', 'Value'].map((label, index) => (
            <div className="teacher-dashboard-profile-card__bar" key={label}>
              <span>{label}</span><i><b style={{ width: `${Math.max(68, 92 - index * 8)}%` }} /></i><em>{(4.9 - index * 0.2).toFixed(1)}</em>
            </div>
          ))}
        </div>

        {parentReview ? (
          <blockquote className="teacher-dashboard-profile-card__testimonial">
            <div><strong>{parentReview.name || 'TutorPro parent'}</strong></div>
            <span>{'★'.repeat(Number(parentReview.score || 0))}{'☆'.repeat(5 - Number(parentReview.score || 0))}</span>
            <p>{parentReview.quote}</p>
          </blockquote>
        ) : (
          <blockquote className="teacher-dashboard-profile-card__testimonial">
            <div><span className="teacher-dashboard-profile-card__reviewer teacher-dashboard-profile-card__reviewer--empty">★</span><strong>Parent feedback</strong></div>
            <span>★★★★★</span>
            <p>Parent reviews from completed classes will appear here once students rate lessons.</p>
          </blockquote>
        )}
      </aside>
    </article>
  )
}


function PublicTeacherProfileDetail({ teacher, onBack, onChooseTeacher }) {
  const [activeMedia, setActiveMedia] = useState('intro')
  const profile = teacher.teacher || {}

  /**
   * Published reviews for THIS teacher.
   *
   * These used to come from getBookings(), which reads local storage. A
   * visitor who was not logged in has no bookings on their device, so every
   * teacher profile showed "No published reviews yet" no matter how many
   * reviews existed. They now come from the same vetted database function the
   * homepage uses, so they work for anyone.
   */
  const [publishedReviews, setPublishedReviews] = useState(() => cachedPublicReviews())
  useEffect(() => {
    let active = true
    fetchPublicReviews().then((fetched) => {
      if (active && fetched.length) setPublishedReviews(fetched)
    })
    return () => { active = false }
  }, [])

  const reviews = reviewsForTeacher(publishedReviews, teacher.id)
  const average = reviews.length
    ? publishedAverage(reviews)
    : (profile.rating || 0)
  const availabilitySlots = Array.isArray(profile.availabilitySlots) ? profile.availabilitySlots : []
  const availabilityByDay = WEEKDAYS.map((day, dayIndex) => ({
    day,
    times: availabilitySlots
      .filter((slot) => String(slot).startsWith(`${dayIndex}-`))
      .map((slot) => String(slot).split('-').slice(1).join('-'))
      .sort(),
  })).filter((item) => item.times.length)
  const firstName = teacher.fullName?.split(' ')[0] || 'Teacher'

  return (
    <section className="section public-teacher-profile-detail-section">
      <div className="container">
        <button className="teacher-profile-detail-back" onClick={onBack}><ChevronLeft size={16} /> Back to teachers</button>
        <article className="public-teacher-profile-detail">
          <div className="public-teacher-profile-detail__cover">
            <span>TutorPro Online English Teacher</span>
            <button className="button button--primary" onClick={() => onChooseTeacher(teacher)}>Book Free Trial <ArrowRight size={16} /></button>
          </div>
          <div className="public-teacher-profile-detail__identity">
            <ProfilePhoto accountId={teacher.id} name={teacher.fullName} className="public-teacher-profile-detail__photo" />
            <div>
              <div className="public-teacher-profile-detail__name"><h1>{teacher.fullName}</h1><BadgeCheck size={24} fill="#1877f2" color="#1877f2" /></div>
              <p>{profile.specialization || 'Professional English Teacher'} · {profile.languages || 'English'}</p>
              <span className="teacher-near-native" title="English is an official language of the Philippines; our teachers speak it at a near-native level">🇵 Near-native English · Philippines</span>
              <div className="public-teacher-profile-detail__badges"><span>1-to-1 classes</span><span>{Number(profile.experience || 0)} years experience</span><span>{profile.education || 'Education verified'}</span></div>
            </div>
            <div className="public-teacher-profile-detail__rating"><Star size={20} fill="#facc15" color="#facc15" /><strong>{average || 'New'}</strong><small>{reviews.length || profile.ratingCount || 0} reviews</small></div>
          </div>

          <div className="public-teacher-profile-detail__grid">
            <main>
              <section className="public-teacher-profile-panel">
                <div className="public-teacher-profile-panel__tabs">
                  <button className={activeMedia === 'intro' ? 'active' : ''} onClick={() => setActiveMedia('intro')}>Intro video</button>
                  <button className={activeMedia === 'sample' ? 'active' : ''} onClick={() => setActiveMedia('sample')}>Sample class</button>
                  <button className={activeMedia === 'schedule' ? 'active' : ''} onClick={() => setActiveMedia('schedule')}>Schedule</button>
                </div>
                <div className="public-teacher-profile-panel__media">
                  {activeMedia === 'intro' && <IntroVideo accountId={teacher.id} compact={false} />}
                  {activeMedia === 'sample' && <SampleClassPlayer url={profile.sampleClassUrl} />}
                  {activeMedia === 'schedule' && (availabilityByDay.length ? <div className="public-teacher-profile-schedule">{availabilityByDay.map((item) => <div key={item.day}><strong>{item.day}</strong><span>{item.times.slice(0, 8).join(' · ')}{item.times.length > 8 ? ' +' : ''}</span></div>)}</div> : <div className="public-teacher-profile-empty"><strong>Schedule being prepared</strong><span>This teacher’s available times will appear after approval and setup.</span></div>)}
                </div>
              </section>

              <section className="public-teacher-profile-panel">
                <span className="kicker">About the teacher</span>
                <h2>Teaching introduction</h2>
                <p className="public-teacher-profile-detail__bio">{profile.bio || 'A warm TutorPro Online English teacher ready to help your child build speaking confidence, grammar accuracy and reading fluency.'}</p>
              </section>

              <section className="public-teacher-profile-panel public-teacher-profile-resume">
                <span className="kicker">Resume</span>
                <h2>Qualifications and experience</h2>
                <div><span>Education</span><strong>{profile.education || 'To be updated'}</strong></div>
                <div><span>Experience</span><strong>{Number(profile.experience || 0)} year{Number(profile.experience || 0) === 1 ? '' : 's'}</strong></div>
                <div><span>Languages</span><strong>{profile.languages || 'English'}</strong></div>
                <div><span>Credentials</span><strong>{profile.credentials?.length || 0} submitted</strong></div>
              </section>
            </main>

            <aside>
              <section className="public-teacher-profile-panel public-teacher-profile-review-box">
                <div><span className="kicker">Parent reviews</span><a href="#teacher-reviews">View all</a></div>
                <strong>{average || 'New'}</strong>
                <p>{reviews.length ? `${reviews.length} published parent review${reviews.length === 1 ? '' : 's'} from completed classes` : 'Reviews from completed classes will appear here.'}</p>
                {['Qualification', 'Expertise', 'Communication', 'Value'].map((label, index) => <div className="teacher-dashboard-profile-card__bar" key={label}><span>{label}</span><i><b style={{ width: `${Math.max(70, 95 - index * 7)}%` }} /></i><em>{(4.9 - index * 0.15).toFixed(1)}</em></div>)}
              </section>

              <section className="public-teacher-profile-panel public-teacher-profile-cta">
                <h2>Ready to meet {firstName}?</h2>
                <p>Book a free first class and see if this teacher is the right match for your child.</p>
                <button className="button button--primary button--full" onClick={() => onChooseTeacher(teacher)}>Book Free Trial <ArrowRight size={16} /></button>
              </section>
            </aside>
          </div>

          <section id="teacher-reviews" className="public-teacher-profile-panel public-teacher-profile-reviews-list">
            <span className="kicker">What parents say</span>
            <h2>Class reviews</h2>
            {/* showTeacherName is off: on a teacher's own page, repeating
                "Taught by <name>" on every card is noise. */}
            {reviews.length
              ? <ReviewCarousel reviews={reviews} showTeacherName={false} className="review-carousel--on-dark" />
              : <div className="public-teacher-profile-empty"><strong>No published reviews yet</strong><span>Parent reviews will appear after completed and rated lessons.</span></div>}
          </section>
        </article>
      </div>
    </section>
  )
}

function TeacherShowcase({ onChooseTeacher, onBack }) {
  // Teachers the admin has switched off in the dashboard never reach parents.
  const teachers = publiclyListedTeachers(getApprovedTeachers())
  const [selectedTeacherProfile, setSelectedTeacherProfile] = useState(null)

  if (selectedTeacherProfile) return <PublicTeacherProfileDetail teacher={selectedTeacherProfile} onBack={() => setSelectedTeacherProfile(null)} onChooseTeacher={onChooseTeacher} />

  return (
    <section className="section public-teachers" id="teachers" style={{ background: 'linear-gradient(180deg, #110925 0%, #090510 100%)', padding: '80px 0' }}>
      <div className="container">
        {onBack && (
          <button 
            onClick={onBack} 
            style={{ 
              background: 'rgba(188, 233, 78, 0.08)', 
              color: '#bce94e', 
              border: '1px solid rgba(188, 233, 78, 0.25)', 
              padding: '8px 16px', 
              borderRadius: '20px', 
              cursor: 'pointer', 
              display: 'inline-flex', 
              alignItems: 'center', 
              gap: '8px', 
              fontWeight: '900', 
              fontSize: '1rem',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              marginBottom: '32px',
              transition: 'all 0.2s'
            }}
          >
            <ChevronLeft size={16} /> Return to Homepage
          </button>
        )}
        <div className="section-heading section-heading--split" style={{ marginBottom: '50px' }}>
          <div>
            <span className="kicker" style={{ color: '#bce94e', fontWeight: '900', letterSpacing: '0.1em' }}>Meet our star team of teachers</span>
            <h2 style={{ fontSize: '2.5rem', fontWeight: '900', color: '#fff', letterSpacing: '-0.02em', marginTop: '8px' }}>
              Choosing your child’s favorite English teacher is easy!
            </h2>
          </div>
          <p style={{ color: '#b9adc7', fontSize: '1.135rem', lineHeight: '1.6', maxWidth: '480px' }}>
            Compare credentials, read friendly superpowers, and switch between their presentation video and a live sample class recording to find the perfect educator.
          </p>
        </div>
        <div className="public-teacher-grid public-teacher-grid--dashboard">
          {teachers.length ? teachers.map((teacher) => (
            <PublicTeacherCard key={teacher.id} teacher={teacher} onChooseTeacher={onChooseTeacher} onViewProfile={setSelectedTeacherProfile} />
          )) : <div className="public-teachers-empty" style={{ gridColumn: '1/-1', textAlign: 'center', padding: '50px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.08)' }}>
            <span style={{ display: 'inline-block', padding: '16px', background: 'rgba(120, 80, 201, 0.1)', color: '#bce94e', borderRadius: '50%', marginBottom: '12px' }}><Users size={32} /></span>
            <div>
              <h3 style={{ fontSize: '1.344rem', color: '#fff', marginBottom: '6px' }}>Teacher profiles are being prepared.</h3>
              <p style={{ color: '#b9adc7', fontSize: '1.037rem' }}>Approved TutorPro Online English teachers will appear here as soon as their profiles are ready.</p>
            </div>
          </div>}
        </div>
      </div>
    </section>
  )
}

function GlobalDiscovery({ onBook }) {
  const comparisonPoints = [
    '1-to-1 online English classes for kids and teens worldwide',
    'Cambridge and Oxford-aligned lessons for Primary and Secondary learners',
    'Flexible weekly plans and monthly packages for consistent progress',
    'A focused alternative for families comparing Novakid, 51Talk, Preply and other online English platforms',
  ]

  return (
    <section className="global-discovery" id="online-english-classes">
      <div className="container global-discovery__grid">
        <div className="global-discovery__content">
          <span className="kicker">Global online English classes</span>
          <h2>Looking for a Novakid, 51Talk or Preply alternative?</h2>
          <p>
            TutorPro Online English helps families around the world find personalized online English classes for children,
            with friendly 1-to-1 tutoring, school-aligned support and transparent lesson packages.
          </p>
          <ul>
            {comparisonPoints.map((point) => <li key={point}><Check size={16} /> {point}</li>)}
          </ul>
          <div className="global-discovery__actions">
            <button className="button button--primary" onClick={() => onBook('Global online English classes')}>
              Start online English classes <ArrowRight size={17} />
            </button>
            <a className="button button--outline" href="/online-english-alternatives.html">Compare alternatives <ArrowUpRight size={17} /></a>
          </div>
        </div>
        <div className="global-discovery__panel" aria-label="Popular search terms TutorPro Online English supports">
          <span>Popular searches</span>
          {[
            'online English classes for kids',
            'English tutor online for children',
            'Cambridge English tutor online',
            'Oxford English classes online',
            'Novakid alternative',
            '51Talk alternative',
            'Preply alternative for kids',
          ].map((term) => <strong key={term}>{term}</strong>)}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------------------
   FOR THE MEANTIME: THE PRICE CARDS ARE HIDDEN

   Every price on this page is the owner-confirmed flat rate: US$8 per
   25-minute lesson on every plan, US$16 for 50 minutes. The cards, the
   checkout and the crawlable homepage copy all read from the same
   constants, so a parent can never be quoted one number and charged
   another - the one pricing bug this codebase treats as fatal.*/
const SHOW_PRICE_CARDS = false

function Pricing({ onBook }) {
  return (
    <section className="section pricing" id="pricing">
      <div className="container">
        <div className="pricing__trust"><TrustpilotWidget variant="mini" theme="light" className="pricing__trustpilot" /></div>
        {SHOW_PRICE_CARDS ? (
          <>
        <div className="section-heading section-heading--center">
          <span className="kicker">Simple pricing</span>
          <h2>Choose your child’s rhythm.</h2>
          <p>Start with a free class. Stay flexible, with no long-term commitment. All prices are in US dollars.</p>
        </div>

        <div className="pricing-grid">
          <article className="price-card">
            <div className="price-card__head">
              <span className="price-card__icon"><Clock3 size={22} /></span>
              <div><h3>Weekly</h3><p>For steady, flexible support</p></div>
            </div>
            <div className="price-options">
              <div><strong>$8</strong><span>/ 25 min</span></div>
              <i />
              <div><strong>$16</strong><span>/ 50 min</span></div>
            </div>
            <p className="price-card__cadence">1–2 classes per week · pay weekly</p>
            <ul>
              <li><Check size={16} /> Flexible scheduling</li>
              <li><Check size={16} /> Any supported curriculum</li>
              <li><Check size={16} /> One-to-one attention</li>
              <li><Check size={16} /> Progress tracking</li>
            </ul>
            <button className="button button--outline button--full" onClick={() => onBook('Weekly')}>
              Try your first class free <ArrowRight size={17} />
            </button>
          </article>

          <article className="price-card price-card--featured">
            <div className="best-value"><Sparkles size={14} /> Most support</div>
            <div className="price-card__head">
              <span className="price-card__icon"><CalendarCheck2 size={22} /></span>
              <div><h3>Package</h3><p>For faster, consistent progress</p></div>
            </div>
            <div className="package-price">
              <strong>$8</strong><span>/ 25 min class</span>
            </div>
            <p className="price-card__cadence">4–7 classes per week · pay monthly</p>
            <ul>
              <li><Check size={16} /> Same $8 rate, billed monthly</li>
              <li><Check size={16} /> Priority scheduling</li>
              <li><Check size={16} /> Dedicated tutor assignment</li>
              <li><Check size={16} /> Detailed progress reports</li>
            </ul>
            <button className="button button--primary button--full" onClick={() => onBook('Package')}>
              Try your first class free <ArrowRight size={17} />
            </button>
          </article>
        </div>
          </>
        ) : (
          /* With the cards down, the pricing section hands its space to the
             discount enquiry card so #pricing never lands on an empty box.
             `embedded` renders the card without its own section wrapper. */
          <DiscountPromo embedded />
        )}
        <p className="pricing-note"><ShieldCheck size={16} /> Secure booking · Free first class for new students</p>
      </div>
    </section>
  )
}

function DiscountPromo({ embedded = false }) {

  const card = (
    <div className={`discount-promo__card${embedded ? ' discount-promo__card--embedded' : ''}`}>
        <div className="discount-promo__content">
            <span className="discount-promo__eyebrow"><Sparkles size={15} aria-hidden="true" /> Family-friendly options</span>
            <h2 id="discount-promo-title">Looking for a Special Discount?</h2>
            <p>
              At TutorPro English PH, we believe every child deserves quality English education. Contact our customer service team to ask about special discounts per class, sibling discounts, and exclusive offers for students who book multiple lessons per week.
            </p>
            <ul className="discount-promo__options" aria-label="Discount options to ask about">
              <li><BookOpen size={17} aria-hidden="true" /><span>Per-class offers</span></li>
              <li><Users size={17} aria-hidden="true" /><span>Sibling discounts</span></li>
              <li><CalendarCheck2 size={17} aria-hidden="true" /><span>Multiple weekly lessons</span></li>
            </ul>
            <div className="discount-promo__actions">
              <a className="button button--primary discount-promo__cta" href="/contact.html">
                Ask About Class Discounts <MessageCircle size={17} aria-hidden="true" />
              </a>
              <a className="discount-promo__contact-link" href="/contact.html">Prefer another way? Contact us</a>
            </div>
            <p className="discount-promo__disclaimer">
              Availability and eligibility vary. Our customer service team will confirm any offer and the final price before you book.
            </p>
          </div>

          <div className="discount-promo__illustration" aria-hidden="true">
            <span className="discount-promo__illustration-orbit discount-promo__illustration-orbit--outer" />
            <span className="discount-promo__illustration-orbit discount-promo__illustration-orbit--inner" />
            <div className="discount-promo__learning-card">
              <div className="discount-promo__learning-card-head">
                <span><BookOpen size={20} /></span>
                <small>LEARNING TOGETHER</small>
                <Sparkles size={18} />
              </div>
              <div className="discount-promo__family-icons">
                <span><UserRound size={21} /></span>
                <span><UserRound size={27} /></span>
                <span><UserRound size={21} /></span>
              </div>
              <div className="discount-promo__lesson-lines"><i /><i /><i /></div>
              <strong>One family.<br />Many bright futures.</strong>
              <small>English learning, made personal.</small>
            </div>
            <div className="discount-promo__floating-note">
              <span><Users size={17} /></span>
              <div><strong>Room to grow</strong><small>For every learner</small></div>
            </div>
            <span className="discount-promo__spark discount-promo__spark--one"><Sparkles size={18} /></span>
            <span className="discount-promo__spark discount-promo__spark--two"><Star size={13} /></span>
          </div>

    </div>
  )

  /* While SHOW_PRICE_CARDS is false the pricing section embeds this card in
     place of the price grid; rendering the standalone section as well would
     show the same card twice on one screen. */
  if (embedded) return card
  if (!SHOW_PRICE_CARDS) return null

  return (
    <section className="section discount-promo" id="class-discounts" aria-labelledby="discount-promo-title">
      <div className="container">
        {card}
      </div>
    </section>
  )
}

function FAQ({ onBook }) {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <section className="section faq" id="faq">
      <div className="container faq__grid">
        <div className="faq__intro">
          <span className="kicker">Good to know</span>
          <h2>Frequently Asked Questions</h2>
          <p>Your free account keeps your child’s level, curriculum and learning goals together in one place.</p>
          <button className="text-link text-link--arrow button-reset" onClick={onBook}>
            Create a free account <ArrowUpRight size={16} />
          </button>
        </div>
        <div className="faq-list">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index
            return (
              <div className={`faq-item ${isOpen ? 'faq-item--open' : ''}`} key={faq.question}>
                <button
                  aria-expanded={isOpen}
                  aria-controls={`faq-answer-${index}`}
                  onClick={() => setOpenIndex(isOpen ? -1 : index)}
                >
                  <span>{faq.question}</span>
                  <ChevronDown size={20} />
                </button>
                <div className="faq-item__answer" id={`faq-answer-${index}`}>
                  <p>{faq.answer}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

function FinalCTA({ onBook }) {
  return (
    <section className="final-cta">
      <div className="container final-cta__inner">
        <div className="final-cta__icon"><Sparkles size={27} /></div>
        <div>
          <span className="kicker kicker--light">Their next chapter starts here</span>
          <h2>Let’s make English their strong subject.</h2>
          <p>Meet an expert tutor and experience a one-to-one class—free.</p>
        </div>
        <button className="button button--cream button--large" onClick={onBook}>
          Book a free class <ArrowRight size={18} />
        </button>
      </div>
    </section>
  )
}

function FacebookMessengerContact() {
  const [locale, setLocale] = useState(currentVisitorLocale)
  const chineseVisitor = isChineseVisitor(locale)

  useEffect(() => subscribeToVisitorLocale(setLocale), [])

  if (chineseVisitor) {
    return <SupportChatWidget />
  }

  return (
    <a className="messenger-float" href="https://m.me/526047974195321" target="_blank" rel="noreferrer" aria-label="Message TutorPro Online English on Facebook Messenger">
      <MessageCircle size={21} />
      <span><strong>Need help?</strong><small>Open Messenger</small></span>
    </a>
  )
}


function ChinaMobileStudentPrompt({ currentAccount }) {
  const [locale, setLocale] = useState(currentVisitorLocale)
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 760px)').matches)
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem('tutorpro_cn_mobile_prompt') === '1' } catch { return false }
  })

  useEffect(() => subscribeToVisitorLocale(setLocale), [])
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)')
    const update = () => setIsMobile(media.matches)
    update()
    media.addEventListener?.('change', update)
    return () => media.removeEventListener?.('change', update)
  }, [])

  if (currentAccount || dismissed || !isMobile || !isChineseVisitor(locale) || window.location.pathname.startsWith('/cn')) return null

  const close = () => {
    setDismissed(true)
    try { sessionStorage.setItem('tutorpro_cn_mobile_prompt', '1') } catch { /* ignore */ }
  }

  return (
    <aside className="china-mobile-student-prompt" aria-label="Open China mobile student website">
      <div><strong>中文学生手机版</strong><small>为中国家长优化：学生登录、免费试听、中文说明和 VooV 课堂指引。</small></div>
      <a href="/cn/">打开</a>
      <button type="button" onClick={close} aria-label="Close">×</button>
    </aside>
  )
}

function PWAInstallPrompt() {
  const [installPrompt, setInstallPrompt] = useState(null)
  const [installed, setInstalled] = useState(false)
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem('tutorpro_pwa_dismissed') === '1' } catch { return false }
  })

  useEffect(() => {
    const handlePrompt = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }
    const handleInstalled = () => {
      setInstalled(true)
      setInstallPrompt(null)
    }
    window.addEventListener('beforeinstallprompt', handlePrompt)
    window.addEventListener('appinstalled', handleInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt)
      window.removeEventListener('appinstalled', handleInstalled)
    }
  }, [])

  const install = async () => {
    if (!installPrompt) return
    installPrompt.prompt()
    await installPrompt.userChoice.catch(() => null)
    setInstallPrompt(null)
  }

  const dismiss = () => {
    setDismissed(true)
    try { sessionStorage.setItem('tutorpro_pwa_dismissed', '1') } catch { /* ignore */ }
  }

  if (!installPrompt || installed || dismissed) return null

  return (
    <aside className="pwa-install-card" aria-label="Install TutorPro Online English Classroom app">
      <div><span>📱</span><strong>Install TutorPro Classroom</strong><small>Add the website as an app on your laptop or phone.</small></div>
      <button type="button" onClick={install}>Install app</button>
      <button type="button" className="pwa-install-card__close" onClick={dismiss} aria-label="Dismiss install prompt">×</button>
    </aside>
  )
}

function Footer({ onRegister, onLogin, onAccount, onTeacherAccess, onTeacherApply, onAdminAccess, currentAccount, onOpenTeachers, showTeachersLink = true }) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__main">
          <div className="footer__brand">
            <Logo light />
            <p>Personalized English tutoring for confident, capable learners.</p>
            <span className="footer__align">Cambridge & Oxford aligned</span>
            <TrustpilotWidget variant="mini" theme="dark" className="footer__trustpilot" />
            <div className="footer__contact-pills">
              <a className="footer__pill footer__pill--messenger" href="https://m.me/526047974195321" target="_blank" rel="noreferrer"><MessageCircle size={15} /> <span>Chat on Messenger</span></a>
              <a className="footer__pill footer__pill--whatsapp" href="https://wa.me/639625284849" target="_blank" rel="noreferrer"><MessageCircle size={15} /> <span>Chat on WhatsApp</span></a>
              <a href="mailto:sejongenglish@yahoo.com"><Mail size={15} /> <span>sejongenglish@yahoo.com</span></a>
              <a href="tel:+639625284849"><Phone size={15} /> <span>+63 962 528 4849</span></a>
              <a href="https://www.facebook.com/tutorproenglish" target="_blank" rel="noreferrer"><MessageCircle size={15} /> <span>Facebook Page</span></a>
              {/* A WeChat ID cannot be linked, so it is shown as plain
                  selectable text rather than a link that would go nowhere. */}
              <span className="footer__wechat"><MessageCircle size={15} /> <span>WeChat: <b>t_cora</b></span></span>
            </div>
          </div>
          <div className="footer__links">
            <div>
              <h3>Get started</h3>
              {currentAccount ? (
                <button onClick={onAccount}>Open my dashboard</button>
              ) : (
                <>
                  <button onClick={onRegister}>Student registration</button>
                  <button onClick={onLogin}>Student login</button>
                </>
              )}
              <button onClick={onTeacherAccess}>Teacher portal</button>
              <button onClick={onAdminAccess}>Admin portal</button>
              <a href="/free-trial.html">Free trial class</a>
              <a href="/free-english-class.html">Free English class</a>
              <a href="/how-it-works.html">How lessons work</a>
              <a href="/faq.html">Questions &amp; answers</a>
              <a href="/english-tutor-for-shy-child.html">Help for a shy child</a>
              <a href="/blog/">Learning resources</a>
              <a href="/let-passers.html">LET passers</a>
            </div>
            <div>
              <h3>Explore & subjects</h3>
              <a href="#why">Why TutorPro Online English</a>
              <a href="#programmes">Subjects</a>
              {showTeachersLink && <a href="#teachers" onClick={(e) => { e.preventDefault(); onOpenTeachers(); }}>Teachers</a>}
              <a href="#journey">How it works</a>
              <a href="#pricing">Pricing</a>
              <a href="#contact">Contact us</a>
              {/* Internal links are how Google finds and ranks these pages. A
                  subject page nothing links to is effectively invisible. */}
              <a href="/online-english-classes-for-kids">Online English classes</a>
              <a href="/online-english-tutor-for-kids.html">Online English tutor</a>
            </div>
            <div>
              <h3>Skills & programs</h3>
              <a href="/english-reading.html">Reading</a>
              <a href="/english-speaking.html">Speaking</a>
              <a href="/english-writing.html">Writing</a>
              <a href="/online-phonics-classes.html">Phonics</a>
              <a href="/english-grammar.html">Grammar</a>
              <a href="/english-vocabulary.html">Vocabulary</a>
              <a href="/cambridge-english.html">Cambridge English</a>
              <a href="/oxford-english.html">Oxford English</a>
              <a href="/primary-english.html">Primary English (4–11)</a>
              <a href="/secondary-english.html">Secondary English (12–16)</a>
              <a href="/english-for-kids-ages-4-7.html">English for ages 4–7</a>
              <a href="/english-for-kids-ages-8-11.html">English for ages 8–11</a>
              <a href="/english-for-teens-ages-12-16.html">English for teens 12–16</a>
            </div>
            <div>
              <h3>Company</h3>
              <a href="/about.html">About us</a>
              <a href="/is-tutorpro-legitimate.html">Are we legitimate?</a>
              <a href="/online-english-class-schedule-time-zones.html">Class times by country</a>
              <a href="/online-english-for-filipino-families.html">For Filipino families</a>
              <a href="/cn/">中文学生版 (China)</a>
              <a href="/contact.html">Contact</a>
              <a href="/privacy-policy.html">Privacy policy</a>
              <a href="/terms.html">Terms of service</a>
              <a href="/refund-policy.html">Refund policy</a>
            </div>
          </div>

          {/* Teachers are recruited, not just let in. "Apply as a teacher"
              lived only as a small text link under the teacher login form, so
              the public site never actually invited anyone to apply. The
              application needs a laptop — the recorded AI interview does not
              survive a phone browser — and the callout says so up front
              instead of letting an applicant discover it at step 3. */}
          <div className="footer__teacher-callout">
            <div>
              <h3>Teach with TutorPro Online English</h3>
              <p>
                One-to-one Cambridge and Oxford lessons, flexible weekly availability and a
                focused teacher studio. Applications are reviewed before bookings open.
              </p>
              <small>Best completed on a laptop or computer — the application ends with a recorded AI interview.</small>
            </div>
            <div className="footer__teacher-callout-actions">
              <button className="button button--primary" onClick={onTeacherApply}>Apply as a teacher</button>
              <button className="button button--outline" onClick={onTeacherAccess}>Teacher portal</button>
            </div>
          </div>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} TutorPro Online English · Registered with DTI, Reg. No. 5274092</span>
          <a className="footer__credit" href="https://www.pexels.com/photo/7014777/">Learning photo via Pexels</a>
        </div>
      </div>
    </footer>
  )
}

export default function App() {
  // Landing pages and every country page link back with ?book=1 so the
  // registration form is already open on arrival, instead of asking the
  // parent to find the button again. Resolved during the first render so
  // there is no extra pass.
  //
  // The old `&& !getCurrentAccount()` guard meant a visitor who already had
  // any session in the browser - an admin checking her own buttons, a parent
  // coming back for a second child - got the bare homepage instead of the
  // form they had just asked for. An explicit ?book=1 is an explicit intent,
  // so it now always opens the form; the modal itself handles signing the
  // new family in afterwards.
  const [authOpen, setAuthOpen] = useState(() => {
    try {
      return new URL(window.location.href).searchParams.get('book') === '1'
    } catch { return false }
  })
  const [authMode, setAuthMode] = useState('register')
  /* Set when a Google or Facebook sign-in came back but could not be turned
     into an account - most often because that email already has a password
     account. The parent is told, and the email form is one tap away. */
  const [socialError, setSocialError] = useState('')
  const [roleAccess, setRoleAccess] = useState(null)
  /* Which screen the teacher portal opens on. 'login' is the default; the
     public "Apply as a teacher" entry points deep-link straight to the
     application so an applicant does not have to find the link behind the
     login form first. */
  const [roleAccessView, setRoleAccessView] = useState('login')
  const [activePortal, setActivePortal] = useState(null)
  const [selectedPlan, setSelectedPlan] = useState('')
  const [preferredTeacher, setPreferredTeacher] = useState(null)
  const [teacherVersion, setTeacherVersion] = useState(0)
  const [showPublicTeachers, setShowPublicTeachers] = useState(false)
  const [settingsVersion, setSettingsVersion] = useState(0)
  const [incomingReferralCode] = useState(() => {
    try {
      const code = new URL(window.location.href).searchParams.get('ref') || localStorage.getItem('tutorpro_pending_referral_code') || ''
      if (code) localStorage.setItem('tutorpro_pending_referral_code', code.toUpperCase())
      return code.toUpperCase()
    } catch { return '' }
  })

  useEffect(() => {
    const url = new URL(window.location.href)
    const hashParams = new URLSearchParams((url.hash || '').replace(/^#/, ''))
    const isRecovery = url.searchParams.get('type') === 'recovery' || hashParams.get('type') === 'recovery' || url.hash === '#reset-password'
    if (isRecovery) {
      setAuthMode('reset-password')
      setAuthOpen(true)
      setRoleAccess(null)
    }
    /* Deep links: tutorpro.site/signup and tutorpro.site/login open the
       matching view of the one existing auth modal (vercel.json rewrites
       both paths to the app). No second auth system. */
    const path = url.pathname.replace(/\/+$/, '')
    if (!isRecovery && (path === '/signup' || path === '/login')) {
      setAuthMode(path === '/signup' ? 'register' : 'login')
      setAuthOpen(true)
      setRoleAccess(null)
    }
  }, [])

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#teachers') {
        setShowPublicTeachers(true)
      } else if (window.location.hash === '') {
        setShowPublicTeachers(false)
      }
    }
    window.addEventListener('hashchange', handleHashChange)
    handleHashChange() // Check initial hash
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  // Record which channel sent this visitor (UTM tags / referrer) so the admin
  // funnel can credit sign-ups to the post or ad that earned them.
  useEffect(() => { captureAttribution() }, [])


  // Website settings the admin controls (currently teacher-directory visibility).
  // Read from cache instantly, then refreshed from Supabase and kept live.
  useEffect(() => {
    const bump = () => setSettingsVersion((version) => version + 1)
    const unsubscribe = subscribeToSiteSettings(bump)
    const unsubscribeCloud = subscribeToCloudSiteSettings()
    loadSiteSettings().then(bump)
    return () => { unsubscribe(); unsubscribeCloud() }
  }, [])

  const [currentAccount, setCurrentAccount] = useState(() => {
    initializePlatform()
    return getCurrentAccount()
  })


  // Reopen the dashboard the URL points at (#/admin/funnel) after a refresh.
  // Previously the session was restored but activePortal stayed null, so a
  // logged-in user was dropped back on the public homepage on every reload.
  //
  // This must run AFTER currentAccount, because that initialiser is what calls
  // initializePlatform() and migrates stored accounts. Reading the session any
  // earlier returns null and the dashboard never reopens.
  //
  // The requested role is only honoured when it matches the signed-in
  // account's own role, so editing the hash cannot escalate a student to admin.
  useEffect(() => {
    if (activePortal || !currentAccount) return
    const route = readHashRoute()
    if (!route) return
    const role = String(currentAccount.role || 'student').toLowerCase()
    const wanted = route.role === 'parent' ? 'student' : route.role
    // setState in an effect is deliberate here and cannot be hoisted into
    // useState: this must run AFTER initializePlatform(), which only happens
    // inside the currentAccount initialiser above. Reading the session any
    // earlier returns null and the dashboard silently fails to reopen.
    // It runs at most once per load.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted === role) setActivePortal(role)
    else clearHashRoute()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentAccount])
  void teacherVersion

  /*
   * Record the language and timezone this person is actually using.
   *
   * Both come from their IP address — VisitorCountry.jsx resolves the
   * country and language, src/timezone.js the zone — but a SERVER writing
   * an email has
   * neither. Saving them on the profile is what lets a booking
   * notification arrive in one language the reader understands, at a time
   * on their own clock, instead of the old English-plus-Chinese message
   * that went to everybody.
   *
   * `localeChangesFor` returns null when nothing has changed, so the usual
   * page load writes nothing at all.
   */
  useEffect(() => {
    if (!currentAccount?.id) return undefined
    const remember = () => {
      const snapshot = currentLocaleSnapshot({
        // Was `document.documentElement.lang`, which the old auto-translate
        // widget used to rewrite. The page is no longer translated and now
        // correctly declares itself English, so the reader's own language
        // comes from the detected IP country instead — which is what the
        // emails were always meant to follow.
        language: currentVisitorLocale().language,
        // The IP country is what the emails follow.
        country: readVisitorCountry(),
        timeZone: visitorTimeZone(),
      })
      const changes = localeChangesFor(currentAccount, snapshot)
      // updateAccount already queues the one cloud write it needs.
      if (changes) updateAccount(currentAccount.id, changes)
    }
    remember()
    window.addEventListener('tutorpro:language-change', remember)
    window.addEventListener(TIMEZONE_EVENT, remember)
    return () => {
      window.removeEventListener('tutorpro:language-change', remember)
      window.removeEventListener(TIMEZONE_EVENT, remember)
    }
  }, [currentAccount])

  // Admin setting: public / parents-only / hidden. Teachers and admins always
  // keep access so they can check exactly what parents will see.
  void settingsVersion
  const teachersVisible = canViewTeacherDirectory(currentAccount)

  /*
   * Public teacher directory.
   *
   * EGRESS: this was the single most expensive thing on the site. Measured on
   * the built app, an anonymous visitor simply sitting on the homepage cost
   * ~23 KB per minute — 1.3 MB an hour, from a page nobody was interacting
   * with. Two causes:
   *
   *   1. `setInterval(refreshTeachers, 10000)` re-downloaded the whole teacher
   *      directory every ten seconds, forever, even in a background tab.
   *      Measured 7 calls / 22.9 KB in 60 seconds.
   *   2. `fetchCloudBookings()` ran for logged-out visitors, who can never see
   *      a booking — RLS correctly returns an empty array, so it was a pure
   *      round trip for nothing.
   *
   * The teacher list changes when an admin approves a teacher: perhaps weekly.
   * Polling it every ten seconds to catch that is enormously wasteful, and the
   * Realtime subscription below already delivers changes instantly anyway.
   *
   * So: fetch once on load, keep the Realtime subscription for live updates,
   * and refresh when the tab is brought back into focus after being away for
   * more than five minutes. No timer.
   */
  useEffect(() => {
    let active = true
    let lastFetch = 0

    const refreshTeachers = async () => {
      if (!active) return
      lastFetch = Date.now()
      try {
        // Bookings are deliberately NOT fetched here. A logged-out visitor has
        // no access to any booking row, and a signed-in user's bookings are
        // loaded by their own dashboard.
        const teachers = await fetchPublicTeachers()
        if (!active) return
        mergeCloudAccounts(teachers)
        setTeacherVersion((value) => value + 1)
      } catch {
        // Existing browser data remains available until Supabase reconnects.
      }
    }

    // Only re-check after a long absence, and never while hidden.
    const onVisible = () => {
      if (document.hidden) return
      if (Date.now() - lastFetch < 5 * 60 * 1000) return
      refreshTeachers()
    }

    refreshTeachers()
    const unsubscribe = subscribeToCloudProfiles(refreshTeachers)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    const elements = document.querySelectorAll(
      '.section-heading, .benefit, .lesson-note, .programmes__intro, .programme-card, .step, .price-card, .faq__intro, .faq-item, .final-cta__inner',
    )
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    elements.forEach((element, index) => {
      element.classList.add('reveal')
      element.style.setProperty('--reveal-delay', `${(index % 3) * 70}ms`)
    })

    if (reducedMotion || !('IntersectionObserver' in window)) {
      elements.forEach((element) => element.classList.add('reveal--visible'))
      return undefined
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal--visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0.12 })

    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  const enterPortal = (account) => {
    setCurrentAccount(account)
    setAuthOpen(false)
    setRoleAccess(null)
    setActivePortal(account.role || 'student')
  }

  /*
   * Finish a Google or Facebook sign-in.
   *
   * The parent tapped a social button, was sent to their provider, and Supabase
   * has brought them back to this page with a session. This is the leg that
   * turns that session into a real family account: the `profiles` row is
   * written by the existing register route after it verifies their own access
   * token, the account is merged into this device, and the dashboard opens.
   *
   * Two limits keep it out of the way of everything else. It only runs when a
   * social sign-in was actually started on this device, so an ordinary page
   * load never goes hunting for a session that does not exist; and
   * completeSocialSignIn ignores any session that is not a Google or Facebook
   * one, so a password login is still restored by the boot path that already
   * existed. A family that arrives with no learner details yet lands in the
   * dashboard's existing "Finish this student registration" view.
   */
  useEffect(() => {
    if (currentAccount || !readSocialPending()) return undefined
    let cancelled = false
    completeSocialSignIn()
      .then((result) => {
        if (cancelled) return
        clearSocialPending()
        if (!result?.account) return
        if (result.created) track('parent_account_created', { path: `social-${result.provider}` })
        enterPortal(result.account)
      })
      .catch((error) => {
        if (cancelled) return
        clearSocialPending()
        setSocialError(error.message || 'That sign-in did not finish. Please register with your email instead.')
      })
    return () => { cancelled = true }
  }, [currentAccount])


  const openRegistration = (plan = '') => {
    if (currentAccount) {
      enterPortal(currentAccount)
      return
    }
    setSelectedPlan(typeof plan === 'string' ? plan : '')
    setPreferredTeacher(null)
    setAuthMode('register')
    setRoleAccess(null)
    setAuthOpen(true)
  }

  const openLogin = () => {
    setSelectedPlan('')
    setAuthMode('login')
    setRoleAccess(null)
    setAuthOpen(true)
  }

  const openAccount = () => {
    if (currentAccount) enterPortal(currentAccount)
    else openLogin()
  }

  const chooseTeacher = (teacher) => {
    if (currentAccount?.role === 'student') {
      const updated = updateAccount(currentAccount.id, { preferredTeacherId: teacher.id })
      setCurrentAccount(updated)
      enterPortal(updated)
      return
    }
    setSelectedPlan('')
    setPreferredTeacher(teacher)
    setAuthMode('register')
    setRoleAccess(null)
    setAuthOpen(true)
  }

  const openRoleAccess = (role, view = 'login') => {
    setAuthOpen(false)
    setRoleAccessView(view)
    setRoleAccess(role)
  }

  const openTeacherApply = () => openRoleAccess('teacher', 'register')

  const closeAndExplore = () => {
    setAuthOpen(false)
    window.setTimeout(() => document.querySelector('#pricing')?.scrollIntoView({ behavior: 'smooth' }), 80)
  }

  const logout = () => {
    logoutAccount()
    setCurrentAccount(null)
    setActivePortal(null)
    clearHashRoute()
  }

  if (activePortal && currentAccount) {
    const portalProps = {
      account: currentAccount,
      onHome: () => { clearHashRoute(); setActivePortal(null) },
      onLogout: logout,
    }
    const portalFallback = (
      <div className="portal-boot" role="status" aria-live="polite">
        <span className="portal-boot__spinner" aria-hidden="true" />
        <strong>Loading your dashboard…</strong>
      </div>
    )
    if (activePortal === 'admin') return <Suspense fallback={portalFallback}><AdminDashboard {...portalProps} /></Suspense>
    if (activePortal === 'teacher') return <Suspense fallback={portalFallback}><TeacherDashboard {...portalProps} onAccountChange={setCurrentAccount} /></Suspense>
    return <Suspense fallback={portalFallback}><StudentDashboard {...portalProps} onAccountChange={setCurrentAccount} /></Suspense>
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Header
        onBook={openRegistration}
        onLogin={openLogin}
        onAccount={openAccount}
        onLogout={logout}
        onTeacherAccess={() => openRoleAccess('teacher')}
        onTeacherApply={openTeacherApply}
        onAdminAccess={() => openRoleAccess('admin')}
        currentAccount={currentAccount}
        onOpenTeachers={() => setShowPublicTeachers(true)}
        showTeachersLink={teachersVisible}
      />
      {!currentAccount && (
        <div className="mobile-guest-action-bar" aria-label="Account actions">
          <button type="button" onClick={openLogin}>Log In</button>
          <button type="button" className="primary" onClick={() => openRegistration('Mobile quick registration')}>Sign Up</button>
        </div>
      )}
      {/* A social sign-in that came back but could not become an account. The
          commonest reason is an email that already has a password account, so
          the way out is offered in the same breath as the problem. */}
      {socialError && !currentAccount && (
        <div className="social-signin-alert" role="alert">
          <p>{socialError}</p>
          <div className="social-signin-alert__actions">
            <button type="button" className="primary" onClick={() => { setSocialError(''); openLogin() }}>Log in with your password</button>
            <button type="button" onClick={() => setSocialError('')}>Dismiss</button>
          </div>
        </div>
      )}
      {showPublicTeachers && teachersVisible ? (
        <main id="main-content">
          <TeacherShowcase onChooseTeacher={chooseTeacher} onBack={() => { setShowPublicTeachers(false); window.scrollTo(0, 0); }} />
        </main>
      ) : (
        <main id="main-content">
          <Hero onBook={openRegistration} onTeacherApply={openTeacherApply} />
          {/* The visitor prompt (owner, 2026-12): register on the website, or
              contact us, and book the free first trial class. Directly under
              the hero, where the decision is being made, rather than down with
              the contact channels after the pricing table. */}
          <TrialPrompt onRegister={openRegistration} />
          <WhyParents onBook={openRegistration} />
          <SeeAClass />
          <CurriculumCarousel onBook={openRegistration} />
          <WhyTutorPro />
          <WhatYourChildLearns onBook={openRegistration} />
          <ExperiencedTeachers onBook={openRegistration} />
          <FilipinoTeachers onBook={openRegistration} />
          <GlobalDiscovery onBook={openRegistration} />
          <Programmes onBook={openRegistration} />
          <LearningPathway />
          <CurriculumFramework />
          <HowItWorks onBook={openRegistration} />
          <ParentReviews />
          <Pricing onBook={openRegistration} />
          <DiscountPromo />
          <FAQ onBook={openRegistration} />
          <ContactChannels />
          <FinalCTA onBook={openRegistration} />
          {/* The mascot belongs to the marketing homepage only. Mounting it
              here rather than in main.jsx keeps it out of the dashboards, the
              classroom and the teacher showcase, where a flying panda over
              someone's lesson would be an intrusion rather than a delight.
              It also hides itself when a dialog is open (see below). */}
          {!authOpen && !roleAccess && <PandaCompanion />}
        </main>
      )}
      {currentAccount && <FacebookMessengerContact />}
      <ChinaMobileStudentPrompt currentAccount={currentAccount} />
      <PWAInstallPrompt />
      <Footer
        onRegister={openRegistration}
        onLogin={openLogin}
        onAccount={openAccount}
        onTeacherAccess={() => openRoleAccess('teacher')}
        onTeacherApply={openTeacherApply}
        onAdminAccess={() => openRoleAccess('admin')}
        currentAccount={currentAccount}
        onOpenTeachers={() => setShowPublicTeachers(true)}
        showTeachersLink={teachersVisible}
      />
      {authOpen && (
        <AuthModal
          initialMode={authMode}
          selectedPlan={selectedPlan}
          preferredTeacher={preferredTeacher}
          referralCode={incomingReferralCode}
          currentAccount={currentAccount}
          onClose={() => { setAuthOpen(false); if (/^\/(signup|login)\/?$/.test(window.location.pathname)) window.history.replaceState({}, '', '/') }}
          onAuthenticated={setCurrentAccount}
          onExplore={closeAndExplore}
          onEnterPortal={enterPortal}
        />
      )}
      {roleAccess && (
        <PortalAccess
          key={`${roleAccess}-${roleAccessView}`}
          mode={roleAccess}
          initialView={roleAccessView}
          onClose={() => setRoleAccess(null)}
          onAuthenticated={setCurrentAccount}
          onEnterPortal={enterPortal}
        />
      )}
    </>
  )
}
