import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StudentRulesPanel } from './StudentRules.jsx'
import { createPortal } from 'react-dom'
import {
  AlertTriangle,
  ArrowRight,
  AudioLines,
  Award,
  BadgeCheck,
  Ban,
  Bell,
  BookOpen,
  Bot,
  CalendarCheck2,
  CalendarDays,
  Copy,
  CalendarPlus,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock3,
  CloudUpload,
  Coins,
  Download,
  Eye,
  ExternalLink,
  FileText,
  FileUp,
  Film,
  Flame,
  Gamepad2,
  Gift,
  GraduationCap,
  Globe2,
  HardDrive,
  Headphones,
  Home,
  KeyRound,
  Languages,
  LayoutDashboard,
  MailCheck,
  LogOut,
  Maximize2,
  Menu,
  Minimize2,
  MessageSquareText,
  MoreHorizontal,
  Paperclip,
  Plus,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Search,
  Trash2,
  TriangleAlert,
  TrendingUp,
  Upload,
  UserCheck,
  UserRound,
  Users,
  Video,
  Volume2,
  X,
  XCircle,
  MoonStar,
  Sun,
} from 'lucide-react'
import {
  addStudentLearner,
  createTeacherByAdmin,
  relinkTeacherAccount,
  getAccountById,
  getAccounts,
  getApprovedTeachers,
  mergeCloudAccounts,
  removeStudentAccount,
  removeStudentLearner,
  removeTeacherAccount,
  syncPendingCloudProfile,
  updateAccount,
  updateLearnerAccess,
  updateLocalAccount,
  updateStudentProfile,
  updateTeacherProfile,
  waitForCloudProfileSync,
} from './auth.js'
import { track } from '@vercel/analytics'
import { createBooking, deleteBooking, expandLessonsAcrossMonth, getBookings, getBookingStats, learnerHasUsedTrial, mergeCloudBookings, MONTHLY_BOOKING_CAP, rateCompletedBooking, reassignTeacherBookings, removeStudentBookingData, removeTeacherBookingData, saveTeacherFeedback, syncBookingNow, updateBooking } from './bookings.js'
import { downloadBookingCalendar } from './bookingCalendar.js'
import { notifyBookingParticipants, pingBookingEmailTemplate } from './bookingNotifications.js'
import { ProfilePhoto, IntroVideo } from './ProfileMedia.jsx'
import PracticeWordSpeaker, { PracticeWordChip, speakPracticeWord } from './PracticeWordSpeaker.jsx'
import AnnouncementBanner from './AnnouncementBanner.jsx'
import WelcomeMessage from './WelcomeMessage.jsx'
/*
 * Lazily loaded and only behind the classroom flag. A static import would pull
 * classroomRecording.js (and its Supabase Storage calls) into the main
 * dashboard bundle even though the player is never rendered while the
 * classroom is disabled.
 */
/*
 * The classroom-only components are imported through a single indirection in
 * classroomLazy.js. Keeping the `import()` expressions in one module that is
 * itself swapped out when the feature is off is what actually removes the
 * chunks: a ternary around `lazy(() => import(...))` is NOT enough, because
 * Rollup still records the dynamic import as reachable (verified — the built
 * Dashboards chunk still referenced OnlineClassroom-*.js).
 */
const RecordingPlayback = classroomComponents.RecordingPlayback
import { qrDataUri } from './qrCode.js'
import { attendanceSummary, formatPresence, punctuality } from './classroomAttendance.js'
import { CLASSROOM_COMING_SOON_LABEL, CLASSROOM_COMING_SOON_NOTE, CLASSROOM_ENABLED, CLASSROOM_REGION_NOTE, classroomEntryState, classroomRegionNotice } from './classroomFeature.js'
import { CLOUD_SYNC_INTERVAL_MS, createCloudSyncScheduler } from './cloudSyncPolicy.js'
import { OFFERED_SUBJECTS, SUBJECTS, DEFAULT_SUBJECT_ID, focusOptionsFor, resolveSubject, subjectName, TEACHER_SPECIALIZATIONS, teacherTeachesSubject } from './subjects.js'
import { fetchThread, listDirectConversations, markThreadRead, mergeThread, readLocalThread, sendDirectMessage, subscribeToDirectMessages } from './directMessages.js'
import { classroomComponents } from './classroomLazy.js'
import { BookingsMonthCalendar, nearestBookingKey } from './TeacherBookingsCalendar.jsx'
const AdminReviewsPanel = lazy(() => import('./AdminReviewsPanel.jsx'))
const AdminWebsitePanel = lazy(() => import('./AdminWebsitePanel.jsx'))
const AdminFunnelPanel = lazy(() => import('./AdminFunnelPanel.jsx'))
const AdminFollowUpPanel = lazy(() => import('./AdminFollowUpPanel.jsx'))
const AdminLinkBuilder = lazy(() => import('./AdminLinkBuilder.jsx'))
import { ANNOUNCEMENT_LIFETIME_DAYS, LANGUAGE_LABELS, announcementCountdownLabel, clearCloudAnnouncements, getAnnouncements, languageForCountry, loadCloudAnnouncements, publishCloudAnnouncement, removeCloudAnnouncement, saveAnnouncement, translateAnnouncementBatch } from './announcements.js'
import { TIMEZONE_EVENT, formatViewerTime, lessonHasPassed, schoolSlotForViewerCell, timezoneDescription, timezoneLabel, viewerDateKey, viewerNeedsConversion, visitorTimeZone } from './timezone.js'
/*
 * The classroom is loaded ONLY when the feature flag is on. Keeping the
 * lazy() call behind the flag means that when the classroom is disabled the
 * import is never executed, so the ~877 kB OnlineClassroom chunk and the
 * ~1,031 kB Tencent TRTC SDK chunk are never fetched, and none of the
 * Realtime, Storage or Edge Function code inside them can run.
 */
const OnlineClassroom = classroomComponents.OnlineClassroom
const CoursewareManager = lazy(() => import('./CoursewareManager.jsx'))
const LetDocsManager = lazy(() => import('./LetDocsManager.jsx'))
import SupportChatWidget from './SupportChatWidget.jsx'
import RoleErrorBoundary from './RoleErrorBoundary.jsx'
import { onHashRouteChange, readHashRoute, writeHashRoute } from './hashRoute.js'
import { deleteProfileMediaOwner, getProfileMedia, saveProfileMedia } from './media.js'
import { fetchCloudBookings, subscribeToCloudBookings } from './cloudBookings.js'
import ParentTeacherReviews from './ParentTeacherReviews.jsx'
import { cloudSyncEnabled, fetchCloudProfiles, fetchPublicTeachers, restoreCloudProfile, subscribeToCloudProfiles, updateCloudProfile, verifyCloudAdmin } from './cloudProfiles.js'
import { captureFamily, discardFamily, listFamilyTrash, restoreFamily } from './accountTrash.js'
import { photoFileToDataUrl, shareTeacherPhoto } from './teacherPhotos.js'
import { recoveryStateFor, saveRecoveryEmail } from './recoveryEmail.js'
import { deleteTestAccounts, listTestAccounts } from './testAccounts.js'
import { checkSyncHealth, syncHealthMessage } from './syncHealth.js'
import { formatDateKey, HALF_HOUR_TIMES, makeSlotKey, minutesToTime, timeToMinutes, weekDates, weekdayIndex } from './schedule.js'
import { notifySupportReply, downloadSupportAttachment, fetchAdminSupportConversations, fetchAdminSupportThread, groupSupportConversationsByEmail, sendAdminSupportMessage, setSupportConversationStatus, uploadAdminSupportAttachment } from './supportChat.js'
import { translateSupportText } from './supportTranslation.js'
import { createHomework, getHomework, HOMEWORK_TYPES, homeworkStats, removeHomework, updateHomework } from './homework.js'
import { getLibraryBookmarks, getRecommendedLibraryResources, LIBRARY_CATEGORIES, searchLibraryResources, toggleLibraryBookmark } from './library.js'
import { currentVisitorLocale, isChineseVisitor, isKoreanVisitor, subscribeToVisitorLocale } from './visitorLocale.js'
import { supabase } from './supabaseClient.js'
import { getAmbassadorLevel, getNextAmbassadorLevel, getReferralCode, getReferralLink, getReferralStats, getShareTargets, referralActivity } from './referrals.js'
import { BADGE_CATALOG, DAILY_MISSIONS, addBadge, addReward, canClaimMission, claimMission, deriveAutomaticBadges, getRewardProfile, rewardProgress } from './rewards.js'
import { buildLearningReport, skillLabel } from './learningReports.js'
import { MARKETING_TEMPLATES, campaignStats, readCampaignLog, saveCampaignLog } from './marketing.js'
import { buildBackup, downloadBackup, estimateDatabaseBytes, formatBytes, upgradeVerdict, FREE_TIER } from './backup.js'
import { describePaymentError } from './paymentErrors.js'
import { INVITE_CODE_MINUTES, createTeacherWithPassword, inviteTeacherByEmail, isValidEmail } from './teacherInvites.js'
import { describeTeacherCreateError, describeTeacherLogin, hasSharedLogin, suggestTemporaryPassword, teachersWithoutLogin, validateTeacherDetails } from './teacherAccounts.js'
import { noticeSegments, readDismissedTeacherNotices, rememberDismissedTeacherNotice, shouldShowApplicationNotice } from './teacherApplicationNotice.js'
import { TEACHER_SHIFTS, buildShiftSlots, teacherShift } from './teacherShifts.js'
import { compileStudentRegistrations, registrationDateLabel, registrationsToCsv } from './registrationReport.js'
import { MAX_DISCOUNT_PERCENT, RATE_PRESETS, describeStudentPricing, resolveStudentPrice, studentPricing, validateDiscountInput, validateRateInput } from './discounts.js'
import { MAX_REQUEST_SESSIONS, activePaymentRequest, buildPaymentRequest, cancelPaymentRequest, describePaymentRequest, settledPaymentRequest, suggestedRequestAmount, validatePaymentRequestInput } from './paymentRequests.js'
import ContactFallback from './ContactFallback.jsx'

const StudentGames = lazy(() => import('./StudentGames.jsx'))
const EnglishAdventure = lazy(() => import('./EnglishAdventure.jsx'))
const assetUrl = (path) => `${import.meta.env.BASE_URL}${path}`
const today = () => formatDateKey(new Date())
const displayName = (account) => account.parentName || account.fullName || 'TutorPro Online English user'
/**
 * First name for a greeting, never throwing.
 *
 * `account.parentName.split(' ')` crashed the ENTIRE student dashboard for any
 * account without a parent name — the error boundary replaced the whole page,
 * so the payment button never rendered at all. A missing display name must
 * degrade to a plain greeting, never take the dashboard down with it.
 */
const firstName = (account = {}) => {
  const full = account.parentName || account.fullName || ''
  const first = String(full).trim().split(/\s+/)[0]
  return first || 'there'
}
// A default parameter only covers `undefined`, so a null name from the
// database still threw here. Coerced instead.
const initials = (name) => String(name || '').split(' ').filter(Boolean).map((word) => word[0]).join('').slice(0, 2).toUpperCase()
const COUNTRY_NAMES = typeof Intl !== 'undefined' && Intl.DisplayNames
  ? new Intl.DisplayNames(['en'], { type: 'region' })
  : null

function countryLabel(country) {
  const code = String(country || '').toUpperCase()
  if (!/^[A-Z]{2}$/.test(code)) return 'Location unavailable'
  try { return COUNTRY_NAMES?.of(code) || code } catch { return code }
}

/**
 * Which country bucket a family belongs to.
 *
 * One definition, used by the summary pills, the filter and the grouped
 * table, so a family can never be counted under one country and listed
 * under another. Anything that is not a two-letter ISO code - missing,
 * blank, or left over from before the site recorded a country - becomes
 * UNKNOWN rather than disappearing from the list.
 */
/*
 * A stable colour for a family's initials.
 *
 * Every avatar used the same pale blue, so a list of twenty families read
 * as twenty identical grey dots and the eye had nothing to anchor to.
 * Deriving the tone from the name means the same family keeps the same
 * colour everywhere, and the palette is fixed so nothing clashes.
 */
function avatarTone(name) {
  const source = String(name || '')
  let hash = 0
  for (let index = 0; index < source.length; index += 1) hash = (hash * 31 + source.charCodeAt(index)) >>> 0
  return ['violet', 'blue', 'teal', 'amber', 'rose', 'green'][hash % 6]
}

function studentCountryKey(student) {
  const country = String(student?.registrationCountry || '').toUpperCase()
  return /^[A-Z]{2}$/.test(country) ? country : 'UNKNOWN'
}

/*
 * The two-letter country code, drawn as a small chip.
 *
 * This used to return a flag emoji built from regional indicator letters.
 * Windows ships no flag glyphs at all and many Linux builds ship none
 * either, so on those machines the admin saw two empty boxes beside every
 * family instead of a flag — the same fault that had already been removed
 * from the rest of the dashboard. Two letters render identically
 * everywhere, and are what an administrator actually reads anyway.
 */
function CountryMark({ country }) {
  const code = String(country || '').toUpperCase()
  const known = /^[A-Z]{2}$/.test(code)
  return <span className={`country-mark${known ? '' : ' country-mark--unknown'}`} aria-hidden="true">{known ? code : '—'}</span>
}

const LEARNING_GOALS = [
  'Speaking with confidence',
  'Reading comprehension',
  'Writing and grammar',
  'Schoolwork and exam support',
  'Build an all-round foundation',
]
const WEEKLY_SESSION_OPTIONS = [1, 2, 3]
const MONTHLY_PACKAGE_OPTIONS = [3, 4, 5, 6, 7]
const MONTHLY_BILLING_WEEKS = 4
const MAX_CUSTOM_WEEKLY_SESSIONS = 12
// Must match api/_paypal.js exactly. scripts/test-pricing.mjs enforces it.
const SESSION_RATE_STANDARD = 8
const SESSION_RATE_PACKAGE = 8
const PACKAGE_MIN_SESSIONS = 4
const LONG_LESSON_MULTIPLIER = 2
const weeklySessionRate = (sessions) => Number(sessions) < PACKAGE_MIN_SESSIONS ? SESSION_RATE_STANDARD : SESSION_RATE_PACKAGE
const planSessionRate = (billingPlan, sessions) => weeklySessionRate(sessions)
const planCreditCount = (billingPlan, sessions) => Number(sessions) * (billingPlan === 'monthly' ? MONTHLY_BILLING_WEEKS : 1)
const planTotal = (billingPlan, sessions) => planCreditCount(billingPlan, sessions) * planSessionRate(billingPlan, sessions)
const weeklyPlanTotal = (sessions) => planTotal('weekly', sessions)
const formatUsd = (amount) => `$${Number(amount).toFixed(2)} USD`

/**
 * Approximate local-currency reference shown beside the USD price so parents
 * outside the US can judge the cost instantly. PayPal is still charged in USD;
 * this is a display hint only, which is why it is labelled "approx".
 */
const LOCAL_PRICE_HINTS = {
  PL: { code: 'PLN', symbol: 'zł', perUsd: 4.0, suffix: true },
  EU: { code: 'EUR', symbol: '€', perUsd: 0.92 },
  GB: { code: 'GBP', symbol: '£', perUsd: 0.79 },
}
const EURO_COUNTRIES = ['DE', 'FR', 'ES', 'IT', 'NL', 'BE', 'AT', 'PT', 'IE', 'FI', 'GR', 'SK', 'SI', 'LT', 'LV', 'EE', 'LU', 'CY', 'MT', 'HR']

function localPriceHint(amount, country) {
  const code = String(country || '').toUpperCase()
  const hint = LOCAL_PRICE_HINTS[code] || (EURO_COUNTRIES.includes(code) ? LOCAL_PRICE_HINTS.EU : null)
  if (!hint) return ''
  const converted = Math.round(Number(amount) * hint.perUsd)
  return hint.suffix ? `≈ ${converted} ${hint.symbol}` : `≈ ${hint.symbol}${converted}`
}
/**
 * Korea-only pricing, shown exclusively to Korean visitors (ko language or KR IP)
 * and to admins previewing. Korean private English tutoring commonly runs
 * WON 40,000-70,000 per hour, so these rates remain well below the domestic
 * market while avoiding the "suspiciously cheap" perception that hurts trust
 * with Korean parents. Charged in KRW, not converted from USD.
 */
const KOREA_TUITION_PER_25_MINUTES = 15000
const KOREA_TUITION_PER_50_MINUTES = 30000
const koreaRateForDuration = (duration) => (Number(duration) >= 50 ? KOREA_TUITION_PER_50_MINUTES : KOREA_TUITION_PER_25_MINUTES)
const koreaSessionTotal = (sessions, billingPlan = 'weekly', duration = 25) =>
  planCreditCount(billingPlan, sessions) * koreaRateForDuration(duration)
const formatKrw = (amount) => `₩${Number(amount).toLocaleString('en-US')}`

/**
 * Can parents and teachers message each other directly?
 *
 * No. Every conversation goes through the administrator: a teacher's
 * Messages page lists TutorPro Admin and nobody else, and so does a
 * parent's. Admin passes on anything that needs passing on.
 *
 * This is a safeguarding decision, not a technical one - the school owner
 * does not want staff and families holding private conversations the
 * school cannot see. It is one constant so it can be switched back on in
 * one line if that ever changes; the chat panel, the emails and the
 * direct_messages table all still work underneath.
 */
const DIRECT_PARENT_TEACHER_CHAT = false

const CHINA_TUITION_PER_25_MINUTES = 25
const CHINA_PROCESSING_FEE_PER_SESSION = 5
const chinaSessionTotal = (sessions, billingPlan = 'weekly') => planCreditCount(billingPlan, sessions) * (CHINA_TUITION_PER_25_MINUTES + CHINA_PROCESSING_FEE_PER_SESSION)
const formatRmb = (amount) => `RMB${Number(amount).toFixed(2)}`

const paymentMethodLabel = {
  paypal: 'PayPal Checkout',
  chinaQr: 'AUB PayMate / WeChat Pay QR',
  koreaKrw: 'Korea pricing (KRW)',
}
/* The assistant card's selects: proficiency levels and the five-point
   performance rating, exactly as the reference layout offers them. */
const PROFICIENCY_LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Upper-Intermediate', 'Advanced']
const PERFORMANCE_RATINGS = [
  { value: '5', label: '5 - Outstanding' },
  { value: '4', label: '4 - Exceeds expectations' },
  { value: '3', label: '3 - Meets expectations' },
  { value: '2', label: '2 - Approaching expectations' },
  { value: '1', label: '1 - Needs support' },
]

const GRAMMAR_FOCUS_OPTIONS = [
  'Sentence structure',
  'Verb tenses',
  'Subject–verb agreement',
  'Articles (a, an, the)',
  'Prepositions',
  'Pronouns',
  'Plural nouns',
  'Question forms',
  'Punctuation',
]
const BOOKING_STATUS_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'ongoing', label: 'Ongoing' },
  { id: 'completed', label: 'Completed' },
  { id: 'absent', label: 'Absent' },
  { id: 'cancelled', label: 'Cancelled' },
  { id: 'declined', label: 'Declined' },
]

function withTimeout(promise, milliseconds, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => window.setTimeout(() => reject(new Error(message)), milliseconds)),
  ])
}

/**
 * Lessons are stored in Manila time. Every date and time a family reads is
 * converted into the timezone detected from their IP address first, so a
 * lesson that starts late on a Manila Monday can correctly show as Sunday
 * evening in Warsaw. There is deliberately no "show me Manila time" switch.
 */
function formatLessonDate(date, time, includeYear = false) {
  if (!date) return 'Date to be confirmed'
  const localDate = viewerDateKey(date, time || '00:00')
  const value = new Date(`${localDate}T12:00:00`)
  if (Number.isNaN(value.getTime())) return 'Date to be confirmed'
  return value.toLocaleDateString('en', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    ...(includeYear ? { year: 'numeric' } : {}),
  })
}

/** The day number on the family's own calendar, e.g. 22 not 23. */
function lessonDayNumber(date, time = '00:00') {
  const local = viewerDateKey(date, time)
  const value = new Date(`${local}T12:00:00Z`)
  return Number.isNaN(value.getTime()) ? '' : value.getUTCDate()
}

/** The month on the family's own calendar, e.g. "Sep". */
function lessonMonthLabel(date, time = '00:00') {
  const local = viewerDateKey(date, time)
  const value = new Date(`${local}T12:00:00Z`)
  return Number.isNaN(value.getTime()) ? '' : value.toLocaleDateString('en', { month: 'short', timeZone: 'UTC' })
}

function formatTime(time, date = '') {
  if (!time) return ''
  return formatViewerTime(time, date)
}

function StatusBadge({ status }) {
  return <span className={`portal-status portal-status--${status}`}>{status}</span>
}

function EmptyState({ icon: Icon = CalendarDays, title, text, action, actionLabel }) {
  return (
    <div className="portal-empty">
      <span><Icon size={25} /></span>
      <h3>{title}</h3>
      <p>{text}</p>
      {action && <button className="portal-text-button" onClick={action}>{actionLabel} <ArrowRight size={15} /></button>}
    </div>
  )
}

/**
 * Shown while the lazily-loaded classroom bundle downloads. Students see this
 * every lesson, so it is branded and reassuring rather than a bare spinner.
 */
function ClassroomBootFallback() {
  return (
    <div className="classroom-boot" role="status" aria-live="polite">
      <span className="classroom-boot__spinner" aria-hidden="true" />
      <strong>Opening your classroom…</strong>
      <small>Loading the lesson board, whiteboard and video.</small>
    </div>
  )
}

/** Lightweight fallback for lazily-loaded dashboard tabs. */
function PanelFallback({ label = 'Loading…' }) {
  return (
    <div className="panel-boot" role="status" aria-live="polite">
      <span className="panel-boot__spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function ScheduleCalendar({
  weekOffset,
  onWeekOffset,
  availabilitySlots = [],
  bookings = [],
  editable = false,
  onPaint,
  selectedLessons = [],
  onSelect,
  onBookingOpen,
  onBookingFeedback,
  onBookingCancel,
  onBookingDelete,
  showInactiveBookings = false,
  duration = 25,
  multiSelect = false,
}) {
  const dates = weekDates(weekOffset)
  const available = new Set(availabilitySlots)
  const dragState = useRef(null)
  const scrollRef = useRef(null)
  const calendarRef = useRef(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  // Lesson times are stored in Manila time. The grid is drawn in the viewer's
  // OWN timezone — detected from their IP address, with the device clock as a
  // fallback — so every row label is a time they can act on without any
  // conversion. There is no switch back to Manila time on purpose.
  const [viewerZone, setViewerZone] = useState(visitorTimeZone)
  const showLocalTimes = viewerNeedsConversion(viewerZone)
  const [nameMenu, setNameMenu] = useState(null)
  const [menuBusy, setMenuBusy] = useState(false)
  const [menuError, setMenuError] = useState('')
  const [confirmUnbook, setConfirmUnbook] = useState(false)
  /* Permanent delete is separate from unbook: unbook cancels and keeps the
     record, delete removes it everywhere (owner request, 2026-11-04). */
  const [confirmDelete, setConfirmDelete] = useState(false)
  /* NovaKid-style header (owner screenshot 2026-11-09): a live booked-count
     and a student search that dims every other class on the grid. */
  const [studentQuery, setStudentQuery] = useState('')

  const closeNameMenu = () => { setNameMenu(null); setConfirmUnbook(false); setConfirmDelete(false); setMenuError(''); setMenuBusy(false) }

  useEffect(() => {
    if (!nameMenu) return undefined
    const dismiss = (event) => { if (!event.target.closest?.('.schedule-name-menu')) closeNameMenu() }
    const onKey = (event) => { if (event.key === 'Escape') closeNameMenu() }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', closeNameMenu)
    const scroller = scrollRef.current
    scroller?.addEventListener('scroll', closeNameMenu, { passive: true })
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', closeNameMenu)
      scroller?.removeEventListener('scroll', closeNameMenu)
    }
  }, [nameMenu])

  const openNameMenu = (event, booking, studentName) => {
    event.stopPropagation()
    event.preventDefault()
    const rect = event.currentTarget.getBoundingClientRect()
    const menuWidth = 250
    const menuHeight = 230
    let top = rect.bottom + 6
    if (top + menuHeight > window.innerHeight - 8) top = Math.max(8, rect.top - menuHeight - 6)
    const left = Math.min(Math.max(10, rect.left), Math.max(10, window.innerWidth - menuWidth - 10))
    setConfirmUnbook(false)
    setConfirmDelete(false)
    setMenuError('')
    setNameMenu({ booking, studentName, top, left })
  }

  const runUnbook = async () => {
    if (!nameMenu || !onBookingCancel) return
    setMenuBusy(true)
    setMenuError('')
    try {
      await onBookingCancel(nameMenu.booking)
      closeNameMenu()
    } catch (cancelError) {
      setMenuError(cancelError?.message || 'Could not cancel this booking. Please try again.')
      setMenuBusy(false)
    }
  }

  const runDelete = async () => {
    if (!nameMenu || !onBookingDelete) return
    setMenuBusy(true)
    setMenuError('')
    try {
      await onBookingDelete(nameMenu.booking)
      closeNameMenu()
    } catch (deleteError) {
      setMenuError(deleteError?.message || 'Could not delete this class. Please try again.')
      setMenuBusy(false)
    }
  }
  const inactiveCalendarStatuses = new Set(['cancelled', 'declined', 'absent'])
  const releasedCalendarStatuses = new Set(['cancelled', 'declined'])
  const calendarBookings = bookings.filter((booking) => !releasedCalendarStatuses.has(booking.status))
  const activeBookings = showInactiveBookings
    ? [...calendarBookings].sort((first, second) => Number(!inactiveCalendarStatuses.has(first.status)) - Number(!inactiveCalendarStatuses.has(second.status)))
    : calendarBookings.filter((booking) => !inactiveCalendarStatuses.has(booking.status))
  const occupied = new Map()

  activeBookings.forEach((booking) => {
    const start = timeToMinutes(booking.time)
    const count = Math.ceil(Number(booking.duration) / 30)
    for (let index = 0; index < count; index += 1) {
      occupied.set(`${booking.date}-${minutesToTime(start + (index * 30))}`, { booking, isStart: index === 0 })
    }
  })

  const selectedCells = new Set()
  const selectedCellOwners = new Map()
  const selectedStartKeys = new Set()
  selectedLessons.forEach((selection) => {
    if (!selection?.date || !selection?.time) return
    const start = timeToMinutes(selection.time)
    const count = Math.ceil(Number(selection.duration || duration) / 30)
    const startKey = `${selection.date}-${selection.time}`
    selectedStartKeys.add(startKey)
    for (let index = 0; index < count; index += 1) {
      const cellKey = `${selection.date}-${minutesToTime(start + (index * 30))}`
      selectedCells.add(cellKey)
      selectedCellOwners.set(cellKey, selection)
    }
  })

  useEffect(() => {
    const finishDrag = () => { dragState.current = null }
    document.addEventListener('pointerup', finishDrag)
    document.addEventListener('pointercancel', finishDrag)
    if (scrollRef.current) scrollRef.current.scrollTop = 7.5 * 46
    return () => {
      document.removeEventListener('pointerup', finishDrag)
      document.removeEventListener('pointercancel', finishDrag)
    }
  }, [])

  // The IP lookup finishes after the first paint, so redraw when it lands.
  useEffect(() => {
    const syncZone = () => setViewerZone(visitorTimeZone())
    window.addEventListener(TIMEZONE_EVENT, syncZone)
    return () => window.removeEventListener(TIMEZONE_EVENT, syncZone)
  }, [])

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === calendarRef.current)
    document.addEventListener('fullscreenchange', syncFullscreen)
    return () => document.removeEventListener('fullscreenchange', syncFullscreen)
  }, [])

  // Let the calendar page use the full monitor width. CSS :has() handles this
  // on modern browsers; this keeps older desktop browsers working too.
  useEffect(() => {
    const host = calendarRef.current?.closest('.portal-content')
    if (!host) return undefined
    host.classList.add('portal-content--wide-calendar')
    return () => {
      if (!host.querySelector('.schedule-calendar')) host.classList.remove('portal-content--wide-calendar')
    }
  }, [])

  const weekStart = dates[0]
  const weekEnd = dates[6]
  const rangeLabel = weekStart.getMonth() === weekEnd.getMonth()
    ? `${weekStart.getDate()} – ${weekEnd.getDate()} ${weekEnd.toLocaleDateString('en', { month: 'short' })} ${weekEnd.getFullYear()}`
    : `${weekStart.toLocaleDateString('en', { day: 'numeric', month: 'short' })} – ${weekEnd.toLocaleDateString('en', { day: 'numeric', month: 'short' })} ${weekEnd.getFullYear()}`

  const weekDateKeys = new Set(dates.map((date) => formatDateKey(date)))
  const bookedThisWeek = bookings.filter((booking) => weekDateKeys.has(booking.date) && !['cancelled', 'declined'].includes(booking.status)).length

  const toggleCalendarFullscreen = () => {
    const node = calendarRef.current
    if (!node) return
    if (document.fullscreenElement) document.exitFullscreen?.()
    else node.requestFullscreen?.().catch(() => {})
  }

  const applyPaint = (slotKey, shouldAdd) => {
    if (!editable || !onPaint) return
    onPaint(slotKey, shouldAdd)
  }

  const startPaint = (event, slotKey, isBooked) => {
    if (!editable || isBooked || event.button !== 0) return
    event.preventDefault()
    const shouldAdd = !available.has(slotKey)
    dragState.current = { shouldAdd }
    applyPaint(slotKey, shouldAdd)
  }

  const continuePaint = (slotKey, isBooked) => {
    if (!editable || isBooked || !dragState.current) return
    applyPaint(slotKey, dragState.current.shouldAdd)
  }

  const startBookingSelection = (event, date, time, selectable, selectedOwner) => {
    if (editable || !multiSelect || !onSelect || event.button !== 0 || (!selectable && !selectedOwner)) return
    event.preventDefault()
    const mode = selectedOwner ? 'remove' : 'add'
    dragState.current = { booking: true, mode }
    onSelect(selectedOwner || { date, time }, mode)
  }

  const continueBookingSelection = (date, time, selectable, selectedOwner) => {
    if (!dragState.current?.booking || !multiSelect || !onSelect) return
    const mode = dragState.current.mode
    if (mode === 'add' && selectable) onSelect({ date, time }, 'add')
    if (mode === 'remove' && selectedOwner) onSelect(selectedOwner, 'remove')
  }

  const canSelect = (dayIndex, dateKey, time) => {
    if (!onSelect) return false
    if (selectedStartKeys.has(`${dateKey}-${time}`)) return true
    const start = timeToMinutes(time)
    const count = Math.ceil(Number(duration) / 30)
    if (lessonHasPassed(dateKey, time)) return false
    for (let index = 0; index < count; index += 1) {
      const slotTime = minutesToTime(start + (index * 30))
      if ((start + (index * 30)) >= 1440) return false
      if (!available.has(makeSlotKey(dayIndex, slotTime))) return false
      if (occupied.has(`${dateKey}-${slotTime}`)) return false
      if (multiSelect && selectedCells.has(`${dateKey}-${slotTime}`)) return false
    }
    return true
  }

  return (
    <div className="schedule-calendar" ref={calendarRef}>
      <div className="schedule-toolbar">
        <div className="schedule-toolbar__arrows">
          <button onClick={() => onWeekOffset(weekOffset - 1)} aria-label="Previous week"><ChevronLeft size={18} /></button>
          <button onClick={() => onWeekOffset(weekOffset + 1)} aria-label="Next week"><ChevronRight size={18} /></button>
        </div>
        <strong className="schedule-range">{rangeLabel}</strong>
        <button className="schedule-today" onClick={() => onWeekOffset(0)}><CalendarDays size={15} /> Today</button>
        <div className="schedule-toolbar__right">
          <span className="schedule-week-count"><CheckCircle2 size={16} /><strong>{bookedThisWeek}</strong> Booked lesson{bookedThisWeek === 1 ? '' : 's'} this week</span>
          <label className="schedule-student-search"><Search size={14} /><input value={studentQuery} onChange={(event) => setStudentQuery(event.target.value)} placeholder="Search by student's name" aria-label="Search bookings by student name" /></label>
          <div className="schedule-timezone-note" title={`Lesson times are shown in your own timezone, detected from your internet connection (${viewerZone}). Our teaching base is Manila time.`}>
            <Globe2 size={14} />
            <span>Your time · <strong>{timezoneDescription(viewerZone)}</strong></span>
          </div>
          <button type="button" className="schedule-fullscreen-button" onClick={toggleCalendarFullscreen} title={isFullscreen ? 'Exit full screen' : 'View calendar full screen'}>{isFullscreen ? <><Minimize2 size={14} /> Exit full screen</> : <><Maximize2 size={14} /> Full screen</>}</button>
        </div>
      </div>
      <div className="schedule-legend">
        <span><i className="lg-open" /> Open slot</span>
        <span><i className="lg-booked" /> Booked</span>
        <span><i className="lg-trial" /> Free trial</span>
        <span><i className="lg-ongoing" /> In progress</span>
        <span><i className="lg-completed" /> Completed</span>
        <span><i className="lg-absent" /> Absent</span>
        <span><i className="lg-cancelled" /> Cancelled</span>
        <span><i className="lg-selected" /> Selected</span>
      </div>
      <div className="schedule-scroll" ref={scrollRef}>
        <div className="schedule-days">
          <div className="schedule-time-heading" title={showLocalTimes ? `Times shown in your local time (${viewerZone})` : 'Your timezone matches our teaching base in Manila'}><strong>Time</strong><span>{timezoneLabel(viewerZone)}</span></div>
          {dates.map((date) => {
            const dateKey = formatDateKey(date)
            const current = dateKey === today()
            return <div className={`schedule-day-heading ${current ? 'current' : ''}`} key={dateKey}><strong>{date.toLocaleDateString('en', { day: 'numeric', month: 'long' })}</strong><span>{date.toLocaleDateString('en', { weekday: 'short' })}</span></div>
          })}
        </div>
        <div className={`schedule-body ${editable ? 'schedule-body--editable' : ''} ${multiSelect ? 'schedule-body--multi' : ''}`}>
          {HALF_HOUR_TIMES.map((viewerTime) => (
            <div className="schedule-row" key={viewerTime}>
              <div className={`schedule-time ${viewerTime.endsWith(':30') ? 'half' : ''}`}>{viewerTime}</div>
              {dates.map((columnDate) => {
                // Rows and columns are the VIEWER's clock and calendar. Each
                // cell is mapped back to the Manila date and time the booking
                // is actually stored under, so a lesson never lands in the
                // wrong column for families whose day starts before ours.
                const viewerDate = formatDateKey(columnDate)
                const slot = showLocalTimes ? schoolSlotForViewerCell(viewerDate, viewerTime, viewerZone) : { date: viewerDate, time: viewerTime }
                const dateKey = slot.date
                const time = slot.time
                const dayIndex = weekdayIndex(dateKey)
                const slotKey = makeSlotKey(dayIndex, time)
                const bookingCell = occupied.get(`${dateKey}-${time}`)
                const isAvailable = available.has(slotKey)
                const selectable = canSelect(dayIndex, dateKey, time)
                const selectedOwner = selectedCellOwners.get(`${dateKey}-${time}`)
                const isSelected = Boolean(selectedOwner)
                const isPast = lessonHasPassed(dateKey, time)
                const student = bookingCell ? getAccountById(bookingCell.booking.studentId) : null
                const bookedLearner = student?.children?.find((item) => item.id === bookingCell?.booking.learnerId) || student?.child
                const feedbackAvailable = Boolean(onBookingFeedback && bookingCell && ['confirmed', 'ongoing', 'completed'].includes(bookingCell.booking.status))
                // Feedback written on another device arrives through the cloud
                // merge, so read it from the booking rather than local state.
                const hasFeedback = Boolean(bookingCell?.booking?.teacherFeedback?.summary?.trim())
                const needsFeedback = Boolean(bookingCell && bookingCell.booking.status === 'completed' && !hasFeedback)
                const matchesQuery = !studentQuery.trim() || `${bookedLearner?.name || bookingCell?.booking?.learnerName || ''} ${student?.parentName || ''}`.toLowerCase().includes(studentQuery.trim().toLowerCase())
                const classes = [
                  'schedule-cell',
                  isAvailable ? 'available' : 'unavailable',
                  bookingCell ? 'booked' : '',
                  bookingCell && bookingCell.booking.isTrialClass ? 'booking-status-trial' : '',
                  bookingCell ? `booking-status-${bookingCell.booking.status}` : '',
                  bookingCell && (onBookingOpen || onBookingCancel) ? 'manageable' : '',
                  bookingCell?.isStart ? 'booking-start' : '',
                  selectable ? 'selectable' : '',
                  isSelected ? 'selected' : '',
                  isPast && !editable ? 'past' : '',
                  bookingCell && !matchesQuery ? 'dimmed' : '',
                ].filter(Boolean).join(' ')
                return (
                  <button
                    type="button"
                    className={classes}
                    key={`${viewerDate}-${viewerTime}`}
                    aria-label={`${columnDate.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })} ${viewerTime} your time${bookingCell ? `, booked for ${bookedLearner?.name || bookingCell.booking.learnerName || 'student'}` : isAvailable ? ', available' : ', unavailable'}`}
                    aria-pressed={editable ? isAvailable : isSelected}
                    disabled={bookingCell ? !(onBookingOpen || onBookingCancel) : !editable && !selectable && !isSelected}
                    onPointerDown={(event) => { startPaint(event, slotKey, Boolean(bookingCell)); startBookingSelection(event, dateKey, time, selectable, selectedOwner) }}
                    onPointerEnter={() => { continuePaint(slotKey, Boolean(bookingCell)); continueBookingSelection(dateKey, time, selectable, selectedOwner) }}
                    onClick={(event) => {
                      if (bookingCell && onBookingCancel) {
                        openNameMenu(event, bookingCell.booking, bookedLearner?.name || bookingCell.booking.learnerName || 'Booked lesson')
                        return
                      }
                      if (bookingCell && onBookingOpen) {
                        onBookingOpen(bookingCell.booking)
                        return
                      }
                      if (editable && event.detail === 0 && !bookingCell) applyPaint(slotKey, !isAvailable)
                      if (!editable && !multiSelect && selectable) onSelect({ date: dateKey, time }, 'toggle')
                      if (!editable && multiSelect && event.detail === 0 && (selectable || selectedOwner)) onSelect(selectedOwner || { date: dateKey, time }, selectedOwner ? 'remove' : 'add')
                    }}
                  >
                    {bookingCell?.isStart && (() => {
                      const cellName = bookedLearner?.name || bookingCell.booking.learnerName || 'Booked lesson'
                      const nameActions = Boolean(onBookingCancel)
                      return (
                        <span className="schedule-booking-label">
                          <strong className={nameActions ? 'schedule-name-action' : feedbackAvailable ? 'schedule-feedback-target' : ''}>{cellName}</strong>
                          {/* Which kind of class this is, on the cell, so a
                              teacher scanning their week can see it without
                              opening anything. */}
                          {bookingCell.booking.isTrialClass && <b className="schedule-kind-tag schedule-kind-tag--trial"><Gift size={9} /> Trial</b>}
                          {/* Whether feedback exists is the single most useful thing on
                              this cell, so it is shown in BOTH modes. Previously the
                              'Tap for options' hint replaced it entirely on the teacher
                              calendar, so a teacher could not tell which completed
                              lessons they had already written up. */}
                          {hasFeedback && <b className="schedule-feedback-prompt schedule-feedback-done"><CheckCircle2 size={9} /> Feedback saved</b>}
                          {nameActions && !hasFeedback && <b className="schedule-feedback-prompt schedule-tap-prompt"><MoreHorizontal size={9} /> Tap for options</b>}
                          {!nameActions && !hasFeedback && feedbackAvailable && <b className="schedule-feedback-prompt"><MessageSquareText size={9} /> Write feedback</b>}
                          {nameActions && !hasFeedback && needsFeedback && <b className="schedule-feedback-prompt schedule-feedback-missing"><MessageSquareText size={9} /> Needs feedback</b>}
                          {bookingCell.booking.slotComment && <em>Comment</em>}
                        </span>
                      )
                    })()}
                    {!editable && selectable && !bookingCell && <i>Available</i>}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      {nameMenu && (() => {
        const menuBooking = nameMenu.booking
        const alreadyReleased = ['cancelled', 'declined'].includes(menuBooking.status)
        const unbookable = !['completed', 'cancelled', 'declined'].includes(menuBooking.status)
        const canFeedback = Boolean(onBookingFeedback) && ['confirmed', 'ongoing', 'completed'].includes(menuBooking.status)
        return createPortal((
          <div className="schedule-name-menu" style={{ top: `${nameMenu.top}px`, left: `${nameMenu.left}px` }} role="dialog" aria-label={`Options for ${nameMenu.studentName}`}>
            <div className="schedule-name-menu__head">
              <div><strong>{nameMenu.studentName}</strong><small>{formatLessonDate(menuBooking.date, menuBooking.time, true)} · {formatTime(menuBooking.time, menuBooking.date)} · {menuBooking.duration} min</small></div>
              <button type="button" onClick={closeNameMenu} aria-label="Close options"><X size={15} /></button>
            </div>
            {menuError && <p className="schedule-name-menu__error" role="alert">{menuError}</p>}
            {confirmUnbook ? (
              <div className="schedule-name-menu__confirm">
                <p>Unbook this class and free the slot?</p>
                <div>
                  <button type="button" onClick={() => setConfirmUnbook(false)} disabled={menuBusy}>Keep</button>
                  <button type="button" className="danger" onClick={runUnbook} disabled={menuBusy}>{menuBusy ? 'Cancelling…' : 'Yes, unbook'}</button>
                </div>
              </div>
            ) : confirmDelete ? (
              <div className="schedule-name-menu__confirm">
                <p>Delete this class permanently? It disappears from every calendar and list.</p>
                <div>
                  <button type="button" onClick={() => setConfirmDelete(false)} disabled={menuBusy}>Keep</button>
                  <button type="button" className="danger" onClick={runDelete} disabled={menuBusy}>{menuBusy ? 'Deleting…' : 'Yes, delete'}</button>
                </div>
              </div>
            ) : (
              <div className="schedule-name-menu__actions">
                {onBookingOpen && <button type="button" onClick={() => { const target = menuBooking; closeNameMenu(); onBookingOpen(target) }}><CalendarCheck2 size={14} /> View booking details</button>}
                {canFeedback && <button type="button" onClick={() => { const target = menuBooking; closeNameMenu(); onBookingFeedback(target) }}><MessageSquareText size={14} /> {menuBooking.teacherFeedback ? 'Edit feedback' : 'Write feedback'}</button>}
                {onBookingCancel && unbookable && <button type="button" className="danger" onClick={() => setConfirmUnbook(true)}><XCircle size={14} /> Unbook / cancel class</button>}
                {onBookingDelete && <button type="button" className="danger" onClick={() => setConfirmDelete(true)}><Trash2 size={14} /> Delete permanently</button>}
                {alreadyReleased && <p className="schedule-name-menu__note">This class is already cancelled.</p>}
                {!unbookable && !alreadyReleased && <p className="schedule-name-menu__note">Completed classes cannot be unbooked.</p>}
              </div>
            )}
          </div>
        ), document.body)
      })()}
      <div className="schedule-legend">
        {showInactiveBookings ? <><span><i className="legend-dot legend-dot--booked" />Confirmed</span><span><i className="legend-dot legend-dot--ongoing" />Ongoing</span><span><i className="legend-dot legend-dot--completed" />Completed</span><span><i className="legend-dot legend-dot--absent" />Absent</span><span><i className="legend-dot legend-dot--cancelled" />Cancelled / declined</span></> : <><span><i className="legend-dot legend-dot--available" />Available</span><span><i className="legend-dot legend-dot--selected" />Selected</span><span><i className="legend-dot legend-dot--booked" />Booked</span><span><i className="legend-dot legend-dot--unavailable" />Unavailable</span></>}
      </div>
    </div>
  )
}

/** Real nav ids per dashboard, so a typo'd URL cannot select a tab that
  * does not exist and leave the content area blank. */
const STUDENT_SECTIONS = ['overview', 'book', 'lessons', 'rules', 'curriculum', 'games', 'referrals', 'homework', 'library', 'rewards', 'ai-report', 'support', 'profile']
const TEACHER_SECTIONS = ['overview', 'bookings', 'classroom', 'courseware', 'schedule', 'support', 'referrals', 'homework', 'library', 'profile']
const ADMIN_SECTIONS = ['overview', 'teachers', 'students', 'support', 'reviews', 'website', 'referrals', 'announcements', 'bookings', 'courseware', 'payments', 'funnel', 'followups', 'sharelinks', 'analytics', 'homework', 'library', 'profile']

/**
 * Keeps a dashboard tab in sync with the URL hash (#/admin/funnel).
 *
 * Without this the address bar never changed, so Back left the site, refresh
 * reset you to Overview, and no tab could be bookmarked or shared.
 * `adminPreview` dashboards are skipped: an admin previewing someone else's
 * dashboard should not have that overwrite their own admin URL.
 */
function useHashSection(role, fallback, enabled = true, validSections = null) {
  // A hand-edited or stale URL must never leave the user staring at a blank
  // panel, so an unknown section quietly falls back to the dashboard home.
  const accept = (section) => {
    if (!section) return ''
    if (!validSections) return section
    return validSections.includes(section) ? section : ''
  }

  const [active, setActive] = useState(() => {
    if (!enabled) return fallback
    const route = readHashRoute()
    if (!route || route.role !== role) return fallback
    return accept(route.section) || fallback
  })

  // Reflect the current tab in the URL. Replace on first paint so Back still
  // returns to wherever the visitor came from rather than to the same page.
  const first = useRef(true)
  useEffect(() => {
    if (!enabled) return
    writeHashRoute(role, active, { replace: first.current })
    first.current = false
  }, [role, active, enabled])

  // Follow the browser Back and Forward buttons.
  useEffect(() => {
    if (!enabled) return undefined
    return onHashRouteChange((route) => {
      if (!route || route.role !== role) return
      const next = accept(route.section)
      if (next) setActive(next)
    })
    // `accept` is derived from validSections, which is stable per dashboard.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, enabled])

  return [active, setActive]
}

/**
 * Warns when this device cannot write to the shared database.
 *
 * Without a Supabase session every cloud write is silently rejected by
 * row-level security while the app still saves locally, so the dashboard looks
 * completely normal and the teacher has no way to know their work is stranded.
 */
function SyncHealthBanner({ account }) {
  const [health, setHealth] = useState(null)

  useEffect(() => {
    let active = true
    const run = () => { checkSyncHealth(account).then((result) => { if (active) setHealth(result) }) }
    run()
    // Re-check periodically so a reconnect clears the warning on its own.
    const timer = window.setInterval(run, 30000)
    return () => { active = false; window.clearInterval(timer) }
  }, [account])

  const message = syncHealthMessage(health)
  if (!message) return null
  return (
    <div className={`sync-health sync-health--${message.tone}`} role="status">
      <span><CloudUpload size={18} /></span>
      <div>
        <strong>{message.title}</strong>
        <small>{message.detail}</small>
      </div>
    </div>
  )
}

/**
 * How each dashboard's sections are grouped in the sidebar.
 *
 * Keyed by nav item id so the groups survive a label change, and any id not
 * listed here is collected into "More" rather than being dropped.
 */
const NAV_GROUPS = {
  admin: [
    { title: '', ids: ['overview'] },
    { title: 'People', ids: ['teachers', 'students', 'support', 'reviews'] },
    { title: 'Teaching', ids: ['bookings', 'courseware', 'homework', 'library'] },
    { title: 'Business', ids: ['payments', 'funnel', 'analytics', 'backup'] },
    { title: 'Marketing', ids: ['announcements', 'referrals', 'followups', 'sharelinks', 'website'] },
    { title: 'Account', ids: ['profile'] },
  ],
  teacher: [
    { title: '', ids: ['overview'] },
    { title: 'Teaching', ids: ['calendar', 'bookings', 'classroom', 'schedule'] },
    { title: 'Materials', ids: ['courseware', 'homework', 'library'] },
    { title: 'More', ids: ['support', 'referrals', 'profile'] },
  ],
  student: [
    { title: '', ids: ['overview'] },
    { title: 'Lessons', ids: ['book', 'lessons', 'my-teachers'] },
    { title: 'Learning', ids: ['curriculum', 'homework', 'library', 'games', 'ai-report'] },
    { title: 'Rewards', ids: ['rewards', 'referrals'] },
    { title: 'Account', ids: ['support', 'profile'] },
  ],
}

function buildNavGroups(role, navItems) {
  const byId = new Map(navItems.map((item) => [item.id, item]))
  const used = new Set()
  const groups = (NAV_GROUPS[role] || []).map((group) => {
    const items = group.ids.map((id) => byId.get(id)).filter(Boolean)
    items.forEach((item) => used.add(item.id))
    return { title: group.title, items }
  }).filter((group) => group.items.length)
  // Anything this dashboard added that is not in the map still gets shown.
  const leftovers = navItems.filter((item) => !used.has(item.id))
  if (leftovers.length) groups.push({ title: 'More', items: leftovers })
  return groups.length ? groups : [{ title: '', items: navItems }]
}

function PortalShell({ account, role, active, onActive, onHome, onLogout, navItems, children, adminPreview = false, mediaVersion = 0 }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const roleLabels = { student: 'Student space', teacher: 'Teacher studio', admin: 'Admin control' }
  const groupedNav = buildNavGroups(role, navItems)

  const chooseNav = (id) => {
    onActive(id)
    setMobileOpen(false)
  }

  return (
    <div className={`portal portal--${role}`}>
      {adminPreview && (
        <div className="admin-preview-pill">
          <span><ShieldCheck size={17} /></span>
          <div><strong>Administrator access</strong><small>Viewing {displayName(account)}’s {role} dashboard</small></div>
          <button onClick={onHome}>Return to admin</button>
        </div>
      )}
      <aside className={`portal-sidebar ${mobileOpen ? 'portal-sidebar--open' : ''}`}>
        <div className="portal-brand">
          <img src={assetUrl('assets/tutorpro-panda-logo.webp')} alt="TutorPro Online English panda mascot" />
          <div><strong>Tutor<span>Pro</span> English</strong><small>{roleLabels[role]}</small></div>
        </div>
        {/*
          * Grouped navigation.
          *
          * A flat list of 18 items is not a menu, it is an inventory. Laid out
          * as a horizontal bar it wrapped onto four rows and ate 36% of a
          * laptop screen; forced onto one row it hid 14 of the 18 items behind
          * a sideways scroll nobody would think to use.
          *
          * Real admin tools solve this with a vertical sidebar and labelled
          * groups, because scanning six short lists is far easier than reading
          * one long one. Groups come from navGroups when a dashboard defines
          * them, and anything not assigned falls into "More" so an item can
          * never silently disappear from the menu.
          */}
        <nav className="portal-nav" aria-label={`${roleLabels[role]} navigation`}>
          {groupedNav.map((group) => (
            <div className="portal-nav__group" key={group.title}>
              {group.title && <p className="portal-nav__heading">{group.title}</p>}
              {group.items.map(({ id, label, icon: Icon, badge }) => (
                <button
                  className={active === id ? 'active' : ''}
                  key={id}
                  onClick={() => chooseNav(id)}
                  aria-current={active === id ? 'page' : undefined}
                  title={label}
                >
                  <Icon size={18} /><span>{label}</span>{badge > 0 && <i>{badge}</i>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="portal-sidebar__foot">
          <button onClick={onHome}><Home size={18} /> {adminPreview ? 'Return to admin' : 'Website home'}</button>
          {!adminPreview && <button onClick={onLogout}><LogOut size={18} /> Log out</button>}
          <div className="portal-mini-user">
            <ProfilePhoto accountId={account.id} name={displayName(account)} refreshKey={mediaVersion} className="portal-avatar-media" />
            <div><strong>{displayName(account)}</strong><small>{account.loginId || account.email}</small></div>
          </div>
        </div>
      </aside>
      {mobileOpen && <button className="portal-scrim" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <div className="portal-main">
        <header className="portal-topbar">
          <button className="portal-menu" onClick={() => setMobileOpen(true)} aria-label="Open dashboard navigation"><Menu size={22} /></button>
          <div><span>{roleLabels[role]}</span><strong>{navItems.find((item) => item.id === active)?.label}</strong></div>
          <div className="portal-topbar__actions">
            <button aria-label="Notifications"><Bell size={19} /><i /></button>
            <button className="portal-user-chip" onClick={() => onActive('profile')}>
              <ProfilePhoto accountId={account.id} name={displayName(account)} refreshKey={mediaVersion} className="portal-avatar-media" />
              <div><strong>{firstName(account)}</strong><small>{role}</small></div>
            </button>
          </div>
        </header>
        <main className="portal-content">{children}</main>
      </div>
    </div>
  )
}


function TeacherFeedbackSummary({ feedback }) {
  if (!feedback) return null
  const summary = feedback.summary || ''
  const createdAt = feedback.createdAt ? new Date(feedback.createdAt).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
  return (
    <section className="parent-class-feedback-summary" aria-label="Professional class feedback summary">
      <div className="parent-class-feedback-summary__header">
        <span><MessageSquareText size={18} /></span>
        <div>
          <small>Teacher class feedback</small>
          <strong>Professional lesson summary</strong>
          {createdAt && <em>{createdAt}</em>}
        </div>
      </div>
      <div className="parent-class-feedback-summary__body">
        <article><h4>Class summary</h4><p>{summary}</p></article>
        {(feedback.strength || feedback.nextStep || feedback.homework) && (
          <div className="parent-class-feedback-summary__grid">
            {feedback.strength && <div><span>Strength shown</span><p>{feedback.strength}</p></div>}
            {feedback.nextStep && <div><span>Next learning step</span><p>{feedback.nextStep}</p></div>}
            {feedback.homework && <div><span>Home practice</span><p>{feedback.homework}</p></div>}
          </div>
        )}
        {feedback.practiceWords?.length > 0 && <PracticeWordSpeaker words={feedback.practiceWords} />}
        {feedback.grammarFocus?.length > 0 && <div className="parent-feedback-chip-row parent-feedback-chip-row--grammar"><b>Grammar focus</b>{feedback.grammarFocus.map((focus) => <i key={focus}>{focus}</i>)}</div>}
        {feedback.resourceLinks?.length > 0 && <div className="parent-feedback-resources"><b><BookOpen size={13} /> Practice resources</b>{feedback.resourceLinks.map((link, index) => <a key={`${link.url}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer" title={link.url}>{link.resourceType === 'video' ? '🎬' : link.resourceType === 'worksheet' ? '📝' : link.resourceType === 'quiz' ? '❓' : link.resourceType === 'reading' ? '📖' : link.resourceType === 'audio' ? '🎧' : '🔗'} {link.title}</a>)}</div>}
      </div>
    </section>
  )
}

function BookingCard({ booking, showStudent = false, showTeacher = false, actions, onEnterClassroom, onManageBooking, onOpenChat }) {
  const student = getAccountById(booking.studentId)
  const teacher = getAccountById(booking.teacherId)
  const learner = student?.children?.find((item) => item.id === booking.learnerId) || student?.child
  const person = showStudent ? (learner?.name || booking.learnerName) : showTeacher ? (teacher?.fullName || booking.teacherName) : ''
  const classroom = teacher?.teacher?.classroom || {}
  const meetingPlatform = classroom.platform === 'voov' ? 'VooV' : 'Zoom'
  const meetingLink = classroom.platform === 'voov' ? classroom.voovLink : classroom.zoomLink
  const session = booking.classroomSummary
  const sessionMinutes = session?.elapsedSeconds ? Math.max(1, Math.round(session.elapsedSeconds / 60)) : 0
  /* One gate for every role: enabled everywhere except the blocked region,
     where the card shows a plain explanation instead of a button that would
     fail to connect. See classroomFeature.js. */
  const classroomEntry = classroomEntryState()

  /* The whole row is colour-coded, not just a badge: red down the edge for
     a booked class, amber for a free trial. A teacher scanning a list needs
     to see which is which before reading a word of it. */
  return (
    <article className={`lesson-card lesson-card--status-${booking.status} ${booking.isTrialClass ? 'lesson-card--trial' : 'lesson-card--regular'}`}>
      {/* The big day/month badge follows the family's own calendar: a Manila
          morning lesson is still the previous evening in New York, and the
          badge used to disagree with the date printed beside it. */}
      <div className="lesson-card__date">
        <strong>{lessonDayNumber(booking.date, booking.time)}</strong>
        <span>{lessonMonthLabel(booking.date, booking.time)}</span>
      </div>
      <div className="lesson-card__main">
        <div className="lesson-card__top" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <StatusBadge status={booking.status} />
          <span>{booking.duration} min</span>
          
          {/* Trial or regular, stated outright on every card.
              A teacher opening their day needs to know which lessons are
              trials before the lesson, not after it. Inline SVG icons, not
              emoji: 🎁 and 🏆 render as empty boxes on many machines. */}
          <span className={`class-kind-chip class-kind-chip--${booking.isTrialClass ? 'trial' : 'regular'}`}>
            {booking.isTrialClass ? <Gift size={12} /> : <CheckCircle2 size={12} />}
            {booking.isTrialClass ? 'Free trial' : 'Regular class'}
          </span>
          {booking.isTrialClass && booking.trialEnrolled && (
            <span className="class-kind-chip class-kind-chip--enrolled">
              <Award size={12} /> Enrolled
            </span>
          )}
        </div>
        {/* Subject sits above the focus so a parent scanning a list of
            lessons can tell maths from English at a glance. Older bookings
            have no subject field and resolve to English. */}
        <h3><span className={`booking-subject booking-subject--${resolveSubject(booking.subject).id}`}>{subjectName(booking.subject)}</span> {booking.focus}</h3>
        <p className="lesson-card__details" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', margin: '8px 0' }}>
          {person && (
            <strong 
              className="booking-person-name"
              style={{
                fontSize: '1.344rem', // Make it BIGGER as requested!
                fontWeight: '900',
                padding: '4px 10px',
                borderRadius: '8px',
                background: booking.isTrialClass ? '#ffebd0' : '#effbd5',
                color: '#321568',
                display: 'inline-flex',
                alignItems: 'center',
                boxShadow: '0 2px 4px rgba(0,0,0,0.06)'
              }}
            >
              {showTeacher ? <GraduationCap size={17} style={{ marginRight: '6px' }} /> : <UserRound size={17} style={{ marginRight: '6px' }} />}
              {/* The name itself opens the conversation, the way it does
                  everywhere else people chat. The Message button below
                  stays, because on a lesson card it is the clearer target. */}
              {showTeacher ? 'Teacher' : 'Student'}: {onOpenChat && person ? (
                <button
                  type="button"
                  className="chat-name-button"
                  title={`Message ${person}`}
                  onClick={(event) => {
                    event.stopPropagation()
                    onOpenChat(
                      showStudent ? booking.studentId : booking.teacherId,
                      showStudent ? (booking.learnerName || 'Parent') : (booking.teacherName || 'Teacher'),
                    )
                  }}
                >{person}</button>
              ) : person}
            </strong>
          )}
          <span style={{ fontSize: '1rem', color: 'var(--portal-muted)' }}>
            {formatLessonDate(booking.date, booking.time)} at <strong className="lesson-time">{formatTime(booking.time, booking.date)}</strong>
          </span>
        </p>
        {['confirmed', 'ongoing'].includes(booking.status) && <div className="lesson-classroom-actions">{classroomEntry.enabled
          ? (onEnterClassroom && <button className="tutorpro-classroom-link" onClick={() => onEnterClassroom(booking)}><Video size={14} /> {booking.status === 'ongoing' ? 'Resume private classroom' : 'Enter private classroom'} <ShieldCheck size={11} /></button>)
          /* Not a link and not a button: wherever the classroom cannot run -
             switched off, or a region whose network cannot hold the call -
             anything clickable here would be a dead end. The note explains
             why, and the external meeting link beside it remains. */
          : <span className="classroom-coming-soon" title={classroomEntry.note}><Video size={14} /> {classroomEntry.label}{classroomEntry.note === CLASSROOM_REGION_NOTE && <small className="classroom-region-note">{classroomEntry.note}</small>}</span>}{meetingLink ? <a className="private-class-link" href={meetingLink} target="_blank" rel="noopener noreferrer"><Video size={13} /> {meetingPlatform} meeting link</a> : <span className="meeting-link-pending"><Clock3 size={12} /> External meeting link not configured</span>}</div>}
        {/* The Message button. BookingCard has always accepted an onOpenChat
            prop and five callers pass one, but nothing ever rendered a
            control for it — so the chat was unreachable from a lesson. */}
        {onOpenChat && (person || booking.teacherName) && (
          <button
            type="button"
            className="booking-chat-button"
            onClick={() => onOpenChat(
              showStudent ? booking.studentId : booking.teacherId,
              showStudent ? (booking.learnerName || 'Parent') : (booking.teacherName || 'Teacher'),
            )}
          >
            <MessageSquareText size={14} /> Message {showStudent ? (booking.learnerName ? `${booking.learnerName}’s parent` : 'parent') : (booking.teacherName || 'teacher')}
          </button>
        )}
        {booking.teacherNote && <small>Lesson note: {booking.teacherNote}</small>}
        {booking.slotComment && <div className="booking-slot-comment"><MessageSquareText size={13} /><span><strong>Booking comment</strong>{booking.slotComment}</span></div>}
        {booking.attendance && (() => {
          const summary = attendanceSummary(booking)
          if (summary.id === 'none') return null
          const studentLate = summary.student ? punctuality(booking, summary.student.joinedAt) : null
          return (
            <div className={`booking-attendance booking-attendance--${summary.tone}`}>
              <UserCheck size={14} />
              <div>
                <strong>{summary.label}</strong>
                <span>
                  {summary.student?.presentSeconds ? `Student present ${formatPresence(summary.student.presentSeconds)}` : summary.student ? 'Student joined' : 'Student absent'}
                  {studentLate && studentLate.minutesLate > 5 ? ` · ${studentLate.label}` : ''}
                  {summary.teacher?.presentSeconds ? ` · Teacher ${formatPresence(summary.teacher.presentSeconds)}` : ''}
                </span>
              </div>
            </div>
          )
        })()}
        {/*
          * Lesson recordings are classroom Storage objects and can be up to
          * 1 GB each, so playback is the single largest source of Storage
          * egress on the site. With the classroom disabled the player is not
          * rendered, which means no signed-URL request and no download.
          *
          * NOTHING IS DELETED: every recording stays in the
          * `classroom-recordings` bucket and the booking still lists them.
          * Turning the feature flag back on restores playback untouched.
          */}
        {CLASSROOM_ENABLED && RecordingPlayback && booking.classroomRecordings?.length > 0 && <Suspense fallback={null}><RecordingPlayback recordings={booking.classroomRecordings} canDownload={showStudent} /></Suspense>}
        {session && <div className="booking-classroom-summary"><Video size={14} /><div><strong>Classroom recap saved</strong><span>{sessionMinutes ? `${sessionMinutes} min · ` : ''}⭐ {session.classStars || 0} · {session.coursewareTitle || 'Courseware'}{session.presentedFileName ? ` · ${session.presentedFileName}` : ''}{session.lastStudentReaction?.label ? ` · ${session.lastStudentReaction.emoji || ''} ${session.lastStudentReaction.label}` : ''}</span></div></div>}
        <div className="booking-utility-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
          {onManageBooking && <button className="manage-booking-button" onClick={() => onManageBooking(booking)}><MessageSquareText size={14} /> Comment or manage</button>}

          {booking.status === 'confirmed' && <button className="add-calendar-button" onClick={() => downloadBookingCalendar(booking, { teacherName: teacher?.fullName || booking.teacherName, learnerName: learner?.name || booking.learnerName })}><CalendarPlus size={14} /> Add to phone calendar</button>}
        </div>
        {booking.teacherFeedback && <TeacherFeedbackSummary feedback={booking.teacherFeedback} />}
        {booking.studentRating && <div className="lesson-rating-preview"><Star size={12} fill="currentColor" /> {booking.studentRating.score}/5 {booking.studentRating.comment && <span>“{booking.studentRating.comment}”</span>}</div>}
      </div>
      {actions && <div className="lesson-card__actions">{actions}</div>}
    </article>
  )
}

export function DirectChatModal({ currentUserId, currentUserRole, targetUserId, targetUserName, onClose }) {
  const [messages, setMessages] = useState(() => readLocalThread(currentUserId, targetUserId))
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  // What actually happened to the last message, so the UI never implies an
  // email that was not sent.
  const [notice, setNotice] = useState('')
  const messagesEndRef = useRef(null)

  const sendMessage = async (event) => {
    event.preventDefault()
    const body = text.trim()
    if (!body || sending) return
    setSending(true)
    setError('')
    setNotice('')
    try {
      const result = await sendDirectMessage({
        senderId: currentUserId,
        senderRole: currentUserRole,
        recipientId: targetUserId,
        body,
      })
      setMessages(readLocalThread(currentUserId, targetUserId))
      setText('')
      setNotice(result.emailed
        ? `Sent · ${targetUserName} has been emailed.`
        : `Sent. ${result.emailError || 'No email alert was sent.'}`)
    } catch (caught) {
      setError(caught.message)
    } finally {
      setSending(false)
    }
  }

  useEffect(() => {
    let active = true
    // Show the cached copy immediately, then reconcile with the server.
    fetchThread(currentUserId, targetUserId).then((thread) => {
      if (active) setMessages(thread)
    })
    markThreadRead(currentUserId, targetUserId)

    /*
     * Live delivery replaces the old 3-second localStorage poll. Realtime
     * pushes a new message the moment it is written, which is both instant
     * and far cheaper than polling an open dashboard.
     */
    const unsubscribe = subscribeToDirectMessages(currentUserId, (incoming) => {
      if (incoming.senderId !== targetUserId) return
      setMessages(mergeThread(currentUserId, targetUserId, [incoming]))
      markThreadRead(currentUserId, targetUserId)
    })

    const onLocalChange = () => {
      if (active) setMessages(readLocalThread(currentUserId, targetUserId))
    }
    window.addEventListener('tutorpro:data-change', onLocalChange)
    return () => {
      active = false
      unsubscribe()
      window.removeEventListener('tutorpro:data-change', onLocalChange)
    }
  }, [currentUserId, targetUserId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  /* Group consecutive messages from the same person: a column of repeated
     avatars and timestamps reads as noise rather than a conversation. */
  const rows = messages.map((message, index) => ({
    ...message,
    mine: message.senderId === currentUserId,
    startsRun: index === 0 || messages[index - 1].senderId !== message.senderId,
  }))

  return (
    /*
     * A docked panel, not a centre modal.
     *
     * This used to be a `portal-dialog-backdrop` at z-index 9999: a dark
     * sheet over the whole dashboard with a 450x550 box in the middle. You
     * could not look at the booking, the schedule or the student's profile
     * while typing about them, which is the one thing you always want to do
     * while writing a message.
     *
     * Docked bottom-right it behaves like every other chat people already
     * know, and the dashboard stays readable behind it. On a phone there is
     * no room to dock anything, so it becomes a full-height sheet.
     */
    <section
      className="direct-chat"
      role="dialog"
      aria-label={`Chat with ${targetUserName}`}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}
    >
      <header className="direct-chat__head">
        <span className="direct-chat__avatar" aria-hidden="true">{initials(targetUserName)}</span>
        <div>
          <strong>{targetUserName}</strong>
          <small>{currentUserRole === 'teacher' ? 'Parent' : currentUserRole === 'admin' ? 'Member' : 'Teacher'} · replies by email too</small>
        </div>
        <button type="button" className="direct-chat__close" onClick={onClose} aria-label="Close chat"><X size={18} /></button>
      </header>

      <div className="direct-chat__messages">
        {rows.length ? rows.map((message) => (
          <div key={message.id} className={`direct-chat__row${message.mine ? ' is-mine' : ''}${message.startsRun ? ' starts-run' : ''}`}>
            <div className="direct-chat__bubble">
              <p>{message.body}</p>
              <time dateTime={message.createdAt}>
                {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </time>
            </div>
          </div>
        )) : (
          <div className="direct-chat__empty">
            {/* lucide, not an emoji: a device without the glyph drew an
                empty box in the middle of the empty state. */}
            <span><MessageSquareText size={26} /></span>
            <strong>No messages yet</strong>
            <small>Say hello to start. {targetUserName} is emailed whenever you send a message.</small>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Honest feedback: a message can send successfully while its email
          alert fails, and the two must not be conflated. */}
      {error && <p className="direct-chat__note direct-chat__note--bad" role="alert">{error}</p>}
      {notice && !error && <p className="direct-chat__note" role="status">{notice}</p>}

      <form className="direct-chat__compose" onSubmit={sendMessage}>
        <input
          type="text"
          placeholder={sending ? 'Sending…' : 'Write a message…'}
          value={text}
          disabled={sending}
          autoFocus
          onChange={(event) => setText(event.target.value)}
          aria-label="Message"
        />
        <button type="submit" disabled={!text.trim() || sending} aria-label="Send message">
          <Send size={17} />
        </button>
      </form>
    </section>
  )
}

/**
 * The people you can message, as a list of names you click.
 *
 * The admin dashboard has had this for a while: a name in the Students or
 * Teachers table opens a docked chat. Parents and teachers had nothing of
 * the sort — their only way in was the Message button on a lesson card, so
 * a parent with no upcoming lesson could not reach anybody at all, and the
 * "support" page was a full-height form asking a signed-in parent to type
 * their own name and email again.
 *
 * One list, one click, same docked panel in all three dashboards.
 */
/**
 * Add a recovery email to an account that has none.
 *
 * A parent who registered with a WhatsApp number or WeChat ID has no
 * mailbox on file: their login is a handle this site invents so Supabase
 * has something email-shaped to store. If they forget their password
 * there is nowhere to send a code. This is where they fix that - and
 * where an administrator can fix it for a family who cannot.
 */
function RecoveryEmailCard({ account, onSaved, adminFor = null }) {
  const target = adminFor || account
  const state = recoveryStateFor(target)
  const [value, setValue] = useState(state.recoveryEmail || '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  /*
   * What the DATABASE came back with, as distinct from what is typed in
   * the box.
   *
   * The admin side used to save correctly and then look like it had not:
   * its onSaved did nothing, so the dashboard's copy of the family never
   * learned the address, and navigating away and back showed an empty
   * field again. Indistinguishable from a failed write, and reported as
   * exactly that.
   */
  const [confirmed, setConfirmed] = useState(state.recoveryEmail || '')

  const save = async () => {
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      const stored = await saveRecoveryEmail(target.id, value, target.loginId || target.email || '')
      setConfirmed(stored)
      setValue(stored)
      setSaved(true)
      onSaved?.(stored)
      window.setTimeout(() => setSaved(false), 2600)
    } catch (caught) {
      setError(caught.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="portal-card recovery-email-card">
      <div className="portal-card__heading portal-card__heading--small">
        <div>
          <span className="portal-kicker">Password recovery</span>
          <h2>{adminFor ? 'Recovery email for this family' : 'Where should we send a reset code?'}</h2>
          <p>
            {state.loginIsReal
              ? `This account signs in with ${state.login}, so a reset code can already be sent there. You can add a second address as a backup.`
              : `This account signs in with ${state.login || 'a phone number or WeChat ID'}, which is not a mailbox. Without an email address here, a forgotten password can only be fixed by contacting us.`}
          </p>
        </div>
        {state.reachableAt || confirmed
          ? <span className="recovery-email-card__state recovery-email-card__state--ok"><ShieldCheck size={14} /> Reset possible</span>
          : <span className="recovery-email-card__state recovery-email-card__state--warn"><AlertTriangle size={14} /> No way to reset</span>}
      </div>

      <label className="recovery-email-card__field">
        <span>Recovery email</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          value={value}
          placeholder="name@example.com"
          onChange={(event) => { setValue(event.target.value); setError(''); setSaved(false) }}
        />
      </label>

      {error && <div className="portal-error" role="alert">{error}</div>}
      {saved && <span className="saved-label"><Check size={14} /> Saved. A reset code can now be sent here.</span>}
      {confirmed && !error && (
        <p className="recovery-email-card__confirmed">
          <ShieldCheck size={14} /> Stored in the database: <strong>{confirmed}</strong>
        </p>
      )}

      <div className="recovery-email-card__actions">
        <button type="button" className="portal-primary-button" onClick={save} disabled={saving}>
          {saving ? 'Saving…' : state.recoveryEmail ? 'Update recovery email' : 'Save recovery email'}
        </button>
        {state.recoveryEmail && (
          <button type="button" className="portal-secondary-button" disabled={saving} onClick={() => { setValue(''); save() }}>
            Remove
          </button>
        )}
      </div>
      <small className="recovery-email-card__note">
        Used only to send a password reset code. It does not change how you log in, and it is never shown to teachers or other families.
      </small>
    </section>
  )
}

function ChatPeoplePanel({ kicker, title, intro, people, onOpen, emptyTitle, emptyText }) {
  return (
    <section className="portal-card chat-people-card">
      <div className="portal-card__heading portal-card__heading--small">
        <div><span className="portal-kicker">{kicker}</span><h2>{title}</h2>{intro && <p>{intro}</p>}</div>
      </div>
      {people.length ? (
        <div className="chat-people">
          {people.map((person) => (
            <article className={`chat-person${person.kind === 'support' ? ' chat-person--support' : ''}`} key={person.key || person.id}>
              <span className={`chat-person__avatar${person.kind === 'support' ? ' chat-person__avatar--support' : ''}`} aria-hidden="true">
                {person.kind === 'support' ? <Headphones size={19} /> : initials(person.name)}
              </span>
              <div>
                <strong>
                  <button
                    type="button"
                    className="chat-name-button"
                    title={`Message ${person.name}`}
                    onClick={() => onOpen(person)}
                  >{person.name}</button>
                </strong>
                <small>{person.subtitle}</small>
              </div>
              <button type="button" className="chat-person__open" onClick={() => onOpen(person)} aria-label={`Message ${person.name}`}>
                <MessageSquareText size={15} /> Message
              </button>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={MessageSquareText} title={emptyTitle} text={emptyText} />
      )}
    </section>
  )
}

export function BookingSlotDialog({ booking, account, onClose, onChanged }) {
  const student = getAccountById(booking.studentId)
  const learner = student?.children?.find((item) => item.id === booking.learnerId) || student?.child
  const learnerName = learner?.name || booking.learnerName || 'Student'
  const teacher = getAccountById(booking.teacherId)
  const [current, setCurrent] = useState(booking)
  const [comment, setComment] = useState(booking.slotComment || '')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [previousStatus, setPreviousStatus] = useState('')
  const [error, setError] = useState('')
  const canComment = account.role === 'admin' || (account.role === 'teacher' && account.id === booking.teacherId)
  const canCancel = account.role === 'admin'
    || (account.role === 'teacher' && account.id === booking.teacherId)
    || (account.role === 'student' && account.id === booking.studentId)
  const cancellable = !['ongoing', 'completed', 'absent', 'cancelled', 'declined'].includes(current.status)

  const changed = (updated) => {
    setCurrent(updated)
    onChanged?.(updated)
  }

  const saveComment = async () => {
    const normalized = comment.trim()
    if (normalized.length > 500) {
      setError('Keep the booking comment under 500 characters.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const updated = updateBooking(current.id, {
        slotComment: normalized,
        slotCommentAuthor: account.role,
        slotCommentUpdatedAt: new Date().toISOString(),
      })
      changed(updated)
      if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'The shared booking database did not confirm the comment in time.')
      setSaved(true)
      window.setTimeout(() => setSaved(false), 2200)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const cancelBookingSlot = async () => {
    const statusBeforeCancel = current.status
    setSaving(true)
    setError('')
    try {
      const updated = updateBooking(current.id, { status: 'cancelled' })
      setPreviousStatus(statusBeforeCancel)
      setConfirmCancel(false)
      changed(updated)
      if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'The shared booking database did not confirm the cancellation in time.')
      void notifyBookingParticipants(updated, 'cancelled')
    } catch (cancelError) {
      setError(cancelError.message)
    } finally {
      setSaving(false)
    }
  }

  const undoCancellation = async () => {
    if (!previousStatus) return
    setSaving(true)
    setError('')
    try {
      const updated = updateBooking(current.id, { status: previousStatus })
      setPreviousStatus('')
      changed(updated)
      if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'The shared booking database did not confirm the restored booking in time.')
      void notifyBookingParticipants(updated, 'restored')
    } catch (undoError) {
      setError(undoError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop booking-slot-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog booking-slot-dialog" role="dialog" aria-modal="true" aria-labelledby="booking-slot-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close booking details"><X size={19} /></button>
        <div className="booking-slot-dialog__heading"><span><CalendarCheck2 size={25} /></span><div><small>Booked calendar slot</small><h2 id="booking-slot-title">{learnerName}</h2><p>{formatLessonDate(current.date, current.time, true)} at <strong>{formatTime(current.time, current.date)}</strong> · {current.duration} minutes</p></div><StatusBadge status={current.status} /></div>

        <div className="booking-slot-facts"><div><span>Student</span><strong>{learnerName}</strong></div><div><span>Teacher</span><strong>{teacher?.fullName || current.teacherName || 'Teacher'}</strong></div><div><span>Lesson focus</span><strong>{current.focus}</strong></div></div>
        {current.note && <div className="booking-parent-note"><MessageSquareText size={16} /><div><strong>Parent booking note</strong><span>{current.note}</span></div></div>}

        <div className="booking-comment-editor">
          <div><span>Comment beside {learnerName}’s booked slot</span>{saved && <em><Check size={13} /> Saved live</em>}</div>
          {canComment ? <><textarea value={comment} onChange={(event) => { setComment(event.target.value); setSaved(false); setError('') }} maxLength="500" placeholder={`Write a reminder or lesson comment for ${learnerName}…`} /><div className="booking-comment-actions"><small>{comment.length}/500 · Visible to the parent, teacher and administrator</small><button onClick={saveComment} disabled={saving || comment.trim() === (current.slotComment || '').trim()}><Save size={15} /> {saving ? 'Saving…' : 'Save comment'}</button></div></> : <div className="booking-comment-readonly">{current.slotComment ? <><MessageSquareText size={16} /><span>{current.slotComment}</span></> : <span>No teacher comment has been added to this booking yet.</span>}</div>}
        </div>

        {/* Mark an EXISTING lesson as a trial or a regular class.
            Choosing at booking time is not enough on its own: most lessons
            are booked by the parent, and the school often only learns which
            arrangement applies afterwards. This works on any booking, from
            any calendar, and the teacher sees the change immediately. */}
        {account.role === 'admin' && (
          <div className="booking-kind-editor">
            <div>
              <strong>Class type</strong>
              <small>What {teacher?.fullName || current.teacherName || 'the teacher'} sees on their dashboard.</small>
            </div>
            <div className="booking-kind-switch" role="group" aria-label="Mark this class as a trial or a regular class">
              {[['regular', 'Regular class'], ['trial', 'Free trial']].map(([value, label]) => {
                const isTrial = value === 'trial'
                const active = Boolean(current.isTrialClass) === isTrial
                return (
                  <button
                    key={value}
                    type="button"
                    className={active ? 'active' : ''}
                    aria-pressed={active}
                    disabled={saving || active}
                    onClick={async () => {
                      setSaving(true)
                      setError('')
                      try {
                        const updated = updateBooking(current.id, {
                          isTrialClass: isTrial,
                          classKindSetBy: 'admin',
                          // A class that is no longer a trial cannot be an
                          // enrolled trial, or the teacher payout note would
                          // contradict the class type beside it.
                          ...(isTrial ? {} : { trialEnrolled: false }),
                        })
                        changed(updated)
                        if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'Could not sync booking.')
                      } catch (kindError) {
                        setError(kindError.message)
                      } finally {
                        setSaving(false)
                      }
                    }}
                  >
                    {isTrial ? <Gift size={14} /> : <CheckCircle2 size={14} />} {label}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Trial Class Enrollment Settings for Admin */}
        {account.role === 'admin' && current.isTrialClass && (
          <div className="booking-trial-enrollment-editor" style={{ marginTop: '15px', padding: '12px', background: 'rgba(188, 233, 78, 0.08)', borderRadius: '8px', border: '1px solid rgba(188, 233, 78, 0.25)', marginBottom: '15px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', userSelect: 'none' }}>
              <input 
                type="checkbox" 
                checked={Boolean(current.trialEnrolled)} 
                onChange={async (e) => {
                  const val = e.target.checked
                  setSaving(true)
                  try {
                    const updated = updateBooking(current.id, { trialEnrolled: val })
                    changed(updated)
                    if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'Could not sync booking.')
                  } catch (err) {
                    setError(err.message)
                  } finally {
                    setSaving(false)
                  }
                }} 
                disabled={saving}
                style={{ width: '18px', height: '18px', accentColor: '#bce94e', cursor: 'pointer' }}
              />
              <div>
                <strong style={{ display: 'block', fontSize: '1.06rem', color: '#166534' }}>Successful trial — student enrolled</strong>
                <span style={{ fontSize: '0.967rem', color: '#b9adc7' }}>Marking this trial class as enrolled will upgrade the teacher's payout from ₱40 to ₱100!</span>
              </div>
            </label>
          </div>
        )}

        {error && <div className="portal-error" role="alert">{error}</div>}
        {previousStatus && <div className="booking-undo-banner"><div><strong>Booking cancelled</strong><span>The calendar slot has been released.</span></div><button onClick={undoCancellation} disabled={saving}><RotateCcw size={15} /> Undo cancellation</button></div>}
        {confirmCancel && !previousStatus && <div className="booking-cancel-confirm"><div><strong>Cancel this booking?</strong><span>This releases the lesson slot. You can undo it while this window remains open.</span></div><button onClick={() => setConfirmCancel(false)} disabled={saving}>Keep booking</button><button className="danger" onClick={cancelBookingSlot} disabled={saving}>{saving ? 'Cancelling…' : 'Confirm cancellation'}</button></div>}

        <div className="booking-slot-dialog__footer"><button className="portal-secondary-button" onClick={onClose}>Close</button>{current.status === 'confirmed' && <button className="add-calendar-button" onClick={() => downloadBookingCalendar(current, { teacherName: teacher?.fullName || current.teacherName, learnerName })}><CalendarPlus size={16} /> Add calendar reminder</button>}{canCancel && cancellable && !confirmCancel && !previousStatus && <button className="booking-cancel-button" onClick={() => setConfirmCancel(true)}><XCircle size={16} /> Cancel booking</button>}</div>
      </section>
    </div>
  )
}

/**
 * `adminBooking` — an administrator is operating this panel: they choose
 *   whether the class is a trial, and the booking is confirmed immediately.
 * `useCredits` — the family's paid credits are checked and spent. Defaults
 *   to the old behaviour (parents yes, the dedicated admin screen no) so
 *   nothing about money changes by accident.
 */
function BookLessonPanel({ account, learner: learnerProp, onBooked, adminBooking = false, useCredits = !adminBooking }) {
  let teachers = getApprovedTeachers()
  const learner = learnerProp || account.child

  if (!adminBooking && learner?.assignedTeacherId) {
    teachers = teachers.filter((t) => t.id === learner.assignedTeacherId)
  }
  /*
   * `subject` drives two things: which teachers can be picked, and which
   * lesson-focus options are offered. It defaults to English so the flow is
   * unchanged for every family already using the site.
   */
  /* `classKind` is only used when an administrator is booking. A parent
     never sees it: their first lesson is the free trial automatically. */
  /* A learner added without a learning goal used to leave `focus` empty.
     The dropdown still LOOKED filled in — a browser shows the first option
     when the value is missing — so the form refused to submit with
     "Choose one or more available times", pointing at the calendar rather
     than the empty field. Fall back to the first real option. */
  const [form, setForm] = useState({
    teacherId: account.preferredTeacherId || '',
    duration: '25',
    focus: focusOptionsFor(DEFAULT_SUBJECT_ID).includes(learner.goal) ? learner.goal : focusOptionsFor(DEFAULT_SUBJECT_ID)[0],
    note: '',
    subject: DEFAULT_SUBJECT_ID,
    classKind: 'regular',
  })
  const [selectedLessons, setSelectedLessons] = useState([])
  /* Admin-only monthly repeat: see expandLessonsAcrossMonth in bookings.js. */
  const [monthlyRepeat, setMonthlyRepeat] = useState(false)
  const [repeatMonth, setRepeatMonth] = useState(() => new Date().toISOString().slice(0, 7))
  const [skippedNotice, setSkippedNotice] = useState(null)
  const [weekOffset, setWeekOffset] = useState(0)
  const [error, setError] = useState('')
  const [successCount, setSuccessCount] = useState(0)
  /*
   * Show teachers who cover the chosen subject. If none are recorded for it
   * yet, fall back to the full list rather than an empty dropdown: a teacher
   * whose subjects were never filled in still teaches, and an empty picker
   * would silently block booking altogether.
   */
  const subjectTeachers = teachers.filter((teacher) => teacherTeachesSubject(teacher, form.subject))
  const bookableTeachers = subjectTeachers.length ? subjectTeachers : teachers
  const selectedTeacherId = bookableTeachers.some((teacher) => teacher.id === form.teacherId) ? form.teacherId : bookableTeachers[0]?.id || ''
  const selectedTeacher = bookableTeachers.find((teacher) => teacher.id === selectedTeacherId)
  const teacherBookings = selectedTeacherId ? getBookings({ teacherId: selectedTeacherId }) : []
  /* Live preview of what the monthly repeat will actually create, so the
     admin sees the full list of dates BEFORE pressing the book button. */
  const monthPlan = adminBooking && monthlyRepeat && selectedLessons.length
    ? expandLessonsAcrossMonth(selectedLessons, repeatMonth, { existingBookings: teacherBookings })
    : null

  const update = (event) => {
    const { name, value } = event.target
    setForm((current) => {
      const next = { ...current, [name]: value }
      // Each subject has its own focus list, so a focus carried over from the
      // previous subject would be meaningless on the booking.
      if (name === 'subject' && !focusOptionsFor(value).includes(current.focus)) {
        next.focus = focusOptionsFor(value)[0]
      }
      return next
    })
    if (['teacherId', 'duration', 'subject'].includes(name)) setSelectedLessons([])
    setError('')
    setSuccessCount(0)
  }

  const selectSlot = ({ date, time }, mode = 'toggle') => {
    const key = `${date}-${time}`
    setSelectedLessons((current) => {
      const exists = current.some((selection) => `${selection.date}-${selection.time}` === key)
      if (mode === 'remove' || (mode === 'toggle' && exists)) return current.filter((selection) => `${selection.date}-${selection.time}` !== key)
      if (exists || current.length >= 12) return current
      const start = timeToMinutes(time)
      const end = start + (Math.ceil(Number(form.duration) / 30) * 30)
      const overlaps = current.some((selection) => {
        if (selection.date !== date) return false
        const selectedStart = timeToMinutes(selection.time)
        const selectedEnd = selectedStart + (Math.ceil(Number(selection.duration || form.duration) / 30) * 30)
        return start < selectedEnd && end > selectedStart
      })
      if (overlaps) return current
      return [...current, { date, time, duration: Number(form.duration) }].sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    })
    setError('')
    setSuccessCount(0)
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!selectedTeacherId) { setError('Choose a teacher before booking.'); return }
    if (!form.focus) { setError('Choose a lesson focus before booking.'); return }
    if (!selectedLessons.length) {
      setError('Choose one or more available times on the calendar to continue.')
      return
    }

    /* Monthly repeat (admin): swap the hand-picked slots for the expanded
       month plan. Skips are reported honestly after booking. */
    const useMonthlyPlan = adminBooking && monthlyRepeat && monthPlan
    const lessonsToBook = useMonthlyPlan ? monthPlan.lessons : selectedLessons
    if (useMonthlyPlan && !lessonsToBook.length) {
      setError('Every matching date in that month has passed or is already booked. Choose another month, or click different times on the calendar.')
      return
    }

    // Restrict bookings to only paid session count (booking credits) for Parent view
    const balance = typeof account.paidLessonsBalance === 'number' ? account.paidLessonsBalance : 0
    if (useCredits && lessonsToBook.length > balance) {
      setError(`⚠️ You only have ${balance} paid lesson credits left, but you are trying to book ${lessonsToBook.length} lessons. Please complete payment first so your booking credits can be added.`)
      return
    }

    let createdCount = 0
    let trialBooked = false
    try {
      for (const selection of lessonsToBook) {
        let booking = createBooking({
          ...form,
          ...selection,
          // Only an administrator may set this; a parent's booking keeps the
          // automatic "first lesson is the free trial" rule.
          classKind: adminBooking ? form.classKind : undefined,
          teacherId: selectedTeacherId,
          teacherName: selectedTeacher.fullName,
          studentId: account.id,
          learnerId: learner.id,
          learnerName: learner.name,
          learnerProfile: learner,
        })
        if (adminBooking) booking = updateBooking(booking.id, { status: 'confirmed' })
        if (cloudSyncEnabled()) await withTimeout(syncBookingNow(booking), 10000, 'The shared booking database did not respond in time.')
        void notifyBookingParticipants(booking, adminBooking ? 'confirmed' : 'requested')
        if (booking.classKind === 'trial') trialBooked = true
        createdCount += 1
      }
      /* Conversion events (Vercel Web Analytics, owner approval 2026-12).
         Counts and flags only - no child names, no emails, no personal data. */
      if (createdCount > 0) track('lesson_booked', { lessons: createdCount, trial: trialBooked })
      if (trialBooked) track('free_trial_booked', { lessons: createdCount })
      
      // Update account paidLessonsBalance credits upon successful booking
      if (useCredits) {
        updateAccount(account.id, { paidLessonsBalance: balance - createdCount })
      }
      onBooked()

      setSuccessCount(createdCount)
      setSelectedLessons([])
      setSkippedNotice(useMonthlyPlan && monthPlan.skipped.length
        ? { skipped: monthPlan.skipped.length, reasons: [...new Set(monthPlan.skipped.map((skip) => skip.reason))].join(', ') }
        : null)
      setMonthlyRepeat(false)
      setForm((current) => ({ ...current, note: '' }))
    } catch (bookingError) {
      if (createdCount) {
        setSuccessCount(createdCount)
        setSelectedLessons((current) => current.slice(createdCount))
        onBooked()
      }
      setError(`${createdCount ? `${createdCount} lesson${createdCount > 1 ? 's were' : ' was'} saved. ` : ''}${bookingError.message}`)
    }
  }

  if (account.status === 'suspended') {
    return (
      <div className="portal-view">
        <div className="portal-page-heading"><div><span className="portal-kicker">Family account access</span><h1>Account suspended</h1><p>All student profiles in this family account are temporarily paused.</p></div></div>
        <section className="student-suspended-card"><span><Ban size={30} /></span><div><small>Family account · Suspended</small><h2>{learner.name} cannot book while this account is suspended.</h2><p>Contact the TutorPro Online English administrator to restore access.</p>{adminBooking && <button className="portal-primary-button" onClick={() => { updateAccount(account.id, { status: 'active' }); onBooked() }}>Restore family account <UserCheck size={16} /></button>}</div></section>
      </div>
    )
  }

  if (learner.accessStatus === 'suspended') {
    return (
      <div className="portal-view">
        <div className="portal-page-heading"><div><span className="portal-kicker">Student access</span><h1>Profile suspended</h1><p>This learner cannot schedule or enter new classes while suspended.</p></div></div>
        <section className="student-suspended-card"><span><Ban size={30} /></span><div><small>Student status · Suspended</small><h2>{learner.name}’s learning profile is paused.</h2><p>Please contact the TutorPro Online English administrator to restore booking and classroom access.</p>{adminBooking && <button className="portal-primary-button" onClick={() => { updateLearnerAccess(account.id, learner.id, 'active'); onBooked() }}>Restore {learner.name} <UserCheck size={16} /></button>}</div></section>
      </div>
    )
  }



  return (
    <div className="portal-view">
      <div className="portal-page-heading">
        <div><span className="portal-kicker">Live availability</span><h1>Book one or multiple classes</h1><p>Click individual times or click and drag across the teacher’s available 30-minute slots.</p></div>
      </div>
      <section className="portal-card booking-calendar-card">
        <div className="booking-controls">
          <label><span>Subject</span><select name="subject" value={form.subject} onChange={update}>{OFFERED_SUBJECTS.map((subject) => <option value={subject.id} key={subject.id}>{subject.name}</option>)}</select></label>
          <label><span>Teacher</span><select name="teacherId" value={selectedTeacherId} onChange={update}>{bookableTeachers.map((teacher) => <option value={teacher.id} key={teacher.id}>{teacher.fullName} · {teacher.teacher.specialization}</option>)}</select></label>
          {/* A dropdown cannot show a face - an <option> may only contain
              text - so the chosen teacher is shown beside it. Parents were
              booking a name with no idea who it belonged to. */}
          {selectedTeacher && (
            <div className="booking-teacher-preview">
              <ProfilePhoto accountId={selectedTeacher.id} name={selectedTeacher.fullName} className="booking-teacher-preview__photo" />
              <div>
                <strong>{selectedTeacher.fullName}</strong>
                <small>{selectedTeacher.teacher?.specialization}{selectedTeacher.teacher?.experience ? ` · ${selectedTeacher.teacher.experience} years teaching` : ''}</small>
              </div>
            </div>
          )}
          {/* Focus options change with the subject — "Reading comprehension"
              makes no sense on a maths lesson. */}
          <label><span>Lesson focus</span><select name="focus" value={form.focus} onChange={update}>{focusOptionsFor(form.subject).map((option) => <option key={option}>{option}</option>)}</select></label>
          <fieldset className="compact-duration"><legend>Lesson length</legend><div>{['25', '50'].map((duration) => <label className={form.duration === duration ? 'selected' : ''} key={duration}><input type="radio" name="duration" value={duration} checked={form.duration === duration} onChange={update} /><span>{duration} min</span></label>)}</div></fieldset>
          {/* Administrators only. A parent's first lesson is the free trial
              automatically; only the school knows when a class is a trial by
              arrangement, and the teacher needs to see which it is. */}
          {adminBooking && (
            <fieldset className="compact-duration class-kind-choice"><legend>Class type</legend><div>
              {[['regular', 'Regular class'], ['trial', 'Free trial']].map(([value, label]) => (
                <label className={form.classKind === value ? 'selected' : ''} key={value}>
                  <input type="radio" name="classKind" value={value} checked={form.classKind === value} onChange={update} />
                  <span>{label}</span>
                </label>
              ))}
            </div></fieldset>
          )}
        </div>

        {adminBooking && form.classKind === 'trial' && learnerHasUsedTrial(account.id, learner.id) && (
          <div className="portal-error class-kind-warning" role="status">
            <TriangleAlert size={17} />
            <div><strong>{learner.name} has already had a free trial</strong><span>Booking another one is allowed, but it will not be charged. Choose <b>Regular class</b> if this lesson should use a paid credit.</span></div>
          </div>
        )}

        {successCount > 0 && <div className="portal-success"><CheckCircle2 size={18} /><div><strong>{successCount} lesson{successCount > 1 ? 's' : ''} {adminBooking ? 'booked and confirmed!' : 'requested!'}</strong><span>{adminBooking ? 'The student and teacher calendars are reserved.' : 'The selected times are reserved while confirmation is pending.'}</span></div></div>}
        {error && <div className="portal-error" role="alert">{error}</div>}
        {successCount > 0 && skippedNotice && (
          <div className="portal-success monthly-repeat-skipped"><CheckCircle2 size={18} /><div><strong>{skippedNotice.skipped} date{skippedNotice.skipped === 1 ? '' : 's'} were skipped</strong><span>Reason{skippedNotice.skipped === 1 ? '' : 's'}: {skippedNotice.reasons}. Nothing was double-booked.</span></div></div>
        )}

        {teachers.length && selectedTeacher ? (
          <>{adminBooking && (
            <div className="monthly-repeat-card">
              <label className="monthly-repeat-toggle">
                <input
                  type="checkbox"
                  checked={monthlyRepeat}
                  onChange={(event) => { setMonthlyRepeat(event.target.checked); setError(''); setSuccessCount(0) }}
                />
                <span>
                  <strong>Repeat weekly through a whole month</strong>
                  <small>Books the selected weekday and time on every matching date of the month you choose — skipping past and already-booked dates.</small>
                </span>
              </label>
              {monthlyRepeat && (
                <div className="monthly-repeat-controls">
                  <label>
                    <span>Month</span>
                    <input
                      type="month"
                      value={repeatMonth}
                      min={new Date().toISOString().slice(0, 7)}
                      onChange={(event) => { setRepeatMonth(event.target.value || new Date().toISOString().slice(0, 7)); setError(''); setSuccessCount(0) }}
                    />
                  </label>
                  {monthPlan && (
                    <p className="monthly-repeat-preview" role="status">
                      Will book <strong>{monthPlan.lessons.length}</strong> lesson{monthPlan.lessons.length === 1 ? '' : 's'}
                      {monthPlan.lessons.length > 0 && <> ({monthPlan.lessons.slice(0, 4).map((lesson) => formatLessonDate(lesson.date, lesson.time, true)).join('; ')}{monthPlan.lessons.length > 4 ? '; …' : ''})</>}
                      {monthPlan.skipped.length > 0 && <> · {monthPlan.skipped.length} date{monthPlan.skipped.length === 1 ? '' : 's'} skipped ({[...new Set(monthPlan.skipped.map((skip) => skip.reason))].join(', ')})</>}
                      . Availability and overlaps are still checked for every lesson when you book.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          <div className="multi-book-tip"><CalendarPlus size={17} /><span><strong>Multi-book mode</strong> Click a time to select it, or hold and drag across several available times. Click selected times again to remove them.</span><em>{selectedLessons.length}/12 selected</em></div><ScheduleCalendar
            weekOffset={weekOffset}
            onWeekOffset={setWeekOffset}
            availabilitySlots={selectedTeacher.teacher.availabilitySlots || []}
            bookings={teacherBookings}
            duration={Number(form.duration)}
            selectedLessons={selectedLessons}
            onSelect={selectSlot}
            multiSelect
          /></>
        ) : (
          <EmptyState icon={Users} title="Teachers are being prepared" text="An administrator needs to approve a teacher before new lessons can be requested." />
        )}

        <form className="booking-confirm-bar" onSubmit={submit}>
          <div className={selectedLessons.length ? 'selected' : ''}>
            <span className="portal-card__icon"><Clock3 size={21} /></span>
            <div><small>{selectedLessons.length ? `${selectedLessons.length} lesson time${selectedLessons.length > 1 ? 's' : ''} selected` : 'Click or drag across available times'}</small><strong>{selectedLessons.length ? `${formatLessonDate(selectedLessons[0].date, selectedLessons[0].time, true)} at ${formatTime(selectedLessons[0].time, selectedLessons[0].date)}${selectedLessons.length > 1 ? ` + ${selectedLessons.length - 1} more` : ''}` : 'No time selected yet'}</strong><em>{form.duration} min per lesson · select up to 12 times</em></div>
          </div>
          <label><span>Note <i>applies to all selected lessons</i></span><input name="note" value={form.note} onChange={update} placeholder="Note for the teacher" /></label>
          <button className="portal-primary-button" type="submit" disabled={!selectedLessons.length}>{adminBooking ? `Book ${selectedLessons.length || ''} & confirm` : `Request ${selectedLessons.length || ''} lesson${selectedLessons.length === 1 ? '' : 's'}`} <ArrowRight size={17} /></button>
        </form>
      </section>
    </div>
  )
}

function RatingDialog({ booking, studentId, onClose, onSaved }) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // After a successful rating we thank the parent and offer to share it
  // publicly, rather than closing straight away.
  const [done, setDone] = useState(false)
  const teacher = getAccountById(booking.teacherId)

  /**
   * Confirm the review actually reached the shared database before closing.
   *
   * This used to save locally and fire the upload without waiting, the same
   * bug that lost teacher feedback: if the upload failed, the dialog still
   * closed and the parent believed their review was shared, when it existed
   * on one device and nowhere else.
   */
  const submit = async (event) => {
    event.preventDefault()
    if (saving) return
    setError('')
    setSaving(true)
    try {
      const saved = rateCompletedBooking(booking.id, studentId, rating, comment)
      if (cloudSyncEnabled()) {
        await withTimeout(
          syncBookingNow(saved),
          12000,
          'The shared database did not confirm your review in time.',
        )
      }
      setSaving(false)
      setDone(true)
    } catch (ratingError) {
      setError(`${ratingError.message} Your review is saved on this device, but your teacher will not see it until this succeeds.`)
      setSaving(false)
    }
  }

  const finish = () => onSaved()

  /**
   * The thank-you step, shown after the rating is safely stored.
   *
   * WHY THE PUBLIC LINK IS OFFERED TO EVERYONE
   * ------------------------------------------
   * This appears whatever the score. Showing it only to happy parents is
   * "cherry picking", which Trustpilot names as illegal and which gets a
   * profile publicly flagged. The wording therefore asks for an honest
   * experience and never for a number of stars, and no incentive is offered
   * because Trustpilot forbids all of them.
   *
   * WHY THE COMMENT IS OFFERED FOR COPYING
   * --------------------------------------
   * Trustpilot makes every reviewer create an account and confirm an email
   * before they can post. Parents were giving up at that wall, especially on a
   * phone and especially those who registered with WeChat or WhatsApp and have
   * no email address. Re-typing their words afterwards is the last straw, so
   * we hand them the text they already wrote.
   */
  if (done) {
    const shareText = comment.trim()
    return (
      <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && finish()}>
        <section className="portal-dialog rating-dialog rating-thanks" role="dialog" aria-modal="true" aria-labelledby="rating-thanks-title">
          <button className="portal-dialog__close" onClick={finish} aria-label="Close"><X size={19} /></button>
          <span className="rating-dialog__icon rating-dialog__icon--done"><BadgeCheck size={29} /></span>
          <span className="portal-kicker">Thank you</span>
          <h2 id="rating-thanks-title">Your review is saved</h2>
          <p>
            {teacher?.fullName ? `${teacher.fullName.split(' ')[0]} will see this.` : 'Your teacher will see this.'}
            {' '}It only takes a moment to also share it publicly, which helps other families decide.
          </p>

          {shareText && (
            <div className="rating-thanks__copy">
              <span>Your words, ready to paste:</span>
              <blockquote>{shareText}</blockquote>
              <button
                type="button"
                className="portal-secondary-button"
                onClick={() => {
                  navigator.clipboard?.writeText(shareText).catch(() => {})
                }}
              >
                <Copy size={15} /> Copy my review
              </button>
            </div>
          )}

          <a
            className="portal-primary-button rating-thanks__share"
            href="https://www.trustpilot.com/evaluate/tutorpro.site"
            target="_blank"
            rel="noopener noreferrer"
          >
            Share on Trustpilot <ArrowRight size={16} />
          </a>
          <small className="rating-thanks__note">
            Trustpilot asks you to sign in with an email first — that is their rule, not ours, and it is
            how they keep reviews genuine. If you would rather not, that is completely fine: your review
            above is already saved.
          </small>
          <button type="button" className="portal-text-button" onClick={finish}>No thanks, I am done</button>
        </section>
      </div>
    )
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog rating-dialog" role="dialog" aria-modal="true" aria-labelledby="rating-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <span className="rating-dialog__icon"><Star size={29} fill="currentColor" /></span>
        <span className="portal-kicker">Class complete</span>
        <h2 id="rating-title">How was the lesson with {teacher?.fullName || 'your teacher'}?</h2>
        <p>Your rating helps families choose the right teacher and helps TutorPro Online English keep every class excellent.</p>
        {error && <div className="portal-error" role="alert">{error}</div>}
        <form onSubmit={submit}>
          <div className="rating-stars" role="group" aria-label="Lesson rating">{[1, 2, 3, 4, 5].map((score) => <button type="button" className={score <= rating ? 'active' : ''} onClick={() => setRating(score)} key={score} aria-label={`${score} star${score > 1 ? 's' : ''}`}><Star size={30} fill={score <= rating ? 'currentColor' : 'none'} /></button>)}</div>
          <label><span>Share a short comment <i>optional</i></span><textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What did your child enjoy or learn?" /></label>
          {/* Told BEFORE they write, not after. Publishing a real person's
              name is only fair if they knew at the moment they chose their
              words. Shown whatever the score, so it is never a nudge. */}
          <small className="rating-dialog__notice">
            If you rate four stars or more and leave a comment, your review may appear publicly on the
            TutorPro website, shown with your child's first name only. Ask us any time to remove it.
          </small>
          <button className="portal-primary-button" type="submit" disabled={!rating || saving}>{saving ? 'Sending your review…' : 'Submit class rating'} <ArrowRight size={16} /></button>
        </form>
      </section>
    </div>
  )
}

export function FeedbackDialog({ booking, teacherId, onClose, onSaved }) {
  const student = getAccountById(booking.studentId)
  const learner = student?.children?.find((item) => item.id === booking.learnerId) || student?.child
  const existing = booking.teacherFeedback || {}
  const RESOURCE_TYPE_OPTIONS = [
    { value: 'link', label: '🔗 Link', icon: '🔗' },
    { value: 'video', label: '🎬 Video', icon: '🎬' },
    { value: 'worksheet', label: '📝 Worksheet', icon: '📝' },
    { value: 'quiz', label: '❓ Quiz', icon: '❓' },
    { value: 'reading', label: '📖 Reading', icon: '📖' },
    { value: 'audio', label: '🎧 Audio', icon: '🎧' },
    { value: 'other', label: '📎 Other', icon: '📎' },
  ]
  const [form, setForm] = useState({
    summary: existing.summary || '',
    strength: existing.strength || '',
    nextStep: existing.nextStep || '',
    homework: existing.homework || '',
    practiceWords: Array.isArray(existing.practiceWords) ? existing.practiceWords : [],
    grammarFocus: Array.isArray(existing.grammarFocus) ? existing.grammarFocus : [],
    resourceLinks: Array.isArray(existing.resourceLinks) ? existing.resourceLinks : [],
    /* The assistant-card fields the owner asked for, modelled on the
       reference layout: who the lesson was for, how it went, and the two
       optional personalization notes. */
    studentName: existing.studentName || learner?.name || booking.learnerName || '',
    gender: existing.gender || '',
    proficiencyLevel: existing.proficiencyLevel || '',
    performanceRating: existing.performanceRating || '',
    lessonRedo: existing.lessonRedo || 'no',
    achievedCompetencies: existing.achievedCompetencies || '',
    failedCompetencies: existing.failedCompetencies || '',
    personalSuccess: existing.personalSuccess || '',
    personalImprovement: existing.personalImprovement || '',
  })
  const [wordDraft, setWordDraft] = useState('')
  const [resourceDraft, setResourceDraft] = useState({ title: '', url: '', resourceType: 'link' })
  const [error, setError] = useState('')

  /* Step 1 of the reference workflow: compose a copyable AI prompt from
     the entered fields, exactly as the Novakid assistant the owner showed
     us does. The generation count is this device's honest tally for this
     teacher, kept in the stats strip like the reference's "Your Total
     Generations" - never an invented number. */
  const [generatedPrompt, setGeneratedPrompt] = useState('')
  const [promptCopied, setPromptCopied] = useState(false)
  const [generationCount, setGenerationCount] = useState(() => {
    try { return Number(window.localStorage.getItem(`tutorpro_prompt_generations_${teacherId}`) || 0) || 0 } catch { return 0 }
  })

  /* The assistant card's header: who is writing, and how much they have
     written - the reference layout opens with exactly this strip. */
  const teacherAccount = getAccountById(teacherId)
  const teacherName = teacherAccount?.fullName || 'Teacher'
  const completedBookings = getBookings({ teacherId }).filter((item) => item.status === 'completed')
  const writtenCount = completedBookings.filter((item) => item.teacherFeedback?.summary?.trim()).length
  const clearForm = () => {
    setForm({
      summary: '', strength: '', nextStep: '', homework: '',
      practiceWords: [], grammarFocus: [], resourceLinks: [],
      studentName: learner?.name || booking.learnerName || '',
      gender: '', proficiencyLevel: '', performanceRating: '', lessonRedo: 'no',
      achievedCompetencies: '', failedCompetencies: '', personalSuccess: '', personalImprovement: '',
    })
    setWordDraft('')
    setError('')
    setGeneratedPrompt('')
    setPromptCopied(false)
  }

  const composeFeedbackPrompt = () => {
    const ratingLabel = PERFORMANCE_RATINGS.find((option) => option.value === form.performanceRating)?.label || ''
    return [
      'Write warm, specific post-lesson feedback for the parent of this student. Plain English, 120-180 words, no bullet lists.',
      '',
      `Student: ${form.studentName.trim()}${form.gender ? ` (${form.gender})` : ''}`,
      `Level of proficiency: ${form.proficiencyLevel || 'not set'}`,
      `Performance rating: ${form.performanceRating ? `${form.performanceRating}/5${ratingLabel ? ` (${ratingLabel})` : ''}` : 'not set'}`,
      `Lesson redo required: ${form.lessonRedo === 'yes' ? 'Yes - less than half of the lesson was completed' : 'No - at least half of the lesson was completed'}`,
      `Achieved competencies: ${form.achievedCompetencies.trim() || 'none listed'}`,
      `Failed competencies: ${form.failedCompetencies.trim() || 'none listed'}`,
      `Areas of success: ${form.strength.trim()}`,
      `Areas for improvement: ${form.nextStep.trim()}`,
      `Personalized success notes: ${form.personalSuccess.trim() || 'none'}`,
      `Personalized improvement notes: ${form.personalImprovement.trim() || 'none'}`,
      '',
      'Mention one concrete success and one concrete next step from the notes above. Keep the tone encouraging and honest, and address the parent directly.',
    ].join('\n')
  }

  const generatePrompt = () => {
    if (!form.studentName.trim()) { setError('Enter the student name before generating the prompt.'); return }
    if (!form.strength.trim() || !form.nextStep.trim()) { setError('Areas of Success and Areas for Improvement are required - the prompt is built from them.'); return }
    setError('')
    setPromptCopied(false)
    setGeneratedPrompt(composeFeedbackPrompt())
    setGenerationCount((count) => {
      const next = count + 1
      try { window.localStorage.setItem(`tutorpro_prompt_generations_${teacherId}`, String(next)) } catch { /* private browsing */ }
      return next
    })
  }

  const copyGeneratedPrompt = async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt)
      setPromptCopied(true)
    } catch {
      setError('Copy failed - select the prompt text and copy it manually.')
    }
  }

  const fillTemplate = (type) => {
    const studentName = learner?.name || 'the student'
    const templates = {
      speaking: {
        summary: `Today, ${studentName} did a fantastic job practicing active speaking and sentence structures! We covered the main topics, participated in high-energy vocabulary drills, and built full-sentence responses to several conversational questions. ${studentName} had an amazing attitude throughout the class!`,
        strength: `Confident, spontaneous spoken answers and high-energy vocabulary drills!`,
        nextStep: `Practice using complete sentences with richer adjectives instead of single-word answers.`,
        homework: `Practice speaking about your favorite hobbies in 3 complete sentences before our next lesson.`
      },
      phonics: {
        summary: `Excellent phonics and reading session with ${studentName}! We focused closely on target sound blend pronunciations, spelling targets, and reading comprehension. ${studentName} successfully identified several key vowel sound blends and applied them to full-sentence readings!`,
        strength: `Excellent phonics decoding and accurate pronunciation of blend sounds.`,
        nextStep: `Build fluency by reading longer paragraphs smoothly without stopping at individual words.`,
        homework: `Read slide 5 out loud three times to practice reading flow and pronunciation.`
      },
      grammar: {
        summary: `A highly focused session on grammar and writing with ${studentName}! We practiced standard auxiliary verb agreements, past-tense verb conjugations, and structured sentence builders. ${studentName} successfully constructed several grammatically perfect sentences!`,
        strength: `Quick understanding of verb agreement rules and excellent spelling.`,
        nextStep: `Practice identifying irregular past-tense verbs and constructing complex compound sentences.`,
        homework: `Write 3 short sentences about what you did yesterday using correct past-tense verbs.`
      },
      effort: {
        summary: `Outstanding effort and motivation shown by ${studentName} in today's lesson! We explored interactive courseware, vocabulary cards, and reading materials. ${studentName} showed unbreakable focus, asked brilliant questions, and completed every task with a huge smile!`,
        strength: `Exceptional listening skills, high motivation, and positive participation!`,
        nextStep: `Continue building vocabulary width by introducing 3 new adjectives every day.`,
        homework: `Review our new adjectives and use them in daily conversations with your family!`
      }
    }
    const selected = templates[type]
    if (selected) {
      setForm((current) => ({
        ...current,
        summary: selected.summary,
        strength: selected.strength,
        nextStep: selected.nextStep,
        homework: selected.homework
      }))
    }
  }


  const addPracticeWord = () => {
    const word = wordDraft.trim().replace(/^,+|,+$/g, '')
    if (!word) return
    if (word.length > 40) {
      setError('Keep each practice word or phrase under 40 characters.')
      return
    }
    setForm((current) => current.practiceWords.some((item) => item.toLowerCase() === word.toLowerCase()) || current.practiceWords.length >= 12
      ? current
      : { ...current, practiceWords: [...current.practiceWords, word] })
    setWordDraft('')
    setError('')
  }

  const toggleGrammarFocus = (focus) => {
    setForm((current) => ({
      ...current,
      grammarFocus: current.grammarFocus.includes(focus)
        ? current.grammarFocus.filter((item) => item !== focus)
        : [...current.grammarFocus, focus],
    }))
  }

  const addResourceLink = () => {
    const title = resourceDraft.title.trim()
    const url = resourceDraft.url.trim()
    if (!title) { setError('Add a title for the resource link.') ; return }
    if (!url || !/^https?:\/\//i.test(url)) { setError('Resource links must start with http:// or https://') ; return }
    if (title.length > 120) { setError('Keep the resource title under 120 characters.') ; return }
    if (form.resourceLinks.length >= 10) { setError('You can add up to 10 resource links per feedback.') ; return }
    setForm((current) => ({
      ...current,
      resourceLinks: [...current.resourceLinks, { title, url, resourceType: resourceDraft.resourceType }],
    }))
    setResourceDraft({ title: '', url: '', resourceType: 'link' })
    setError('')
  }

  const removeResourceLink = (index) => {
    setForm((current) => ({
      ...current,
      resourceLinks: current.resourceLinks.filter((_, i) => i !== index),
    }))
  }

  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (!form.studentName.trim()) { setError('Enter the student name before saving feedback.'); return }
    if (!form.strength.trim() || !form.nextStep.trim()) { setError('Areas of Success and Areas for Improvement are required - parents see exactly these two.'); return }
    setSaving(true)
    setError('')
    try {
      const pendingWord = wordDraft.trim()
      const withWord = pendingWord && !form.practiceWords.some((item) => item.toLowerCase() === pendingWord.toLowerCase())
        ? { ...form, practiceWords: [...form.practiceWords, pendingWord].slice(0, 12) }
        : form
      /* The reference card has no summary box, but parents read the summary
         first - so when the teacher leaves it empty it is composed from the
         required fields instead of arriving blank. */
      const ratingLabel = PERFORMANCE_RATINGS.find((option) => option.value === withWord.performanceRating)?.label || ''
      const feedback = {
        ...withWord,
        summary: withWord.summary.trim()
          || [`${withWord.studentName.trim()}${ratingLabel ? ` (${ratingLabel})` : ''}:`, withWord.strength.trim(), withWord.nextStep.trim()].filter(Boolean).join(' '),
      }
      const saved = saveTeacherFeedback(booking.id, teacherId, feedback)

      // The cloud write used to be fire-and-forget: the dialog closed and the
      // teacher believed the feedback was shared, but if the upload failed the
      // error only fired an event that nothing listened to. The feedback then
      // existed on one laptop and nowhere else, which is exactly the reported
      // symptom. Wait for the upload and report the truth.
      if (cloudSyncEnabled()) {
        try {
          await withTimeout(syncBookingNow(saved), 12000, 'The shared database did not confirm the feedback in time.')
        } catch (syncError) {
          setError(`${syncError.message} It is saved on this device, but other devices will not see it until this succeeds. Check your connection and press Save again.`)
          setSaving(false)
          return
        }
      }
      onSaved(booking.status !== 'completed')
    } catch (feedbackError) {
      setError(feedbackError.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog feedback-dialog feedback-assistant-dialog" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <div className="feedback-assistant-heading">
          <h2 id="feedback-title">⭐ Lesson Feedback Assistant ⭐</h2>
          <p>By: {teacherName}</p>
        </div>
        <div className="feedback-assistant-stats" aria-label="Feedback statistics">
          <span>👥 Completed classes: <b>{completedBookings.length}</b></span>
          <span>🌐 Feedback written: <b>{writtenCount}</b></span>
          <span>⏳ Awaiting feedback: <b>{completedBookings.length - writtenCount}</b></span>
          <span>✨ Your generations: <b>{generationCount}</b></span>
        </div>
        <div className="feedback-selected-student-card">
          <span><UserRound size={18} /></span>
          <div><small>Selected student</small><strong>{learner?.name || booking.learnerName || 'Student'}</strong><em>{formatLessonDate(booking.date, booking.time, true)} at {formatTime(booking.time, booking.date)} · {booking.focus}</em></div>
        </div>
        {error && <div className="portal-error" role="alert">{error}</div>}


        {/* ✨ FAST FEEDBACK TEMPLATE RECOMMENDATIONS */}
        <div className="feedback-recommendations" style={{ margin: '15px 0', padding: '12px', background: 'rgba(120, 80, 201, 0.08)', border: '1px solid rgba(120, 80, 201, 0.2)', borderRadius: '10px' }}>
          <span style={{ display: 'block', fontSize: '0.956rem', fontWeight: 'bold', color: '#bce94e', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            ✨ Fast Feedback Recommendations (Click to Pre-fill)
          </span>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button 
              type="button" 
              onClick={() => fillTemplate('speaking')}
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.956rem', padding: '6px 12px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              🗣️ Speaking Confidence
            </button>
            <button 
              type="button" 
              onClick={() => fillTemplate('phonics')}
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.956rem', padding: '6px 12px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              📖 Phonics & Reading
            </button>
            <button 
              type="button" 
              onClick={() => fillTemplate('grammar')}
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.956rem', padding: '6px 12px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              ✍️ Grammar & Builder
            </button>
            <button 
              type="button" 
              onClick={() => fillTemplate('effort')}
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: '#fff', fontSize: '0.956rem', padding: '6px 12px', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold' }}
            >
              🚀 Exceptional Effort
            </button>
          </div>
        </div>

        <form className="feedback-form feedback-assistant-form" onSubmit={submit}>
          <div className="feedback-assistant-grid">
            <label><span>Student Name:</span><input value={form.studentName} onChange={(event) => setForm((current) => ({ ...current, studentName: event.target.value }))} placeholder="e.g. Luna" maxLength={60} /></label>
            <div className="feedback-assistant-field"><span>Gender:</span><div className="feedback-gender-toggle" role="group" aria-label="Student gender"><button type="button" className={form.gender === 'male' ? 'active' : ''} onClick={() => setForm((current) => ({ ...current, gender: current.gender === 'male' ? '' : 'male' }))}>👦 Male</button><button type="button" className={form.gender === 'female' ? 'active' : ''} onClick={() => setForm((current) => ({ ...current, gender: current.gender === 'female' ? '' : 'female' }))}>👧 Female</button></div></div>
            <label><span>Level of Proficiency:</span><select value={form.proficiencyLevel} onChange={(event) => setForm((current) => ({ ...current, proficiencyLevel: event.target.value }))}><option value="">-Select Level-</option>{PROFICIENCY_LEVELS.map((level) => <option key={level} value={level}>{level}</option>)}</select></label>
            <label><span>Performance Rating:</span><select value={form.performanceRating} onChange={(event) => setForm((current) => ({ ...current, performanceRating: event.target.value }))}><option value="">-Select Rating-</option>{PERFORMANCE_RATINGS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
            <label className="feedback-assistant-full"><span>Is Lesson Redo Required?</span><select value={form.lessonRedo} onChange={(event) => setForm((current) => ({ ...current, lessonRedo: event.target.value }))}><option value="no">No (Finished at least half)</option><option value="yes">Yes (Less than half completed)</option></select></label>
            <label><span>Achieved Competencies (If Applicable and Provided):</span><textarea value={form.achievedCompetencies} onChange={(event) => setForm((current) => ({ ...current, achievedCompetencies: event.target.value }))} placeholder="Paste competencies here..." maxLength={2000} /></label>
            <label><span>Failed Competencies (If Applicable and Provided):</span><textarea value={form.failedCompetencies} onChange={(event) => setForm((current) => ({ ...current, failedCompetencies: event.target.value }))} placeholder="Paste competencies here..." maxLength={2000} /></label>
            <label><span>Areas of Success (From Form): *</span><textarea value={form.strength} onChange={(event) => setForm((current) => ({ ...current, strength: event.target.value }))} placeholder="Required..." maxLength={1000} /></label>
            <label><span>Areas for Improvement (From Form): *</span><textarea value={form.nextStep} onChange={(event) => setForm((current) => ({ ...current, nextStep: event.target.value }))} placeholder="Required..." maxLength={1000} /></label>
            <label><span>✨ Personalized Success (Optional):</span><small className="feedback-assistant-hint">To guarantee a perfect 5/5 score in personalization, please include specific details here!</small><textarea value={form.personalSuccess} onChange={(event) => setForm((current) => ({ ...current, personalSuccess: event.target.value }))} placeholder="Funny moments, specific extra words they learned well..." maxLength={1000} /></label>
            <label><span>🎯 Personalized Improvement (Optional):</span><small className="feedback-assistant-hint">To guarantee a perfect 5/5 score in personalization, please include specific details here!</small><textarea value={form.personalImprovement} onChange={(event) => setForm((current) => ({ ...current, personalImprovement: event.target.value }))} placeholder="Custom behavioral notes, specific mispronounced words..." maxLength={1000} /></label>
          </div>
          <details className="feedback-more-details">
            <summary>More lesson details — summary, homework, practice words, grammar, resources</summary>
          <label><span>Class summary <em>{form.summary.length}/5000</em></span><textarea value={form.summary} onChange={(event) => setForm((current) => ({ ...current, summary: event.target.value }))} placeholder="Optional - left empty, the summary is composed from the required areas above." maxLength={5000} /></label>
          <div className="feedback-practice-grid">
            <fieldset className="feedback-word-practice"><legend>Words or phrases to practise</legend><p>Add up to 12 vocabulary or pronunciation targets. Tap any added word to hear how the student will hear it.</p><div className="feedback-word-entry"><input value={wordDraft} onChange={(event) => setWordDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); addPracticeWord() } }} placeholder="Type a word, then press Enter" maxLength="40" /><button type="button" onClick={addPracticeWord} disabled={!wordDraft.trim() || form.practiceWords.length >= 12}><Plus size={15} /> Add</button></div><div className="feedback-chip-list feedback-chip-list--speak">{form.practiceWords.length ? form.practiceWords.map((word) => <span key={word}><button type="button" className="feedback-chip-speak" onClick={() => speakPracticeWord(word)} aria-label={`Hear ${word}`} title={`Hear "${word}" pronounced`}><Volume2 size={12} /></button>{word}<button type="button" onClick={() => setForm((current) => ({ ...current, practiceWords: current.practiceWords.filter((item) => item !== word) }))} aria-label={`Remove ${word}`}><X size={12} /></button></span>) : <small>No practice words selected yet.</small>}</div></fieldset>
            <fieldset className="feedback-grammar-focus"><legend>Grammar to practise</legend><p>Select every grammar area that needs more practice.</p><div>{GRAMMAR_FOCUS_OPTIONS.map((focus) => <label className={form.grammarFocus.includes(focus) ? 'selected' : ''} key={focus}><input type="checkbox" checked={form.grammarFocus.includes(focus)} onChange={() => toggleGrammarFocus(focus)} /><span>{focus}</span></label>)}</div></fieldset>
          </div>
          <label><span>Optional homework</span><input value={form.homework} onChange={(event) => setForm((current) => ({ ...current, homework: event.target.value }))} placeholder="A short practice task for next class" /></label>

          <fieldset className="feedback-resource-links">
            <legend>Resource links for the student</legend>
            <p>Attach worksheets, videos, quizzes or other practice materials the student can access after class.</p>
            <div className="feedback-resource-entry">
              <select value={resourceDraft.resourceType} onChange={(event) => setResourceDraft((current) => ({ ...current, resourceType: event.target.value }))} aria-label="Resource type" style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '8px 10px', color: '#fff', fontSize: '0.989rem', outline: 'none', minWidth: '110px' }}>
                {RESOURCE_TYPE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <input value={resourceDraft.title} onChange={(event) => setResourceDraft((current) => ({ ...current, title: event.target.value }))} placeholder="Resource title (e.g. Phonics worksheet)" maxLength="120" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addResourceLink() } }} style={{ flex: '1 1 140px', minWidth: '0' }} />
              <input value={resourceDraft.url} onChange={(event) => setResourceDraft((current) => ({ ...current, url: event.target.value }))} placeholder="https://…" onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addResourceLink() } }} style={{ flex: '1 1 180px', minWidth: '0' }} />
              <button type="button" onClick={addResourceLink} disabled={form.resourceLinks.length >= 10} style={{ whiteSpace: 'nowrap' }}><Plus size={15} /> Add</button>
            </div>
            {form.resourceLinks.length > 0 && (
              <div className="feedback-resource-list">
                {form.resourceLinks.map((link, index) => {
                  const typeOption = RESOURCE_TYPE_OPTIONS.find((option) => option.value === link.resourceType) || RESOURCE_TYPE_OPTIONS[0]
                  return (
                    <div className="feedback-resource-item" key={`${link.url}-${index}`}>
                      <span className="feedback-resource-type">{typeOption.icon}</span>
                      <a className="feedback-resource-detail" href={link.url} target="_blank" rel="noopener noreferrer" title={`Open ${link.title} in a new tab`}>
                        <strong>{link.title}</strong>
                        <small>{link.url}</small>
                        <em>Open link in new tab ↗</em>
                      </a>
                      <button type="button" onClick={() => removeResourceLink(index)} aria-label={`Remove ${link.title}`}><X size={13} /></button>
                    </div>
                  )
                })}
              </div>
            )}
            {form.resourceLinks.length === 0 && <small style={{ color: '#b9adc7' }}>No resource links added yet.</small>}
          </fieldset>
          </details>
          {generatedPrompt && (
            <div className="feedback-prompt-output">
              <div className="feedback-prompt-output__head"><span>✨ Generated feedback prompt</span><small>Step 1 complete - copy this into your AI assistant, or keep it with your notes.</small></div>
              <textarea readOnly value={generatedPrompt} onFocus={(event) => event.target.select()} aria-label="Generated feedback prompt" />
              <div className="feedback-prompt-output__actions">
                <button type="button" onClick={copyGeneratedPrompt}>{promptCopied ? '✅ Copied' : '📋 Copy prompt'}</button>
                <button type="button" onClick={generatePrompt}>🔁 Regenerate</button>
              </div>
            </div>
          )}
          <div className="portal-dialog__actions feedback-assistant-actions">
            <button type="button" className="feedback-assistant-primary" onClick={generatePrompt} disabled={saving}>✨ Step 1: Generate prompt</button>
            <button type="submit" className="feedback-assistant-save" disabled={saving}>{saving ? 'Saving and sharing…' : '💾 Step 2: Save feedback & complete class'} {saving ? <CloudUpload size={16} /> : <Check size={16} />}</button>
            <button type="button" className="feedback-assistant-clear" onClick={clearForm} disabled={saving}>🗑️ Clear</button>
            <button type="button" className="portal-secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
          </div>
        </form>
      </section>
    </div>
  )
}

function AddStudentDialog({ account, onClose, onAdded }) {
  const [form, setForm] = useState({ name: '', year: '', curriculum: 'Cambridge', goal: 'Speaking with confidence', frequency: '1–2 weekly' })
  const [error, setError] = useState('')
  const [pendingAccount, setPendingAccount] = useState(null)
  const [syncing, setSyncing] = useState(false)

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!pendingAccount && (form.name.trim().length < 2 || !form.year)) {
      setError('Add the student name and school year.')
      return
    }
    setSyncing(true)
    setError('')
    let profileToSync = pendingAccount
    try {
      profileToSync = profileToSync || addStudentLearner(account.id, form)
      const learnerId = profileToSync.children[profileToSync.children.length - 1].id
      setPendingAccount(profileToSync)
      const synchronized = await withTimeout(syncPendingCloudProfile(profileToSync.id), 10000, 'The shared student database did not respond in time.')
      setPendingAccount(null)
      onAdded(synchronized || profileToSync, learnerId)
    } catch (addError) {
      setError(profileToSync
        ? `${addError.message} The additional student is saved on this device and TutorPro Online English will keep retrying cloud synchronization. Confirm the parent email, then select “Retry shared sync”—do not add the student again.`
        : addError.message)
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog add-student-dialog" role="dialog" aria-modal="true" aria-labelledby="add-student-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <div className="portal-dialog__heading"><span><GraduationCap size={23} /></span><div><small>Family learning profile</small><h2 id="add-student-title">Add another student</h2><p>One parent account can manage up to three individual learners, schedules and progress profiles.</p></div></div>
        {error && <div className="portal-error" role="alert">{error}</div>}
        <form className="admin-teacher-form" onSubmit={submit}>
          <div className="admin-teacher-form__row"><label><span>Student name</span><input autoFocus name="name" value={form.name} onChange={update} placeholder="First name" /></label><label><span>School year</span><select name="year" value={form.year} onChange={update}><option value="">Choose year</option>{Array.from({ length: 11 }, (_, index) => <option key={index}>Year {index + 1}</option>)}</select></label></div>
          <div className="admin-teacher-form__row"><label><span>Curriculum</span><select name="curriculum" value={form.curriculum} onChange={update}><option>Cambridge</option><option>Oxford</option><option>Not sure yet</option></select></label><label><span>Lesson rhythm</span><select name="frequency" value={form.frequency} onChange={update}><option>1–2 weekly</option><option>4–5 weekly</option><option>Not sure</option></select></label></div>
          <label><span>Main learning goal</span><select name="goal" value={form.goal} onChange={update}>{LEARNING_GOALS.map((goal) => <option key={goal}>{goal}</option>)}</select></label>
          <div className="portal-dialog__actions"><button type="button" className="portal-secondary-button" onClick={onClose} disabled={syncing}>Cancel</button><button type="submit" className="portal-primary-button" disabled={syncing}>{pendingAccount ? <CloudUpload size={16} /> : <Plus size={16} />} {syncing ? 'Synchronizing…' : pendingAccount ? 'Retry shared sync' : 'Add & synchronize student'}</button></div>
        </form>
      </section>
    </div>
  )
}



function StudentAiReportPanel({ account, learner, onOpenLibrary }) {
  const bookings = getBookings({ studentId: account.id }).filter((booking) => booking.learnerId ? booking.learnerId === learner.id : true)
  const homework = getHomework({ studentId: account.id, learnerId: learner.id })
  const report = buildLearningReport({ learner, bookings, homework })
  const suggestedResources = getRecommendedLibraryResources({ learner, homework, feedback: bookings }).slice(0, 4)
  const scoreEntries = Object.entries(report.scores)

  return (
    <div className="portal-view ai-report-view">
      <section className="ai-report-hero">
        <div>
          <span className="portal-kicker">AI learning report</span>
          <h1>{learner.name}'s progress snapshot</h1>
          <p>{report.summary} This report uses class history, teacher feedback, homework status and learning goals to recommend the next best practice steps.</p>
          <div className="ai-report-hero__stats"><span><strong>{report.completedLessons}</strong> completed lessons</span><span><strong>{report.attendanceRate}%</strong> attendance</span><span><strong>{report.homeworkRate}%</strong> homework</span></div>
        </div>
        <div className="ai-report-score-card"><small>Overall momentum</small><strong>{Math.round((report.scores.speaking + report.scores.reading + report.scores.grammar + report.scores.vocabulary) / 4)}%</strong><span>Updated {new Date(report.generatedAt).toLocaleDateString('en')}</span></div>
      </section>

      <section className="portal-card ai-report-scores-card">
        <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Skill map</span><h2>Learning scores</h2></div></div>
        <div className="ai-skill-grid">{scoreEntries.map(([key, value]) => <div key={key}><span>{skillLabel(key)}</span><i><b style={{ width: `${value}%` }} /></i><strong>{value}%</strong></div>)}</div>
      </section>

      <div className="ai-report-grid">
        <section className="portal-card ai-recommendations-card"><span className="portal-kicker">Next best actions</span><h2>AI recommendations</h2>{report.recommendations.map((item) => <article key={item.title}><span>{item.type}</span><div><strong>{item.title}</strong><p>{item.action}</p></div></article>)}</section>
        <section className="portal-card ai-practice-card"><span className="portal-kicker">Practice focus</span><h2>Words & grammar</h2>{report.practiceWords.length ? <div className="ai-chip-row ai-chip-row--speak"><b>Words</b>{report.practiceWords.map((word) => <PracticeWordChip key={word} word={word} />)}</div> : <p>No practice words yet. They will appear after teacher feedback.</p>}{report.grammarFocus.length ? <div className="ai-chip-row ai-chip-row--grammar"><b>Grammar</b>{report.grammarFocus.map((focus) => <i key={focus}>{focus}</i>)}</div> : <p>Grammar focus will appear after class feedback.</p>}</section>
      </div>

      <section className="portal-card ai-resource-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Recommended library</span><h2>Suggested practice resources</h2></div><button className="portal-text-button" onClick={onOpenLibrary}>Open Library <ChevronRight size={15} /></button></div><div className="ai-resource-list">{suggestedResources.map((resource) => <a key={resource.id} href={resource.url} target="_blank" rel="noreferrer"><strong>{resource.title}</strong><span>{resource.category} · {resource.level}</span></a>)}</div></section>

      <section className="portal-card ai-feedback-timeline"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Recent feedback</span><h2>Teacher notes used in this report</h2></div></div>{report.recentFeedback.length ? report.recentFeedback.map((booking) => <article key={booking.id}><strong>{formatLessonDate(booking.date, booking.time)}</strong><p>{booking.teacherFeedback.summary}</p>{booking.teacherFeedback.nextStep && <small>Next: {booking.teacherFeedback.nextStep}</small>}</article>) : <EmptyState icon={MessageSquareText} title="No teacher feedback yet" text="AI insights become richer after completed lessons with feedback." />}</section>
    </div>
  )
}

function StudentRewardsPanel({ account, learner, onAccountChange }) {
  const [version, setVersion] = useState(0)
  const syncedProfile = deriveAutomaticBadges(learner)
  const profile = syncedProfile
  const progress = rewardProgress(profile.xp)
  const saveRewardProfile = (nextProfile) => {
    const updated = updateStudentProfile(account.id, {
      rewardProfile: nextProfile,
      gameStars: nextProfile.stars,
      achievements: [...new Set([...(learner.achievements || []), ...BADGE_CATALOG.filter((badge) => nextProfile.badges.includes(badge.id)).map((badge) => badge.title)])],
    }, learner.id)
    onAccountChange?.(updated)
    setVersion((value) => value + 1)
  }
  useEffect(() => {
    if (JSON.stringify(learner.rewardProfile || {}) !== JSON.stringify(syncedProfile)) saveRewardProfile(syncedProfile)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  void version
  const claim = (mission) => {
    if (!canClaimMission(profile, mission.id)) return
    saveRewardProfile(claimMission(profile, mission))
  }
  return (
    <div className="portal-view rewards-view"><section className="rewards-hero-card"><div><span className="portal-kicker">Reward system</span><h1>{progress.current.emoji} {progress.current.title}</h1><p>Earn XP, coins, stars and badges by completing homework, lessons, games and daily missions.</p><div className="rewards-hero-stats"><span><strong>{profile.xp}</strong> XP</span><span><strong>{profile.coins}</strong> coins</span><span><strong>{profile.stars}</strong> stars</span><span><strong>{profile.badges.length}</strong> badges</span></div></div><div className="rewards-level-card"><small>Next level</small><strong>{progress.next ? progress.next.title : 'Top level reached'}</strong><i><b style={{ width: `${progress.percent}%` }} /></i><span>{progress.next ? `${progress.remaining} XP to go` : 'You unlocked every level!'}</span></div></section><section className="rewards-grid"><article className="portal-card rewards-missions-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Daily missions</span><h2>Claim today’s rewards</h2></div></div>{DAILY_MISSIONS.map((mission) => { const available = canClaimMission(profile, mission.id); return <button key={mission.id} className={available ? '' : 'claimed'} onClick={() => claim(mission)} disabled={!available}><span>{available ? '✨' : '✅'}</span><div><strong>{mission.title}</strong><small>+{mission.reward.xp} XP · +{mission.reward.coins} coins · +{mission.reward.stars} star</small></div></button> })}</article><article className="portal-card rewards-wallet-card"><span className="portal-kicker">Reward wallet</span><h2>Student balance</h2><dl><div><dt>XP</dt><dd>{profile.xp}</dd></div><div><dt>Coins</dt><dd>{profile.coins}</dd></div><div><dt>Stars</dt><dd>{profile.stars}</dd></div><div><dt>Level</dt><dd>{progress.current.level}</dd></div></dl></article></section><section className="portal-card rewards-badge-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Achievements</span><h2>Badges and certificates</h2></div></div><div className="rewards-badge-grid">{BADGE_CATALOG.map((badge) => <article key={badge.id} className={profile.badges.includes(badge.id) ? 'earned' : 'locked'}><span>{badge.emoji}</span><strong>{badge.title}</strong><small>{badge.description}</small></article>)}</div></section><section className="portal-card rewards-history-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Reward history</span><h2>Recent earnings</h2></div></div>{profile.transactions.length ? <div className="rewards-history-list">{profile.transactions.slice(0, 12).map((item) => <article key={item.id}><span>🎁</span><div><strong>{item.reason}</strong><small>+{item.xp} XP · +{item.coins} coins · +{item.stars} stars</small></div><time>{new Date(item.createdAt).toLocaleDateString('en')}</time></article>)}</div> : <EmptyState icon={Award} title="No rewards yet" text="Complete a mission or homework to earn your first reward." />}</section></div>
  )
}

function AdminRewardsPanel() {
  const students = getAccounts('student')
  const learners = students.flatMap((student) => (student.children?.length ? student.children : student.child ? [student.child] : []).map((learner) => ({ student, learner, profile: getRewardProfile(learner) })))
  const totalXp = learners.reduce((sum, item) => sum + item.profile.xp, 0)
  const totalCoins = learners.reduce((sum, item) => sum + item.profile.coins, 0)
  const totalBadges = learners.reduce((sum, item) => sum + item.profile.badges.length, 0)
  const topLearners = [...learners].sort((a, b) => b.profile.xp - a.profile.xp).slice(0, 20)
  return <div className="portal-view rewards-view"><div className="portal-page-heading"><div><span className="portal-kicker">Student rewards</span><h1>Rewards, XP and badges</h1><p>Monitor student engagement across homework, games, lessons and missions.</p></div></div><div className="portal-stat-grid"><article><span className="stat-icon stat-icon--blue"><Award size={21} /></span><div><small>Total XP</small><strong>{totalXp}</strong><em>All learners</em></div></article><article><span className="stat-icon stat-icon--gold"><Coins size={21} /></span><div><small>Coins issued</small><strong>{totalCoins}</strong><em>Student wallet</em></div></article><article><span className="stat-icon stat-icon--green"><CheckCircle2 size={21} /></span><div><small>Badges earned</small><strong>{totalBadges}</strong><em>Achievements</em></div></article></div><section className="portal-card rewards-admin-table"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Leaderboard</span><h2>Top students by XP</h2></div></div><div className="admin-table"><div className="admin-table__head"><span>Student</span><span>Family</span><span>Level</span><span>XP</span><span>Badges</span></div>{topLearners.map(({ student, learner, profile }) => { const progress = rewardProgress(profile.xp); return <div className="admin-table__row" key={`${student.id}-${learner.id}`}><div><strong>{learner.name}</strong><small>{learner.curriculum} · {learner.year}</small></div><div><strong>{displayName(student)}</strong><small>{student.loginId || student.email}</small></div><div><strong>{progress.current.emoji} {progress.current.title}</strong><small>Level {progress.current.level}</small></div><div><strong>{profile.xp}</strong></div><div><strong>{profile.badges.length}</strong></div></div> })}</div></section></div>
}

function HomeworkStatusBadge({ status }) {
  return <span className={`homework-status homework-status--${status || 'assigned'}`}>{status || 'assigned'}</span>
}

function StudentHomeworkPanel({ account, learner, onAccountChange }) {
  const [version, setVersion] = useState(0)
  const [note, setNote] = useState({})
  const homework = getHomework({ studentId: account.id, learnerId: learner.id })
  const stats = homeworkStats(homework)

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1)
    window.addEventListener('tutorpro:homework-change', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('tutorpro:homework-change', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  void version

  const markComplete = (item) => {
    updateHomework(item.id, { status: 'completed', studentNote: note[item.id] || '', completedAt: new Date().toISOString() })
    const latest = getAccountById(account.id)
    const currentLearner = latest?.children?.find((entry) => entry.id === learner.id) || learner
    const updated = updateStudentProfile(account.id, {
      gameStars: (currentLearner.gameStars || 0) + 1,
      achievements: [...new Set([...(currentLearner.achievements || []), 'Homework hero'])],
    }, learner.id)
    onAccountChange?.(updated)
    setVersion((value) => value + 1)
  }

  return (
    <div className="portal-view homework-view">
      <div className="portal-page-heading"><div><span className="portal-kicker">Homework center</span><h1>{learner.name}'s homework</h1><p>Complete teacher assignments, open resources, and earn stars for submitted practice.</p></div><span className="support-inbox-live"><i /> {stats.completed}/{stats.total} completed</span></div>
      <div className="portal-stat-grid"><article><span className="stat-icon stat-icon--blue"><BookOpen size={21} /></span><div><small>Assigned</small><strong>{stats.assigned}</strong><em>Open tasks</em></div></article><article><span className="stat-icon stat-icon--green"><CheckCircle2 size={21} /></span><div><small>Completed</small><strong>{stats.completed}</strong><em>Great work</em></div></article><article><span className="stat-icon stat-icon--orange"><Clock3 size={21} /></span><div><small>Overdue</small><strong>{stats.overdue}</strong><em>Needs attention</em></div></article></div>
      <section className="homework-list">
        {homework.length ? homework.map((item) => <article className="portal-card homework-card" key={item.id}><div className="homework-card__head"><div><span className="portal-kicker">{item.type}</span><h2>{item.title}</h2><p>{item.teacherName} · {item.dueDate ? `Due ${new Date(`${item.dueDate}T00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}` : 'No due date'}</p></div><HomeworkStatusBadge status={item.status} /></div><p className="homework-card__instructions">{item.instructions}</p>{item.resourceUrl && <a className="homework-resource-link" href={item.resourceUrl} target="_blank" rel="noreferrer">Open practice resource <ExternalLink size={14} /></a>}{['assigned'].includes(item.status) ? <div className="homework-submit-box"><textarea value={note[item.id] || ''} onChange={(event) => setNote((current) => ({ ...current, [item.id]: event.target.value }))} placeholder="Optional note for your teacher…" maxLength="600" /><button className="portal-primary-button" onClick={() => markComplete(item)}>Mark complete <Check size={16} /></button></div> : <div className="homework-complete-note"><CheckCircle2 size={16} /> Submitted {item.completedAt ? new Date(item.completedAt).toLocaleDateString('en') : 'recently'}{item.teacherReview && <span> · Teacher: {item.teacherReview}</span>}</div>}</article>) : <EmptyState icon={BookOpen} title="No homework yet" text="Your teacher assignments will appear here after class." />}
      </section>
    </div>
  )
}

function TeacherHomeworkPanel({ account }) {
  const [version, setVersion] = useState(0)
  const bookings = getBookings({ teacherId: account.id })
  const studentOptions = [...new Map(bookings.map((booking) => [`${booking.studentId}-${booking.learnerId}`, booking])).values()]
  const teacherHomework = getHomework({ teacherId: account.id })
  const stats = homeworkStats(teacherHomework)
  const [form, setForm] = useState(() => ({
    studentKey: studentOptions[0] ? `${studentOptions[0].studentId}-${studentOptions[0].learnerId}` : '',
    type: 'Reading',
    title: '',
    instructions: '',
    resourceUrl: '',
    dueDate: '',
  }))
  const selectedBooking = studentOptions.find((booking) => `${booking.studentId}-${booking.learnerId}` === form.studentKey)

  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1)
    window.addEventListener('tutorpro:homework-change', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('tutorpro:homework-change', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  void version

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const assign = (event) => {
    event.preventDefault()
    try {
      if (!selectedBooking) throw new Error('Choose a student from your bookings first.')
      createHomework({
        teacherId: account.id,
        teacherName: account.fullName,
        studentId: selectedBooking.studentId,
        learnerId: selectedBooking.learnerId,
        learnerName: selectedBooking.learnerName,
        type: form.type,
        title: form.title,
        instructions: form.instructions,
        resourceUrl: form.resourceUrl,
        dueDate: form.dueDate,
      })
      setForm((current) => ({ ...current, title: '', instructions: '', resourceUrl: '' }))
      setVersion((value) => value + 1)
    } catch (error) {
      alert(error.message)
    }
  }

  const review = (item, text = 'Reviewed by teacher') => {
    updateHomework(item.id, { status: 'reviewed', teacherReview: text, reviewedAt: new Date().toISOString() })
    setVersion((value) => value + 1)
  }

  return (
    <div className="portal-view homework-view">
      <div className="portal-page-heading"><div><span className="portal-kicker">Homework center</span><h1>Assign student practice</h1><p>Create homework from your booked learners and review completed submissions.</p></div></div>
      <div className="portal-stat-grid"><article><span className="stat-icon stat-icon--blue"><BookOpen size={21} /></span><div><small>Total</small><strong>{stats.total}</strong><em>Assigned tasks</em></div></article><article><span className="stat-icon stat-icon--green"><CheckCircle2 size={21} /></span><div><small>Completed</small><strong>{stats.completed}</strong><em>Submitted/reviewed</em></div></article><article><span className="stat-icon stat-icon--orange"><Clock3 size={21} /></span><div><small>Overdue</small><strong>{stats.overdue}</strong><em>Open tasks</em></div></article></div>
      <section className="portal-card homework-assignment-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">New homework</span><h2>Create assignment</h2></div></div><form className="homework-assignment-form" onSubmit={assign}><label><span>Student</span><select name="studentKey" value={form.studentKey} onChange={update}>{studentOptions.map((booking) => <option value={`${booking.studentId}-${booking.learnerId}`} key={`${booking.studentId}-${booking.learnerId}`}>{booking.learnerName}</option>)}</select></label><label><span>Type</span><select name="type" value={form.type} onChange={update}>{HOMEWORK_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label><label><span>Due date</span><input type="date" name="dueDate" value={form.dueDate} onChange={update} /></label><label><span>Title</span><input name="title" value={form.title} onChange={update} placeholder="e.g. Past tense speaking practice" /></label><label className="homework-assignment-form__wide"><span>Instructions</span><textarea name="instructions" value={form.instructions} onChange={update} placeholder="Tell the student exactly what to practise…" maxLength="4000" /></label><label className="homework-assignment-form__wide"><span>Resource link</span><input name="resourceUrl" value={form.resourceUrl} onChange={update} placeholder="https://… optional" /></label><button className="portal-primary-button" type="submit">Assign homework <Send size={16} /></button></form></section>
      <section className="homework-list">{teacherHomework.length ? teacherHomework.map((item) => <article className="portal-card homework-card" key={item.id}><div className="homework-card__head"><div><span className="portal-kicker">{item.type}</span><h2>{item.title}</h2><p>{item.learnerName} · {item.dueDate || 'No due date'}</p></div><HomeworkStatusBadge status={item.status} /></div><p className="homework-card__instructions">{item.instructions}</p>{item.resourceUrl && <a className="homework-resource-link" href={item.resourceUrl} target="_blank" rel="noreferrer">Open resource <ExternalLink size={14} /></a>}{item.studentNote && <div className="homework-complete-note">Student note: {item.studentNote}</div>}{item.status === 'completed' && <button className="portal-secondary-button" onClick={() => review(item)}>Mark reviewed</button>}<button className="portal-text-button" onClick={() => { removeHomework(item.id); setVersion((value) => value + 1) }}>Remove</button></article>) : <EmptyState icon={BookOpen} title="No homework assigned" text="Create your first assignment above." />}</section>
    </div>
  )
}

function AdminHomeworkPanel() {
  const [version, setVersion] = useState(0)
  const allHomework = getHomework()
  const stats = homeworkStats(allHomework)
  useEffect(() => {
    const refresh = () => setVersion((value) => value + 1)
    window.addEventListener('tutorpro:homework-change', refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener('tutorpro:homework-change', refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  void version
  const exportCsv = () => {
    const header = 'Student,Teacher,Type,Title,Status,Due Date\n'
    const body = allHomework.map((item) => [item.learnerName, item.teacherName, item.type, item.title, item.status, item.dueDate].map((value) => `"${String(value || '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `tutorpro-homework-${today()}.csv`; a.click(); URL.revokeObjectURL(url)
  }
  return <div className="portal-view homework-view"><div className="portal-page-heading"><div><span className="portal-kicker">Homework operations</span><h1>Homework Center</h1><p>Monitor teacher assignments, student completion and overdue practice.</p></div><button className="portal-primary-button" onClick={exportCsv}><Download size={16} /> Export CSV</button></div><div className="portal-stat-grid"><article><span className="stat-icon stat-icon--blue"><BookOpen size={21} /></span><div><small>Total homework</small><strong>{stats.total}</strong><em>All assignments</em></div></article><article><span className="stat-icon stat-icon--green"><CheckCircle2 size={21} /></span><div><small>Completed</small><strong>{stats.completed}</strong><em>Submitted/reviewed</em></div></article><article><span className="stat-icon stat-icon--orange"><Clock3 size={21} /></span><div><small>Overdue</small><strong>{stats.overdue}</strong><em>Needs follow-up</em></div></article></div><section className="homework-list">{allHomework.length ? allHomework.map((item) => <article className="portal-card homework-card" key={item.id}><div className="homework-card__head"><div><span className="portal-kicker">{item.type}</span><h2>{item.title}</h2><p>{item.learnerName} · {item.teacherName} · {item.dueDate || 'No due date'}</p></div><HomeworkStatusBadge status={item.status} /></div><p className="homework-card__instructions">{item.instructions}</p>{item.resourceUrl && <a className="homework-resource-link" href={item.resourceUrl} target="_blank" rel="noreferrer">Open resource <ExternalLink size={14} /></a>}</article>) : <EmptyState icon={BookOpen} title="No homework yet" text="Teacher assignments will appear here." />}</section></div>
}


function LibraryResourceCard({ resource, bookmarked, onToggle }) {
  return (
    <article className="portal-card library-resource-card">
      <div className="library-resource-card__top"><span>{resource.type}</span><button type="button" onClick={() => onToggle(resource.id)}>{bookmarked ? '★ Saved' : '☆ Save'}</button></div>
      <h2>{resource.title}</h2>
      <p>{resource.description}</p>
      <div className="library-resource-card__meta"><span>{resource.category}</span><span>{resource.level}</span>{resource.featured && <span>Featured</span>}</div>
      <div className="library-resource-card__tags">{resource.tags.map((tag) => <i key={tag}>{tag}</i>)}</div>
      <a className="portal-primary-button" href={resource.url} target="_blank" rel="noreferrer">Open resource <ExternalLink size={15} /></a>
    </article>
  )
}

function DigitalLibraryPanel({ account, learner = null, role = 'student' }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [bookmarks, setBookmarks] = useState(() => getLibraryBookmarks(account?.id))
  const learnerHomework = learner ? getHomework({ studentId: account.id, learnerId: learner.id }) : []
  const learnerBookings = learner ? getBookings({ studentId: account.id }).filter((booking) => booking.learnerId === learner.id || !booking.learnerId) : []
  const recommended = getRecommendedLibraryResources({ learner, homework: learnerHomework, feedback: learnerBookings })
  const results = searchLibraryResources(query, category)

  useEffect(() => {
    const refresh = () => setBookmarks(getLibraryBookmarks(account?.id))
    window.addEventListener('tutorpro:library-change', refresh)
    return () => window.removeEventListener('tutorpro:library-change', refresh)
  }, [account?.id])

  const toggle = (resourceId) => setBookmarks(toggleLibraryBookmark(account?.id, resourceId))

  return (
    <div className="portal-view digital-library-view">
      <div className="portal-page-heading"><div><span className="portal-kicker">Digital library</span><h1>{role === 'teacher' ? 'Teaching resource library' : learner ? `${learner.name}'s learning library` : 'TutorPro resource library'}</h1><p>Reading, grammar, phonics, vocabulary, speaking and classroom resources for TutorPro learners.</p></div><span className="support-inbox-live"><i /> {bookmarks.length} saved</span></div>
      <section className="library-hero-card"><div><span className="portal-kicker">AI-style recommendations</span><h2>Suggested for current learning goals</h2><p>Resources are recommended from goals, homework and teacher feedback keywords.</p></div><div className="library-recommendation-row">{recommended.map((resource) => <a key={resource.id} href={resource.url} target="_blank" rel="noreferrer"><strong>{resource.title}</strong><span>{resource.category}</span></a>)}</div></section>
      <section className="portal-card library-filter-card"><div><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reading, grammar, phonics, speaking…" /><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All</option>{LIBRARY_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></div></section>
      <section className="library-grid">{results.map((resource) => <LibraryResourceCard key={resource.id} resource={resource} bookmarked={bookmarks.includes(resource.id)} onToggle={toggle} />)}</section>
      {!results.length && <EmptyState icon={BookOpen} title="No resources found" text="Try another keyword or category." />}
    </div>
  )
}

function ReferralDashboardPanel({ account, role = 'parent', onAccountChange }) {
  const [copied, setCopied] = useState('')
  const [posterReady, setPosterReady] = useState(false)
  const allAccounts = getAccounts()
  const stats = getReferralStats(account, allAccounts)
  const code = stats.code
  const link = stats.link
  // Generated locally: api.qrserver.com is unreliable/blocked in mainland China,
  // where QR sharing on WeChat matters most.
  const qrUrl = qrDataUri(link, { size: 240 })
  const nextLabel = stats.nextLevel ? `${stats.nextLevel.label} at ${stats.nextLevel.min} successful referrals` : 'Top ambassador level unlocked'
  const shareText = role === 'teacher'
    ? `Join TutorPro Online English PH through my teacher referral link and start learning online English.`
    : `Try TutorPro Online English PH for online English classes. Use my referral link and we both earn a free lesson after your first package.`
  const shareTargets = getShareTargets(link, shareText)
  const recent = referralActivity(account, allAccounts).slice(0, 8)

  useEffect(() => {
    if (!account.referralCode) {
      const updated = updateAccount(account.id, { referralCode: code, referralWallet: account.referralWallet || { freeLessons: 0, coupons: [], coins: 0, xp: 0, transactions: [] } })
      onAccountChange?.(updated)
    }
  }, [account.id])

  const copy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(label)
      window.setTimeout(() => setCopied(''), 1600)
    } catch {
      setCopied('Copy failed')
    }
  }

  const downloadPoster = async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1350)
    gradient.addColorStop(0, '#321568')
    gradient.addColorStop(0.55, '#7048df')
    gradient.addColorStop(1, '#090510')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = 'rgba(255,255,255,0.1)'
    ctx.beginPath(); ctx.arc(910, 130, 240, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#bce94e'
    ctx.font = '900 48px sans-serif'
    ctx.fillText('TutorPro Online English PH', 70, 115)
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 88px sans-serif'
    ctx.fillText('Invite a friend.', 70, 260)
    ctx.fillText('Earn free lessons.', 70, 360)
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    ctx.font = '36px sans-serif'
    ctx.fillText(`Referral code: ${code}`, 70, 470)
    ctx.fillText(`${displayName(account)} is inviting you to join.`, 70, 530)
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(70, 620, 420, 420)
    try {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.src = qrUrl
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject })
      ctx.drawImage(image, 90, 640, 380, 380)
    } catch {
      ctx.fillStyle = '#321568'
      ctx.font = '900 42px sans-serif'
      ctx.fillText(code, 145, 845)
    }
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 44px sans-serif'
    ctx.fillText('Scan to register', 540, 720)
    ctx.fillStyle = 'rgba(255,255,255,0.82)'
    ctx.font = '32px sans-serif'
    ctx.fillText('New parent reward: 1 free lesson', 540, 790)
    ctx.fillText('Referrer reward: 1 free lesson', 540, 845)
    ctx.font = '27px sans-serif'
    ctx.fillText(link.replace(/^https?:\/\//, ''), 70, 1140)
    ctx.fillStyle = '#bce94e'
    ctx.font = '900 38px sans-serif'
    ctx.fillText('Start learning English with confidence.', 70, 1220)
    const a = document.createElement('a')
    a.download = `tutorpro-referral-${code}.png`
    a.href = canvas.toDataURL('image/png')
    a.click()
    setPosterReady(true)
    window.setTimeout(() => setPosterReady(false), 1800)
  }

  return (
    <div className="portal-view referral-dashboard-view">
      <section className="referral-hero-card">
        <div>
          <span className="portal-kicker">Referral & ambassador programme</span>
          <h1>{stats.level.emoji} {stats.level.label}</h1>
          <p>Share TutorPro Online English PH and earn free lessons automatically when your friend registers and purchases their first package.</p>
          <div className="referral-hero-stats"><span><strong>{stats.successfulReferrals}</strong> successful</span><span><strong>{stats.pendingReferrals}</strong> pending</span><span><strong>{stats.wallet.freeLessons}</strong> wallet lessons</span></div>
        </div>
        <div className="referral-qr-card"><img src={qrUrl} alt="Referral QR code" /><strong>{code}</strong><button onClick={() => copy(code, 'Code copied')}>Copy code</button></div>
      </section>

      <section className="referral-grid">
        <article className="portal-card referral-link-card"><span className="portal-kicker">Your referral link</span><h2>Invite families</h2><div className="referral-copy-box"><code>{link}</code><button onClick={() => copy(link, 'Link copied')}>Copy</button></div>{copied && <small className="referral-copied">{copied}</small>}<div className="referral-share-buttons">{shareTargets.map((target) => <a key={target.id} href={target.url} target="_blank" rel="noreferrer">{target.label}</a>)}</div><button className="portal-primary-button" onClick={downloadPoster}><Download size={16} /> Generate poster</button>{posterReady && <span className="saved-label"><Check size={14} /> Poster downloaded</span>}</article>
        <article className="portal-card referral-progress-card"><span className="portal-kicker">Next reward</span><h2>{nextLabel}</h2><div className="referral-progress"><i><b style={{ width: `${stats.progressToNext}%` }} /></i><span>{stats.progressToNext}%</span></div><ul>{stats.level.benefits.map((benefit) => <li key={benefit}><CheckCircle2 size={15} /> {benefit}</li>)}</ul></article>
        <article className="portal-card referral-wallet-card"><span className="portal-kicker">Rewards wallet</span><h2>Free lessons & bonuses</h2><dl><div><dt>Free lessons</dt><dd>{stats.wallet.freeLessons}</dd></div><div><dt>Coins</dt><dd>{stats.wallet.coins}</dd></div><div><dt>XP</dt><dd>{stats.wallet.xp}</dd></div><div><dt>Coupons</dt><dd>{stats.wallet.coupons.length}</dd></div></dl></article>
      </section>

      <section className="portal-card referral-activity-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Recent activity</span><h2>Referral history</h2></div><span className="support-inbox-live"><i /> Auto tracked</span></div>{recent.length ? <div className="referral-activity-list">{recent.map((item) => <article key={item.id}><span>{item.type === 'reward' ? '🎁' : '👨‍👩‍👧'}</span><div><strong>{item.title}</strong><small>{item.status} {item.date ? `· ${new Date(item.date).toLocaleDateString('en')}` : ''}</small></div></article>)}</div> : <EmptyState icon={Award} title="No referral activity yet" text="Share your link with families and your registrations will appear here." />}</section>
    </div>
  )
}



function AdminAnalyticsPanel() {
  const students = getAccounts('student')
  const teachers = getAccounts('teacher')
  const allBookings = getBookings()
  const allHomework = getHomework()
  const allProfiles = [...students, ...teachers]
  const paymentTransactions = students.flatMap((student) => {
    const transactions = Array.isArray(student.paymentTransactions) ? student.paymentTransactions : student.latestPayment ? [student.latestPayment] : []
    return transactions.map((transaction) => ({ ...transaction, student }))
  })
  const revenue = paymentTransactions.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0)
  const completedBookings = allBookings.filter((booking) => booking.status === 'completed')
  const referralRows = allProfiles.map((profile) => ({ profile, stats: getReferralStats(profile, allProfiles) }))
  const referralSuccess = referralRows.reduce((sum, row) => sum + row.stats.successfulReferrals, 0)
  const referralPending = referralRows.reduce((sum, row) => sum + row.stats.pendingReferrals, 0)
  const homework = homeworkStats(allHomework)
  const conversionRate = allBookings.length ? Math.round((completedBookings.length / allBookings.length) * 100) : 0
  const lastEightWeeks = Array.from({ length: 8 }, (_, index) => {
    const start = new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate() - ((7 - index) * 7))
    const end = new Date(start); end.setDate(start.getDate() + 6)
    const startKey = formatDateKey(start); const endKey = formatDateKey(end)
    const weekBookings = allBookings.filter((booking) => booking.date >= startKey && booking.date <= endKey)
    return { label: `${start.toLocaleDateString('en', { month: 'short', day: 'numeric' })}`, total: weekBookings.length, completed: weekBookings.filter((booking) => booking.status === 'completed').length }
  })
  const maxWeek = Math.max(1, ...lastEightWeeks.map((week) => week.total))
  const revenueByMonth = paymentTransactions.reduce((groups, transaction) => {
    const date = new Date(transaction.paidAt || transaction.createdAt || Date.now())
    const key = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}`
    groups[key] = (groups[key] || 0) + Number(transaction.amount || 0)
    return groups
  }, {})
  const revenueRows = Object.entries(revenueByMonth).sort(([a],[b]) => a.localeCompare(b)).slice(-6)
  const maxRevenue = Math.max(1, ...revenueRows.map(([, value]) => value))
  const teacherRows = teachers.map((teacher) => {
    const teacherBookings = allBookings.filter((booking) => booking.teacherId === teacher.id)
    const completed = teacherBookings.filter((booking) => booking.status === 'completed').length
    const feedbackMissing = teacherBookings.filter((booking) => booking.status === 'completed' && !booking.teacherFeedback?.summary?.trim()).length
    const ratings = teacherBookings.filter((booking) => booking.studentRating?.score).map((booking) => Number(booking.studentRating.score))
    const rating = ratings.length ? Math.round((ratings.reduce((sum, score) => sum + score, 0) / ratings.length) * 10) / 10 : 0
    return { teacher, total: teacherBookings.length, completed, feedbackMissing, rating }
  }).sort((a,b) => b.completed - a.completed).slice(0,8)
  return (
    <div className="portal-view admin-analytics-view"><div className="portal-page-heading"><div><span className="portal-kicker">Analytics center</span><h1>Platform analytics</h1><p>Track revenue, bookings, referral growth, teacher performance and homework engagement.</p></div></div><div className="portal-stat-grid"><article><span className="stat-icon stat-icon--green"><Coins size={21} /></span><div><small>Tracked revenue</small><strong>${revenue.toLocaleString(undefined,{maximumFractionDigits:2})}</strong><em>{paymentTransactions.length} payment records</em></div></article><article><span className="stat-icon stat-icon--blue"><CalendarCheck2 size={21} /></span><div><small>Booking conversion</small><strong>{conversionRate}%</strong><em>{completedBookings.length}/{allBookings.length} completed</em></div></article><article><span className="stat-icon stat-icon--gold"><Award size={21} /></span><div><small>Referral success</small><strong>{referralSuccess}</strong><em>{referralPending} pending</em></div></article><article><span className="stat-icon stat-icon--orange"><BookOpen size={21} /></span><div><small>Homework completion</small><strong>{homework.completed}</strong><em>{homework.overdue} overdue</em></div></article></div><div className="admin-analytics-grid"><section className="portal-card admin-chart-card"><div><span className="portal-kicker">Bookings</span><h2>Last 8 weeks</h2></div><div className="admin-bar-chart">{lastEightWeeks.map((week) => <div key={week.label}><i style={{ height: `${Math.max(8, (week.total / maxWeek) * 100)}%` }}><b style={{ height: `${week.total ? (week.completed / week.total) * 100 : 0}%` }} /></i><span>{week.label}</span><small>{week.total}</small></div>)}</div><p><b /> Completed portion · total bookings shown below each week.</p></section><section className="portal-card admin-chart-card"><div><span className="portal-kicker">Revenue</span><h2>Monthly tracked payments</h2></div>{revenueRows.length ? <div className="admin-revenue-list">{revenueRows.map(([month, value]) => <article key={month}><span>{month}</span><i><b style={{ width: `${(value / maxRevenue) * 100}%` }} /></i><strong>${value.toLocaleString(undefined,{maximumFractionDigits:2})}</strong></article>)}</div> : <EmptyState icon={Coins} title="No payment records yet" text="Verified PayPal and manual payment records will appear here." />}</section></div><section className="portal-card admin-analytics-table-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Teacher performance</span><h2>Completed lessons, ratings and feedback gaps</h2></div></div><div className="admin-analytics-table"><div className="admin-analytics-table__head"><span>Teacher</span><span>Total</span><span>Completed</span><span>Rating</span><span>Missing feedback</span></div>{teacherRows.map((row) => <div className="admin-analytics-table__row" key={row.teacher.id}><div className="table-person"><ProfilePhoto accountId={row.teacher.id} name={row.teacher.fullName} className="learner-tab-photo" /><div><strong>{row.teacher.fullName}</strong><small>{row.teacher.teacher?.specialization}</small></div></div><strong>{row.total}</strong><strong>{row.completed}</strong><strong>{row.rating || 'New'}</strong><strong className={row.feedbackMissing ? 'needs-attention' : ''}>{row.feedbackMissing}</strong></div>)}</div></section></div>
  )
}

function AdminPaymentsPanel() {
  const [version, setVersion] = useState(0)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  // PayPal self-check: lets the owner confirm whether card payment is
  // actually working without needing a developer to run a script.
  const [gatewayCheck, setGatewayCheck] = useState(null)
  const [checkingGateway, setCheckingGateway] = useState(false)

  const runGatewayCheck = async () => {
    setCheckingGateway(true)
    setGatewayCheck(null)
    try {
      const { data } = supabase ? await supabase.auth.getSession() : { data: null }
      const token = data?.session?.access_token
      if (!token) throw new Error('Please sign in again before running the check.')
      /* GET on create-order. The diagnostic moved there when the project
         hit Vercel's twelve-function ceiling and new routes started
         deploying as 404s. */
      const response = await fetch('/api/paypal/create-order', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      })
      setGatewayCheck(await response.json())
    } catch (checkError) {
      setGatewayCheck({ verdict: `The check could not run: ${checkError.message}`, steps: [] })
    } finally {
      setCheckingGateway(false)
    }
  }

  const students = getAccounts('student')
  const studentRows = students.flatMap((student) => {
    const learners = student.children?.length ? student.children : student.child ? [student.child] : []
    return (learners.length ? learners : [{ id: student.id, name: student.parentName || 'Student', incomplete: true }]).map((learner) => ({ student, learner }))
  })
  const [form, setForm] = useState(() => ({
    studentId: students[0]?.id || '',
    method: 'GCash QR',
    credits: '1',
    amount: '',
    currency: 'USD',
    packageName: 'Manual verified payment',
    reference: '',
    note: '',
  }))
  const selectedStudent = students.find((student) => student.id === form.studentId) || students[0] || null
  const paymentRows = students.map((student) => {
    const transactions = Array.isArray(student.paymentTransactions) ? student.paymentTransactions : []
    const latest = student.latestPayment || transactions[transactions.length - 1] || null
    const credits = typeof student.paidLessonsBalance === 'number' ? student.paidLessonsBalance : 0
    return { student, transactions, latest, credits }
  })
  const allTransactions = paymentRows.flatMap((row) => row.transactions.map((transaction) => ({ ...transaction, student: row.student })))
  const uniquePaymentKeys = new Set()
  const totalRevenue = allTransactions.reduce((sum, transaction) => {
    const key = transaction.orderId || transaction.captureId || transaction.reference || `${transaction.student.id}-${transaction.paidAt || transaction.createdAt || Math.random()}`
    if (uniquePaymentKeys.has(key)) return sum
    uniquePaymentKeys.add(key)
    return sum + Number(transaction.amount || 0)
  }, 0)
  const paidStudents = paymentRows.filter((row) => row.credits > 0).length
  const zeroCreditStudents = paymentRows.filter((row) => row.credits <= 0).length
  const manualVerifiedCount = allTransactions.filter((transaction) => transaction.provider === 'manual-admin').length

  const update = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setError('')
    setMessage('')
  }

  /* --- per-student discounts ---------------------------------------
     Saved onto the student's own cloud profile, because the PayPal
     function reads it from there when deciding what to charge. A discount
     that only existed in this browser would change the displayed price and
     not the actual bill. */
  const [discountForm, setDiscountForm] = useState({
    studentId: '', mode: 'percent', percent: '10',
    standardRate: '6', packageRate: '5', reason: '', expiresAt: '',
  })
  const [discountBusy, setDiscountBusy] = useState(false)
  const discountStudent = students.find((student) => student.id === discountForm.studentId) || students[0] || null
  const discountedStudents = students.filter((student) => studentPricing(student))

  const updateDiscountForm = (event) => {
    const { name, value } = event.target
    setDiscountForm((current) => ({ ...current, [name]: value }))
  }

  const saveDiscount = async (event) => {
    event.preventDefault()
    setError(''); setMessage('')
    if (!discountStudent) { setError('Select a student account first.'); return }
    const shared = {
      reason: discountForm.reason.trim().slice(0, 120),
      expiresAt: discountForm.expiresAt ? new Date(discountForm.expiresAt).toISOString() : '',
      grantedAt: new Date().toISOString(),
      grantedBy: 'admin',
    }
    let pricing
    let summary
    if (discountForm.mode === 'fixed') {
      const check = validateRateInput({
        standardRate: discountForm.standardRate,
        packageRate: discountForm.packageRate,
        expiresAt: discountForm.expiresAt,
      })
      if (!check.valid) { setError(check.error); return }
      pricing = { mode: 'fixed', standardRate: check.standardRate, packageRate: check.packageRate, ...shared }
      summary = `pays $${check.standardRate} per lesson ($${check.packageRate} on 4 or more a week)`
    } else {
      const check = validateDiscountInput({ percent: discountForm.percent, expiresAt: discountForm.expiresAt })
      if (!check.valid) { setError(check.error); return }
      pricing = { mode: 'percent', percent: check.percent, ...shared }
      summary = `pays ${check.percent}% less`
    }
    setDiscountBusy(true)
    try {
      // `discount: null` clears any older record, so the two cannot disagree.
      const updated = updateAccount(discountStudent.id, { pricing, discount: null })
      // Without this the server never sees it and still charges full price.
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      setMessage(`${displayName(discountStudent)} now ${summary}. It applies at their next checkout.`)
      setDiscountForm((current) => ({ ...current, reason: '', expiresAt: '' }))
      setVersion((value) => value + 1)
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setDiscountBusy(false)
    }
  }

  /* --- bills raised by the administrator ----------------------------
     "This family owes $X for N class sessions." Saved onto the student's
     own cloud profile, because the PayPal function reads the amount from
     there when it builds the order. A bill that lived only in this browser
     would show the parent a figure nobody could actually charge. */
  const [billForm, setBillForm] = useState({ studentId: '', sessions: '4', amount: '', note: '' })
  const [billBusy, setBillBusy] = useState(false)
  const billStudent = students.find((student) => student.id === billForm.studentId) || students[0] || null
  // What those sessions cost THIS family, through the same resolver used at
  // checkout, so a discounted family is billed at their own rate.
  const billSuggestion = suggestedRequestAmount(billForm.sessions, billStudent || {}, {
    standard: SESSION_RATE_STANDARD,
    package: SESSION_RATE_PACKAGE,
    packageMin: PACKAGE_MIN_SESSIONS,
  })
  // An empty amount field means "use the calculated total". The moment the
  // admin types their own figure, that figure wins.
  const billAmountEdited = billForm.amount !== ''
  const billAmount = billAmountEdited ? Number(billForm.amount) : billSuggestion.amount
  const billedStudents = students.filter((student) => activePaymentRequest(student))

  const updateBillForm = (event) => {
    const { name, value } = event.target
    setBillForm((current) => ({ ...current, [name]: value }))
    setError(''); setMessage('')
  }

  const sendBill = async (event) => {
    event.preventDefault()
    setError(''); setMessage('')
    if (!billStudent) { setError('Select a student account first.'); return }
    const check = validatePaymentRequestInput({ sessions: billForm.sessions, amount: billAmount })
    if (!check.valid) { setError(check.error); return }
    const request = buildPaymentRequest({
      sessions: check.sessions,
      amount: check.amount,
      rate: check.amount / check.sessions,
      note: billForm.note.trim(),
      createdBy: 'admin',
    })
    if (!request) { setError('That bill could not be created. Check the session count and amount.'); return }
    setBillBusy(true)
    try {
      const updated = updateAccount(billStudent.id, { paymentRequest: request })
      // Without this the server never sees the bill and refuses the payment.
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      setMessage(`${displayName(billStudent)} has been billed $${check.amount.toFixed(2)} for ${check.sessions} class session${check.sessions === 1 ? '' : 's'}. It is on their dashboard now, ready to pay.`)
      setBillForm((current) => ({ ...current, amount: '', note: '' }))
      setVersion((value) => value + 1)
    } catch (billError) {
      setError(billError.message)
    } finally {
      setBillBusy(false)
    }
  }

  const cancelBill = async (student) => {
    setError(''); setMessage('')
    setBillBusy(true)
    try {
      const updated = updateAccount(student.id, { paymentRequest: cancelPaymentRequest(student.paymentRequest) })
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      setMessage(`The bill for ${displayName(student)} has been withdrawn. Nothing was charged.`)
      setVersion((value) => value + 1)
    } catch (cancelError) {
      setError(cancelError.message)
    } finally {
      setBillBusy(false)
    }
  }

  const removeDiscount = async (student) => {
    setError(''); setMessage('')
    setDiscountBusy(true)
    try {
      const updated = updateAccount(student.id, { pricing: { mode: 'standard' }, discount: null })
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      setMessage(`${displayName(student)} is back on standard pricing from their next checkout.`)
      setVersion((value) => value + 1)
    } catch (removeError) {
      setError(removeError.message)
    } finally {
      setDiscountBusy(false)
    }
  }

  const verifyManualPayment = async (event) => {
    event.preventDefault()
    if (!selectedStudent) {
      setError('Select a student account first.')
      return
    }
    const credits = Number(form.credits)
    const amount = Number(form.amount || 0)
    if (!Number.isFinite(credits) || credits <= 0) {
      setError('Enter a valid number of credits to add.')
      return
    }
    if (amount < 0) {
      setError('Amount cannot be negative.')
      return
    }
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const currentCredits = typeof selectedStudent.paidLessonsBalance === 'number' ? selectedStudent.paidLessonsBalance : 0
      const transactions = Array.isArray(selectedStudent.paymentTransactions) ? selectedStudent.paymentTransactions : []
      const paymentRecord = {
        provider: 'manual-admin',
        method: form.method,
        packageName: form.packageName || 'Manual verified payment',
        reference: form.reference.trim(),
        note: form.note.trim(),
        amount,
        currency: form.currency || 'USD',
        credits,
        status: 'VERIFIED',
        verifiedBy: 'admin',
        paidAt: new Date().toISOString(),
      }
      const updated = updateAccount(selectedStudent.id, {
        paidLessonsBalance: currentCredits + credits,
        latestPayment: paymentRecord,
        paymentTransactions: [...transactions, paymentRecord].slice(-80),
      })
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      setMessage(`${displayName(selectedStudent)} credited with ${credits} lesson credit${credits > 1 ? 's' : ''}.`)
      setForm((current) => ({ ...current, credits: '1', amount: '', reference: '', note: '' }))
      setVersion((value) => value + 1)
    } catch (verifyError) {
      setError(verifyError.message)
    } finally {
      setSaving(false)
    }
  }

  const exportPayments = () => {
    const header = ['Parent', 'Login', 'Credits', 'Last Method', 'Last Amount', 'Currency', 'Last Paid At', 'Transactions'].join(',')
    const body = paymentRows.map(({ student, latest, credits, transactions }) => [
      displayName(student),
      student.loginId || student.email || '',
      credits,
      latest?.method || latest?.provider || '',
      latest?.amount || '',
      latest?.currency || '',
      latest?.paidAt || latest?.createdAt || '',
      transactions.length,
    ].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tutorpro-payments-${today()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  void version

  return (
    <div className="portal-view admin-payments-view">
      <div className="portal-page-heading">
        <div><span className="portal-kicker">Payment command center</span><h1>Payments, credits and QR verification</h1><p>Track PayPal revenue, manually verify GCash/AUB/WeChat QR receipts, and manage student lesson credits.</p></div>
        <button className="portal-primary-button" onClick={exportPayments}><Download size={16} /> Export payments</button>
      </div>

      <div className="portal-stat-grid">
        <article><span className="stat-icon stat-icon--green"><Coins size={21} /></span><div><small>Tracked revenue</small><strong>${totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong><em>PayPal + manual records</em></div></article>
        <article><span className="stat-icon stat-icon--blue"><UserCheck size={21} /></span><div><small>Students with credits</small><strong>{paidStudents}</strong><em>Can book lessons</em></div></article>
        <article><span className="stat-icon stat-icon--orange"><Clock3 size={21} /></span><div><small>Zero-credit accounts</small><strong>{zeroCreditStudents}</strong><em>Need payment or reward</em></div></article>
        <article><span className="stat-icon stat-icon--gold"><CheckCircle2 size={21} /></span><div><small>Manual verifications</small><strong>{manualVerifiedCount}</strong><em>QR/receipt credits</em></div></article>
      </div>

      <section className="portal-card admin-gateway-check">
        <div className="portal-card__heading portal-card__heading--small">
          <div><span className="portal-kicker">Card payment health</span><h2>Is PayPal accepting payments?</h2><p>Checks your live PayPal setup and tells you in plain words what to do. Nothing is charged.</p></div>
          <button className="portal-primary-button" type="button" onClick={runGatewayCheck} disabled={checkingGateway}>
            {checkingGateway ? 'Checking…' : 'Run check'} <ShieldCheck size={16} />
          </button>
        </div>
        {gatewayCheck && (
          <div className={`admin-gateway-check__result ${gatewayCheck.orderAttempt?.ok ? 'is-ok' : 'is-bad'}`} role="status">
            <strong>{gatewayCheck.orderAttempt?.ok ? '✅ ' : '⚠️ '}{gatewayCheck.verdict}</strong>
            {gatewayCheck.merchantAccount?.email && <p>PayPal account in use: <b>{gatewayCheck.merchantAccount.email}</b></p>}
            {gatewayCheck.steps?.length > 0 && (
              <ol>{gatewayCheck.steps.map((step) => <li key={step}>{step}</li>)}</ol>
            )}
            <small>Mode: {gatewayCheck.environment} · Key ending {gatewayCheck.serverClientId || 'not set'}</small>
          </div>
        )}
      </section>

      <section className="portal-card admin-discount-card">
        <div className="portal-card__heading portal-card__heading--small">
          <div>
            <span className="portal-kicker">Student pricing</span>
            <h2>Set what a specific family pays</h2>
            <p>Take a percentage off, or name an exact price per lesson. It applies automatically at their next checkout and stays until you change it. Only you can see or set this.</p>
          </div>
        </div>

        <form className="admin-manual-payment-form" onSubmit={saveDiscount}>
          <label><span>Student account</span>
            <select name="studentId" value={discountStudent?.id || ''} onChange={updateDiscountForm}>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {displayName(student)} · {student.loginId || student.email || 'no login'}
                </option>
              ))}
            </select>
          </label>
          <label><span>Pricing</span>
            <select name="mode" value={discountForm.mode} onChange={updateDiscountForm}>
              <option value="percent">Percentage off the normal price</option>
              <option value="fixed">Set an exact price per lesson</option>
            </select>
          </label>

          {discountForm.mode === 'percent' ? (
            <label><span>Discount</span>
              <input name="percent" type="number" min="1" max={MAX_DISCOUNT_PERCENT} value={discountForm.percent} onChange={updateDiscountForm} />
            </label>
          ) : (
            <>
              <label><span>Price per lesson <small>(1–3 a week)</small></span>
                <select name="standardRate" value={discountForm.standardRate} onChange={updateDiscountForm}>
                  {RATE_PRESETS.map((rate) => <option key={rate} value={rate}>${rate}.00 per 25-minute lesson</option>)}
                </select>
              </label>
              <label><span>Price per lesson <small>(4 or more a week)</small></span>
                <select name="packageRate" value={discountForm.packageRate} onChange={updateDiscountForm}>
                  {RATE_PRESETS.map((rate) => <option key={rate} value={rate}>${rate}.00 per 25-minute lesson</option>)}
                </select>
              </label>
            </>
          )}

          <label><span>Ends on <small>(optional)</small></span>
            <input name="expiresAt" type="date" value={discountForm.expiresAt} onChange={updateDiscountForm} />
          </label>
          <label className="admin-manual-payment-form__wide"><span>Reason <small>(shown only to you)</small></span>
            <input name="reason" value={discountForm.reason} onChange={updateDiscountForm} placeholder="e.g. Sibling of an existing family, or long-standing customer" />
          </label>
          <button className="portal-primary-button" type="submit" disabled={discountBusy || !students.length}>
            {discountBusy ? 'Saving…' : 'Apply pricing'} <Check size={16} />
          </button>
        </form>

        {discountStudent && (
          <p className="admin-discount-preview">
            {(() => {
              const draft = discountForm.mode === 'fixed'
                ? { pricing: { mode: 'fixed', standardRate: Number(discountForm.standardRate), packageRate: Number(discountForm.packageRate) } }
                : { pricing: { mode: 'percent', percent: Number(discountForm.percent) } }
              const single = resolveStudentPrice(draft, {
                standard: 7, package: 7, packageMin: 4, sessions: 1, credits: 1, fullTotal: planTotal('weekly', 1),
              })
              const monthly = resolveStudentPrice(draft, {
                standard: 7, package: 7, packageMin: 4, sessions: 4, credits: planCreditCount('monthly', 4), fullTotal: planTotal('monthly', 4),
              })
              if (single.mode === 'standard') return 'Choose a discount or a price per lesson to preview what this family would pay.'
              return `${displayName(discountStudent)} would pay $${single.total.toFixed(2)} for a single class (normally $${planTotal('weekly', 1).toFixed(2)}), and $${monthly.total.toFixed(2)} for a 4-a-week monthly package (normally $${planTotal('monthly', 4).toFixed(2)}) — saving $${monthly.saving.toFixed(2)} a month.`
            })()}
          </p>
        )}

        <div className="admin-discount-list">
          <h3>Families on special pricing</h3>
          {discountedStudents.length ? (
            <ul>
              {discountedStudents.map((student) => (
                <li key={student.id}>
                  <div>
                    <strong>{displayName(student)}</strong>
                    <small>{describeStudentPricing(student)}</small>
                  </div>
                  <button type="button" onClick={() => removeDiscount(student)} disabled={discountBusy}>
                    <Trash2 size={15} /> Remove
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-discount-empty">Everyone is on the standard price at the moment.</p>
          )}
        </div>

        <p className="admin-discount-note">
          The most you can take off is {MAX_DISCOUNT_PERCENT}%, because PayPal refuses a $0.00 payment. To give a lesson
          free of charge, add credits directly using the form below instead — that needs no card at all.
        </p>
      </section>

      {/* ------------------------------------------------------------------
          Bill a family for a block of class sessions.

          Type the number of sessions; the total is worked out at THAT
          family's own rate and can be overridden. It lands on their
          dashboard as an amount due with a pay button, and the PayPal
          function charges exactly this figure — read from their profile,
          not from anything the parent's browser sends.
          ---------------------------------------------------------------- */}
      <section className="portal-card admin-bill-card">
        <div className="portal-card__heading portal-card__heading--small">
          <div>
            <span className="portal-kicker">Bill a family</span>
            <h2>Charge for a set number of class sessions</h2>
            <p>Type how many sessions to bill. The total is calculated at this family&rsquo;s own price, and you can change it. It appears on the parent&rsquo;s dashboard straight away as an amount due, with a pay button.</p>
          </div>
        </div>

        {error && <div className="portal-error" role="alert">{error}</div>}
        {message && <div className="portal-success" role="status"><CheckCircle2 size={17} /><div><strong>Done</strong><span>{message}</span></div></div>}

        <form className="admin-manual-payment-form" onSubmit={sendBill}>
          <label><span>Student account</span>
            <select name="studentId" value={billStudent?.id || ''} onChange={updateBillForm}>
              {students.map((student) => <option key={student.id} value={student.id}>{displayName(student)} · {student.loginId || student.email || 'no login'}</option>)}
            </select>
          </label>
          <label><span>Class sessions</span>
            <input name="sessions" type="number" min="1" max={MAX_REQUEST_SESSIONS} value={billForm.sessions} onChange={updateBillForm} />
          </label>
          <label><span>Total to pay <small>(USD)</small></span>
            <input
              name="amount"
              type="number"
              min="1"
              step="0.01"
              value={billAmountEdited ? billForm.amount : (billSuggestion.amount ? billSuggestion.amount.toFixed(2) : '')}
              onChange={updateBillForm}
              placeholder="0.00"
            />
          </label>
          <label className="admin-manual-payment-form__wide"><span>Note for the parent <small>(optional, they can see this)</small></span>
            <input name="note" value={billForm.note} onChange={updateBillForm} placeholder="e.g. October block booking, 12 lessons" maxLength="160" />
          </label>
          <button className="portal-primary-button" type="submit" disabled={billBusy || !students.length}>
            {billBusy ? 'Sending…' : 'Send bill to parent'} <Coins size={16} />
          </button>
          {billAmountEdited && (
            <button type="button" className="portal-secondary-button" onClick={() => setBillForm((current) => ({ ...current, amount: '' }))}>
              Use the calculated total
            </button>
          )}
        </form>

        {billStudent && billSuggestion.sessions > 0 && (
          <p className="admin-bill-preview">
            {billSuggestion.sessions} session{billSuggestion.sessions === 1 ? '' : 's'} at <strong>${billSuggestion.rate.toFixed(2)}</strong> each
            {billSuggestion.mode !== 'standard' ? ' (this family\u2019s agreed rate)' : ' (standard rate)'} = <strong>${billSuggestion.amount.toFixed(2)}</strong>.
            {billAmountEdited && Number.isFinite(billAmount) && billAmount > 0 && Math.abs(billAmount - billSuggestion.amount) >= 0.01 && (
              <> You are charging <strong>${Number(billAmount).toFixed(2)}</strong> instead, which is ${Math.abs(billAmount - billSuggestion.amount).toFixed(2)} {billAmount > billSuggestion.amount ? 'more' : 'less'}.</>
            )}
            {' '}They receive <strong>{billSuggestion.sessions} booking credit{billSuggestion.sessions === 1 ? '' : 's'}</strong> once it is paid.
          </p>
        )}

        <div className="admin-discount-list">
          <h3>Bills waiting to be paid</h3>
          {billedStudents.length ? (
            <ul>
              {billedStudents.map((student) => (
                <li key={student.id}>
                  <div>
                    <strong>{displayName(student)}</strong>
                    <small>{describePaymentRequest(student.paymentRequest)}</small>
                  </div>
                  <button type="button" onClick={() => cancelBill(student)} disabled={billBusy}>
                    <Trash2 size={15} /> Cancel bill
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="admin-discount-empty">No family has an unpaid bill right now.</p>
          )}
        </div>

        <p className="admin-discount-note">
          Paying a bill adds one booking credit per session. Nothing is charged until the parent presses pay, and you can
          cancel a bill at any time before that. To give lessons free of charge, add credits directly below instead.
        </p>
      </section>

      <section className="portal-card admin-manual-payment-card">
        <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Manual QR verification</span><h2>Add credits after receipt review</h2><p>Use this for GCash, AUB PayMate, WeChat Pay or special admin adjustments.</p></div></div>
        {error && <div className="portal-error" role="alert">{error}</div>}
        {message && <div className="portal-success" role="status"><CheckCircle2 size={17} /><div><strong>Payment verified</strong><span>{message}</span></div></div>}
        <form className="admin-manual-payment-form" onSubmit={verifyManualPayment}>
          <label><span>Student account</span><select name="studentId" value={selectedStudent?.id || ''} onChange={update}>{students.map((student) => <option key={student.id} value={student.id}>{displayName(student)} · {student.loginId || student.email || 'no login'}</option>)}</select></label>
          <label><span>Payment method</span><select name="method" value={form.method} onChange={update}><option>GCash QR</option><option>AUB PayMate QR</option><option>WeChat Pay QR</option><option>PayPal manual check</option><option>Referral reward</option><option>Admin adjustment</option></select></label>
          <label><span>Credits to add</span><input name="credits" type="number" min="1" max="200" value={form.credits} onChange={update} /></label>
          <label><span>Amount</span><input name="amount" type="number" min="0" step="0.01" value={form.amount} onChange={update} placeholder="0.00" /></label>
          <label><span>Currency</span><select name="currency" value={form.currency} onChange={update}><option>USD</option><option>PHP</option><option>RMB</option></select></label>
          <label><span>Package / reason</span><input name="packageName" value={form.packageName} onChange={update} placeholder="Monthly package / QR payment" /></label>
          <label><span>Reference / receipt ID</span><input name="reference" value={form.reference} onChange={update} placeholder="Receipt number or screenshot note" /></label>
          <label className="admin-manual-payment-form__wide"><span>Admin note</span><input name="note" value={form.note} onChange={update} placeholder="Optional note for this payment verification" /></label>
          <button className="portal-primary-button" type="submit" disabled={saving || !students.length}>{saving ? 'Saving…' : 'Verify payment & add credits'} <Check size={16} /></button>
        </form>
      </section>

      <section className="portal-card admin-payments-table-card">
        <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Student payment status</span><h2>Credits and latest payments</h2></div></div>
        <div className="admin-payments-table">
          <div className="admin-payments-table__head"><span>Family / student</span><span>Credits</span><span>Latest payment</span><span>Transactions</span><span>Status</span></div>
          {paymentRows.map(({ student, latest, transactions, credits }) => {
            const learners = (student.children?.length ? student.children : student.child ? [student.child] : []).map((learner) => learner.name).join(', ')
            return <div className="admin-payments-table__row" key={student.id}><div><strong>{displayName(student)}</strong><small>{learners || student.loginId || student.email}</small></div><div><strong>{credits}</strong><small>booking credits</small></div><div><strong>{latest ? `${latest.method || latest.provider || 'Payment'} ${latest.amount ? `· ${latest.currency || 'USD'} ${latest.amount}` : ''}` : 'No payment yet'}</strong><small>{latest?.paidAt ? new Date(latest.paidAt).toLocaleString('en') : latest?.createdAt ? new Date(latest.createdAt).toLocaleString('en') : 'Awaiting verification'}</small></div><div><strong>{transactions.length}</strong><small>records</small></div><div><StatusBadge status={credits > 0 ? 'active' : 'pending'} /></div></div>
          })}
        </div>
      </section>
    </div>
  )
}

/**
 * When the last backup was taken, and how many whole days ago that was.
 * Reads the clock once, on demand, rather than during a render.
 */
function describeLastBackup() {
  let takenAt = ''
  try { takenAt = localStorage.getItem('tutorpro_last_backup_at') || '' } catch { /* Private mode: treat as never backed up. */ }
  if (!takenAt) return { takenAt: '', days: null }
  const time = new Date(takenAt).getTime()
  if (!Number.isFinite(time)) return { takenAt: '', days: null }
  return { takenAt, days: Math.max(0, Math.floor((Date.now() - time) / 86400000)) }
}

/**
 * Backup and free-tier usage.
 *
 * The Supabase free plan has no automatic backups, and that — not the storage
 * cap — is the real reason people feel pushed onto the $25 plan. This panel
 * replaces that pressure with two facts: a one-press backup file, and a
 * measured reading of how much of the free allowance is actually in use.
 */
function AdminBackupPanel() {
  const [loading, setLoading] = useState(true)
  const [backup, setBackup] = useState(null)
  const [estimate, setEstimate] = useState(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [message, setMessage] = useState('')
  // The date and its age are stored together, worked out once when the panel
  // mounts and again after a download. Deriving the age during render would
  // read the clock on every incidental re-render.
  const [backupInfo, setBackupInfo] = useState(() => describeLastBackup())

  const measure = useCallback(async () => {
    // No setState before the first await, so the initial effect run cannot
    // trigger a cascading re-render.
    try {
      const result = await buildBackup()
      setBackup(result)
      setEstimate(estimateDatabaseBytes(result))
      setError('')
    } catch (measureError) {
      setError(measureError?.message || 'Usage could not be measured.')
    } finally {
      setLoading(false)
    }
  }, [])

  const reMeasure = () => {
    setLoading(true)
    measure()
  }

  useEffect(() => {
    let cancelled = false
    // Deliberately not awaited here: the effect must return its cleanup
    // synchronously, and every setState inside `measure` happens after an
    // await, so no state is written during this render pass.
    void (async () => {
      const result = await buildBackup().catch((buildError) => buildError)
      if (cancelled) return
      if (result instanceof Error) {
        setError(result.message || 'Usage could not be measured.')
      } else {
        setBackup(result)
        setEstimate(estimateDatabaseBytes(result))
      }
      setLoading(false)
    })()
    return () => { cancelled = true }
  }, [])

  const handleDownload = async () => {
    setDownloading(true)
    setMessage('')
    setError('')
    try {
      const { bytes } = await downloadBackup()
      const now = new Date().toISOString()
      try { localStorage.setItem('tutorpro_last_backup_at', now) } catch { /* Private mode: the file still downloaded. */ }
      setBackupInfo(describeLastBackup())
      setMessage(`Backup saved to your downloads folder (${formatBytes(bytes)}). Keep it somewhere safe — Google Drive or an email to yourself.`)
    } catch (downloadError) {
      setError(downloadError?.message || 'The backup could not be created.')
    } finally {
      setDownloading(false)
    }
  }

  const verdict = estimate ? upgradeVerdict(estimate) : null
  const percent = estimate ? Math.min(100, estimate.percentOfFreeTier) : 0
  const { takenAt: lastBackupAt, days: daysSinceBackup } = backupInfo
  const backupOverdue = daysSinceBackup === null || daysSinceBackup >= 30

  return (
    <div className="portal-view backup-view">
      <div className="portal-page-heading">
        <div>
          <span className="portal-kicker">Data safety</span>
          <h1>Backup and plan usage</h1>
          <p>Download a full copy of your data, and see whether the free Supabase plan is still enough.</p>
        </div>
        <button className="portal-primary-button" onClick={handleDownload} disabled={downloading || loading}>
          <Download size={16} /> {downloading ? 'Preparing…' : 'Download backup'}
        </button>
      </div>

      {error && <p className="portal-error">{error}</p>}
      {message && <p className="portal-success">{message}</p>}

      {/*
        The database gauge below measures stored data. Egress — data leaving
        Supabase — is metered separately and is the limit this project has
        actually hit before, so it gets its own permanent signpost. Only
        Supabase can report the live figure, hence the direct link.
      */}
      <section className="portal-card backup-egress">
        <div>
          <span className="portal-kicker">The limit that actually bites</span>
          <h2>Egress is metered separately — and it is fine</h2>
          <p>
            The gauge below measures how much data you <em>store</em>. It cannot see <strong>egress</strong> —
            data leaving Supabase — which is capped at 5 GB a month on the free plan. That is the limit
            this project went over on the old code, before the August fixes.
          </p>
          <p className="backup-egress__measured">
            Checked on the Supabase billing page, 5 September 2026: <strong>0.20 GB</strong> of 5 GB
            uncached and <strong>0.46 GB</strong> of 5 GB cached, with <strong>0 GB overage</strong> —
            about <strong>4%</strong> and <strong>9%</strong> of the allowances. Roughly
            <strong> 20× headroom</strong>. The free plan is comfortable.
          </p>
          <p>
            <strong>The rule that keeps it that way:</strong> never serve a large file from Supabase
            Storage. Put videos, PDF packs and image galleries in <code>public/assets/</code> so Vercel
            serves them with a one-year cache — its bandwidth does not count against this quota. A
            5 MB uncached video was what consumed the whole allowance last time.
          </p>
        </div>
        <a
          className="portal-secondary-button"
          href="https://supabase.com/dashboard/project/losmkvvwzijipqrlelyt/settings/billing/usage"
          target="_blank"
          rel="noreferrer"
        >
          <ExternalLink size={15} /> Re-check egress
        </a>
      </section>

      <section className={`portal-card backup-alert ${backupOverdue ? 'backup-alert--warn' : 'backup-alert--ok'}`}>
        <span className="backup-alert__icon">{backupOverdue ? <Bell size={22} /> : <CheckCircle2 size={22} />}</span>
        <div>
          <strong>
            {lastBackupAt
              ? `Last backup ${daysSinceBackup === 0 ? 'today' : `${daysSinceBackup} day${daysSinceBackup === 1 ? '' : 's'} ago`}`
              : 'No backup taken yet'}
          </strong>
          <small>
            The free plan does not back anything up for you. Pressing the button above once a month is the whole job —
            it is the one thing the $25 plan would otherwise be buying you.
          </small>
        </div>
      </section>

      {loading ? (
        <section className="portal-card"><p>Measuring your database…</p></section>
      ) : (
        <>
          {verdict && (
            <section className={`portal-card backup-verdict backup-verdict--${verdict.level}`}>
              <div className="backup-verdict__head">
                <span className="portal-kicker">Do you need the paid plan?</span>
                <h2>{verdict.headline}</h2>
                <p>{verdict.detail}</p>
              </div>
              <div className="backup-gauge">
                <div className="backup-gauge__track"><i style={{ width: `${Math.max(0.6, percent)}%` }} /></div>
                <div className="backup-gauge__labels">
                  <span><strong>{formatBytes(estimate.bytes)}</strong> estimated in use</span>
                  <span>{formatBytes(FREE_TIER.databaseBytes)} free allowance</span>
                </div>
                <small>
                  That is about {percent < 1 ? 'well under 1' : percent.toFixed(1)}% of the free database limit.
                  The figure is deliberately cautious — it measures the data as the API returns it and adds an
                  allowance for indexes, so the true usage is lower.
                </small>
              </div>
            </section>
          )}

          <section className="portal-card">
            <div className="portal-card__heading portal-card__heading--small">
              <div><span className="portal-kicker">What is in the backup</span><h2>Rows found in each table</h2></div>
              <button className="portal-secondary-button" onClick={reMeasure}><RotateCcw size={15} /> Re-measure</button>
            </div>
            <div className="backup-table">
              <div className="backup-table__head"><span>Table</span><span>Rows</span><span>Size</span></div>
              {Object.entries(estimate?.perTable || {}).map(([name, row]) => (
                <div className="backup-table__row" key={name}>
                  <span>{name.replace(/_/g, ' ')}</span>
                  <strong>{row.rows.toLocaleString()}</strong>
                  <span>{formatBytes(row.bytes)}</span>
                </div>
              ))}
              <div className="backup-table__row">
                <span>this browser’s saved data</span>
                <strong>{backup?.counts?.localKeys ?? 0} sets</strong>
                <span>—</span>
              </div>
            </div>
            {backup?.warnings?.length > 0 && (
              <div className="backup-warnings">
                <strong>Some data could not be read with this login:</strong>
                <ul>{backup.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>
                <small>The backup still saved everything else. This usually just means a table is protected by a rule that this account is not covered by.</small>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

function AdminReferralDashboard() {
  const accounts = getAccounts()
  const participants = accounts.filter((account) => ['student', 'teacher'].includes(account.role))
  const rows = participants.map((account) => ({ account, stats: getReferralStats(account, accounts) })).sort((a, b) => b.stats.successfulReferrals - a.stats.successfulReferrals)
  const successful = rows.reduce((sum, row) => sum + row.stats.successfulReferrals, 0)
  const pending = rows.reduce((sum, row) => sum + row.stats.pendingReferrals, 0)
  const exportCsv = () => {
    const header = 'Name,Role,Referral Code,Successful,Pending,Level\n'
    const body = rows.map(({ account, stats }) => [displayName(account), account.role, stats.code, stats.successfulReferrals, stats.pendingReferrals, stats.level.label].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([header + body], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'tutorpro-referrals.csv'; a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="portal-view referral-dashboard-view">
      <div className="portal-page-heading"><div><span className="portal-kicker">Growth engine</span><h1>Referral analytics</h1><p>Track parent and teacher referrals, rewards, conversion and ambassador progress.</p></div><button className="portal-primary-button" onClick={exportCsv}><Download size={16} /> Export CSV</button></div>
      <div className="portal-stat-grid"><article><span className="stat-icon stat-icon--green"><Award size={21} /></span><div><small>Successful referrals</small><strong>{successful}</strong><em>Rewarded</em></div></article><article><span className="stat-icon stat-icon--orange"><Clock3 size={21} /></span><div><small>Pending referrals</small><strong>{pending}</strong><em>Awaiting first package</em></div></article><article><span className="stat-icon stat-icon--blue"><Users size={21} /></span><div><small>Ambassadors</small><strong>{rows.filter((row) => row.stats.successfulReferrals > 0).length}</strong><em>Active referrers</em></div></article><article><span className="stat-icon stat-icon--gold"><Coins size={21} /></span><div><small>Free lessons issued</small><strong>{successful * 2}</strong><em>Both families</em></div></article></div>
      <section className="portal-card referral-admin-table"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Leaderboard</span><h2>Top ambassadors</h2></div></div><div className="admin-table"><div className="admin-table__head"><span>Member</span><span>Code</span><span>Level</span><span>Successful</span><span>Pending</span></div>{rows.slice(0, 30).map(({ account, stats }) => <div className="admin-table__row" key={account.id}><div className="table-person"><ProfilePhoto accountId={account.id} name={displayName(account)} className="learner-tab-photo" /><div><strong>{displayName(account)}</strong><small>{account.role}</small></div></div><div><strong>{stats.code}</strong><small>{stats.link}</small></div><div><strong>{stats.level.emoji} {stats.level.label}</strong><small>{stats.nextLevel ? `Next: ${stats.nextLevel.label}` : 'Top level'}</small></div><div><strong>{stats.successfulReferrals}</strong></div><div><strong>{stats.pendingReferrals}</strong></div></div>)}</div></section>
    </div>
  )
}

/**
 * The thank-you a parent sees the moment a payment goes through.
 *
 * WHAT IT REPLACED
 * ----------------
 *     window.alert(`🎉 Server verified PayPal payment. 4 booking credits
 *                   added. New balance: 12.`)
 *
 * A browser alert, which the phone renders as a grey system box titled
 * "www.tutorpro.site says" - the same chrome a scam site uses. The
 * sentence was written for a developer reading a log: "Server verified"
 * is reassuring to me and meaningless to a parent who has just handed
 * over money. There was no thank you in it anywhere. And the emoji drew
 * an empty box on any device without that glyph, which is why emoji were
 * removed everywhere else on this site.
 *
 * This says thank you, by name, shows what the money bought, and offers
 * the one thing a parent wants next: booking the class.
 */
function PaymentThankYouDialog({ payment, parentName, onClose, onBookClass }) {
  const closeRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (event) => { if (event.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!payment) return null

  const credits = Number(payment.credits || 0)
  const firstName = (parentName || '').trim().split(/\s+/)[0]

  /* Rendered into document.body, not into the dashboard. A `.portal-view`
     carries an identity transform from the motion layer, and any transform
     makes it the containing block for its position:fixed children - which
     is how a centred dialog ends up off-centre and clipped on a phone. */
  return createPortal(
    <div className="thanks-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="thanks-dialog" role="dialog" aria-modal="true" aria-labelledby="thanks-title">
        <span className="thanks-dialog__tick" aria-hidden="true"><CheckCircle2 size={34} /></span>
        <h2 id="thanks-title">Thank you{firstName ? `, ${firstName}` : ''}!</h2>
        <p className="thanks-dialog__lede">
          {payment.alreadyCredited
            ? 'This payment had already been credited, so nothing was charged twice.'
            : 'Your payment went through and your lesson credits are ready to use.'}
        </p>

        <dl className="thanks-dialog__facts">
          {credits > 0 && !payment.alreadyCredited && (
            <div><dt>Credits added</dt><dd>{credits} {credits === 1 ? 'class' : 'classes'}</dd></div>
          )}
          <div><dt>Credits available now</dt><dd>{payment.balance}</dd></div>
          {payment.amount ? <div><dt>Paid</dt><dd>{payment.amount}</dd></div> : null}
          {payment.reference ? <div><dt>Reference</dt><dd className="thanks-dialog__ref">{payment.reference}</dd></div> : null}
        </dl>

        <p className="thanks-dialog__note">
          PayPal emails your receipt directly. Your credits never expire, and unused
          credits can be refunded within 14 days.
        </p>

        <div className="thanks-dialog__actions">
          <button type="button" className="portal-primary-button" onClick={onBookClass}>Book your next class</button>
          <button type="button" className="portal-secondary-button" ref={closeRef} onClick={onClose}>Close</button>
        </div>
      </section>
    </div>,
    document.body,
  )
}

function StudentPaymentGateway({ account, adminPreview = false, onPaymentComplete, onBookClass }) {
  const defaultWeeklySessions = Number(account.preferredWeeklySessions || 4)
  const defaultBillingPlan = account.preferredBillingPlan || (defaultWeeklySessions >= 4 ? 'monthly' : 'weekly')
  const [billingPlan, setBillingPlan] = useState(defaultBillingPlan === 'monthly' ? 'monthly' : 'weekly')
  const initialOptions = defaultBillingPlan === 'monthly' ? MONTHLY_PACKAGE_OPTIONS : WEEKLY_SESSION_OPTIONS
  const [weeklySessions, setWeeklySessions] = useState(Math.min(MAX_CUSTOM_WEEKLY_SESSIONS, Math.max(1, initialOptions.includes(defaultWeeklySessions) ? defaultWeeklySessions : initialOptions[0])))
  const [visitorLocale, setVisitorLocale] = useState(currentVisitorLocale)
  const chinaQrAllowed = adminPreview || isChineseVisitor(visitorLocale) || isChineseVisitor({ language: '', country: account.registrationCountry })
  // Korea-only pricing: shown to Korean visitors (ko language or KR country) and to admins previewing.
  const koreaPricingAllowed = adminPreview || isKoreanVisitor(visitorLocale) || isKoreanVisitor({ language: '', country: account.registrationCountry })
  const [paymentMethod, setPaymentMethod] = useState(chinaQrAllowed ? 'chinaQr' : 'paypal')
  const [gatewayError, setGatewayError] = useState('')
  const [gatewayReady, setGatewayReady] = useState(false)
  const [checkoutAttempt, setCheckoutAttempt] = useState(0)
  const [lastPaymentMessage, setLastPaymentMessage] = useState('')
  const [thankYou, setThankYou] = useState(null)
  const paypalContainerId = `paypal-weekly-plan-${String(account.id || 'student').replace(/[^a-zA-Z0-9_-]/g, '')}`
  const sessionOptions = billingPlan === 'monthly' ? MONTHLY_PACKAGE_OPTIONS : WEEKLY_SESSION_OPTIONS
  const publishedRate = planSessionRate(billingPlan, weeklySessions)
  const creditCount = planCreditCount(billingPlan, weeklySessions)
  const weeklyTotal = planTotal(billingPlan, weeklySessions)
  const chinaTuition = creditCount * CHINA_TUITION_PER_25_MINUTES
  const chinaProcessingFee = creditCount * CHINA_PROCESSING_FEE_PER_SESSION
  const chinaTotal = chinaSessionTotal(weeklySessions, billingPlan)
  const [koreaDuration, setKoreaDuration] = useState(25)
  const koreaRate = koreaRateForDuration(koreaDuration)
  const koreaTotal = koreaSessionTotal(weeklySessions, billingPlan, koreaDuration)
  const currentCredits = typeof account.paidLessonsBalance === 'number' ? account.paidLessonsBalance : 0
  /* --- a bill raised by the school ----------------------------------
     An administrator can say "pay for 12 class sessions, $84". It lives on
     this family's cloud profile; the server reads the amount from there, so
     what is shown here and what the card is charged cannot disagree. When a
     bill is waiting, paying it is the default — choosing a package by hand
     is still one click away. */
  const openBill = activePaymentRequest(account)
  const settledBill = settledPaymentRequest(account)
  const [billChoice, setBillChoice] = useState('bill')
  // Derived, not stored: the moment the bill is paid it disappears from the
  // profile and this falls back to the normal package checkout on its own.
  const payingBill = Boolean(openBill) && billChoice === 'bill'
  // Display only. The server re-reads this from the student's cloud profile
  // when it builds the order, so editing the page changes nothing about the
  // amount actually charged.
  const studentPrice = resolveStudentPrice(account, {
    standard: SESSION_RATE_STANDARD,
    package: SESSION_RATE_PACKAGE,
    packageMin: PACKAGE_MIN_SESSIONS,
    sessions: weeklySessions,
    credits: creditCount,
    fullTotal: weeklyTotal,
  })
  const discountPercent = studentPrice.percent || 0
  const payableTotal = studentPrice.total
  const hasSpecialPrice = studentPrice.mode !== 'standard'
  // Show the rate this family actually pays. Leaving the published figure
  // here would contradict the total printed directly beneath it.
  const sessionRate = hasSpecialPrice ? studentPrice.rate : publishedRate
  const configuredPayPalClientId = import.meta.env.VITE_PAYPAL_CLIENT_ID || ''
  const paypalClientId = configuredPayPalClientId || 'sb'
  const paypalCurrency = import.meta.env.VITE_PAYPAL_CURRENCY || 'USD'
  const isPayPalTestMode = !configuredPayPalClientId || paypalClientId === 'sb' || import.meta.env.VITE_PAYPAL_ENV === 'sandbox'
  // A bill is a USD figure agreed with the school, so the China QR and Korea
  // won price lists do not apply to it: PayPal/card is the only route.
  const effectiveMethod = payingBill ? 'paypal' : paymentMethod
  const selectedMethodName = paymentMethodLabel[effectiveMethod] || 'Selected gateway'
  // Raw gateway strings are never rendered: they are translated into an
  // explanation plus the right next step. See src/paymentErrors.js.
  const paymentFailure = gatewayError ? describePaymentError(gatewayError) : null
  // Remounting the button container is what actually clears a failed PayPal
  // render, so the retry bumps a key rather than only hiding the message.
  const retryPayment = () => {
    setGatewayError('')
    setGatewayReady(false)
    setCheckoutAttempt((value) => value + 1)
  }

  useEffect(() => subscribeToVisitorLocale(setVisitorLocale), [])

  useEffect(() => {
    if (!chinaQrAllowed && paymentMethod === 'chinaQr') {
      setPaymentMethod('paypal')
    }
    if (!koreaPricingAllowed && paymentMethod === 'koreaKrw') {
      setPaymentMethod('paypal')
    }
  }, [chinaQrAllowed, koreaPricingAllowed, paymentMethod])

  useEffect(() => {
    if (!Number.isFinite(Number(weeklySessions)) || Number(weeklySessions) < 1) setWeeklySessions(1)
    if (Number(weeklySessions) > MAX_CUSTOM_WEEKLY_SESSIONS) setWeeklySessions(MAX_CUSTOM_WEEKLY_SESSIONS)
  }, [weeklySessions])

  const setCustomSessionCount = (value) => {
    const numeric = Number(value)
    if (!Number.isFinite(numeric)) return
    setWeeklySessions(Math.min(MAX_CUSTOM_WEEKLY_SESSIONS, Math.max(1, Math.round(numeric))))
    setGatewayError('')
    setLastPaymentMessage('')
  }

  const chooseBillingPlan = (nextPlan) => {
    const options = nextPlan === 'monthly' ? MONTHLY_PACKAGE_OPTIONS : WEEKLY_SESSION_OPTIONS
    setBillingPlan(nextPlan)
    setWeeklySessions((current) => Math.min(MAX_CUSTOM_WEEKLY_SESSIONS, Math.max(1, Number(current) || options[0])))
    setGatewayError('')
    setLastPaymentMessage('')
  }

  const paypalApiRequest = useCallback(async (path, body) => {
    const { data } = supabase ? await supabase.auth.getSession() : { data: null }
    const token = data?.session?.access_token
    if (!token) throw new Error('Please log in again before starting payment.')
    const response = await fetch(path, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    })
    const payload = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(payload.error || 'Payment verification failed.')
    return payload
  }, [])

  useEffect(() => {
    setGatewayReady(false)
    if (effectiveMethod !== 'paypal') return undefined
    let cancelled = false
    const scriptId = 'paypal-weekly-plan-sdk'
    const renderPayPalButtons = () => {
      if (cancelled) return
      const container = document.getElementById(paypalContainerId)
      if (!container || !window.paypal?.Buttons) return
      container.innerHTML = ''
      setGatewayError('')
      setGatewayReady(true)
      window.paypal.Buttons({
        style: {
          layout: 'vertical',
          color: 'gold',
          shape: 'rect',
          label: 'paypal',
        },
        createOrder() {
          // 'invoice' tells the server to read the agreed bill from this
          // family's profile rather than price a weekly plan.
          return paypalApiRequest('/api/paypal/create-order', { accountId: account.id, billingPlan: payingBill ? 'invoice' : billingPlan, weeklySessions })
            .then((payload) => payload.orderId)
            .catch((error) => {
              setGatewayError(error.message)
              throw error
            })
        },
        onApprove(data) {
          return paypalApiRequest('/api/paypal/capture-order', { accountId: account.id, orderId: data.orderID })
            .then((payload) => {
              const updated = updateLocalAccount(account.id, {
                paidLessonsBalance: payload.paidLessonsBalance,
                preferredWeeklySessions: payload.preferredWeeklySessions || weeklySessions,
                preferredBillingPlan: payload.preferredBillingPlan || billingPlan,
                // Carries the now-settled bill back, so the amount due
                // disappears from this screen immediately rather than after
                // the next cloud refresh.
                ...(payload.paymentRequest ? { paymentRequest: payload.paymentRequest } : {}),
                latestPayment: payload.latestPayment,
              })
              onPaymentComplete(updated)
              /* A settled payment is the funnel's last step: credits landed,
                 enrolment is real. Count-only property, no personal data. */
              track('enrollment_completed', { credits: payload.creditsAdded || 0 })
              const expectedCredits = payingBill ? (openBill?.sessions || 0) : creditCount
              const addedText = payload.alreadyCredited ? 'This payment was already credited.' : `${payload.creditsAdded || expectedCredits} booking credit${(payload.creditsAdded || expectedCredits) > 1 ? 's' : ''} added.`
              const message = `${addedText} New balance: ${payload.paidLessonsBalance}.`
              setLastPaymentMessage(message)
              setThankYou({
                credits: payload.creditsAdded || expectedCredits,
                balance: payload.paidLessonsBalance,
                amount: payload.latestPayment?.amount
                  ? `${payload.latestPayment.currency || 'USD'} ${payload.latestPayment.amount}`
                  : '',
                reference: payload.latestPayment?.orderId || payload.latestPayment?.reference || data.orderID || '',
                alreadyCredited: Boolean(payload.alreadyCredited),
              })
            })
            .catch((error) => {
              setGatewayError(error.message)
              throw error
            })
        },
        onCancel() {
          setGatewayError('Payment was cancelled before completion.')
        },
        onError(error) {
          console.error('PayPal payment error:', error)
          setGatewayError((current) => current || 'PayPal could not complete the payment. Please try again or refresh the page.')
        },
      }).render(`#${paypalContainerId}`).catch((error) => {
        console.error('PayPal render error:', error)
        if (!cancelled) setGatewayError(error.message || 'PayPal buttons could not load. Please refresh and try again.')
      })
    }

    if (window.paypal?.Buttons) {
      renderPayPalButtons()
      return () => {
        cancelled = true
        const container = document.getElementById(paypalContainerId)
        if (container) container.innerHTML = ''
      }
    }

    let script = document.getElementById(scriptId)
    const handleLoad = () => renderPayPalButtons()
    const handleError = () => {
      if (!cancelled) setGatewayError('PayPal SDK failed to load. Check your internet connection or PayPal client ID.')
    }
    if (!script) {
      script = document.createElement('script')
      script.id = scriptId
      script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(paypalClientId)}&currency=${encodeURIComponent(paypalCurrency)}&intent=capture&components=buttons&enable-funding=card`
      script.async = true
      script.addEventListener('load', handleLoad)
      script.addEventListener('error', handleError)
      document.head.appendChild(script)
    } else {
      script.addEventListener('load', handleLoad)
      script.addEventListener('error', handleError)
      if (window.paypal?.Buttons) renderPayPalButtons()
    }

    return () => {
      cancelled = true
      script?.removeEventListener('load', handleLoad)
      script?.removeEventListener('error', handleError)
      const container = document.getElementById(paypalContainerId)
      if (container) container.innerHTML = ''
    }
  }, [account.id, billingPlan, checkoutAttempt, creditCount, effectiveMethod, onPaymentComplete, openBill?.sessions, payingBill, paypalApiRequest, paypalClientId, paypalContainerId, paypalCurrency, weeklySessions])

  const methodCards = [
    { id: 'paypal', title: isPayPalTestMode ? 'PayPal Sandbox' : 'PayPal / Card Checkout', text: isPayPalTestMode ? 'Sandbox checkout is active until your live Client ID is configured.' : 'Live PayPal and debit/credit card checkout is active.', enabled: true },
    ...(chinaQrAllowed ? [{ id: 'chinaQr', title: 'AUB PayMate / WeChat Pay QR', text: adminPreview ? 'Admin preview access.' : 'China visitor payment QR.', enabled: true }] : []),
    ...(koreaPricingAllowed ? [{ id: 'koreaKrw', title: '한국 요금 · Korea pricing (KRW)', text: adminPreview ? 'Admin preview access.' : '₩15,000 / 25분 · ₩30,000 / 50분', enabled: true }] : []),
  ]

  return (
    <section className="portal-card student-payment-pro" aria-labelledby="student-payment-title">
      <div className="student-payment-pro__glow" aria-hidden="true" />
      <div className="student-payment-pro__header">
        <div className="student-payment-pro__intro">
          <span className="portal-kicker">{payingBill ? 'Payment requested by TutorPro' : 'Secure package checkout'}</span>
          <h2 id="student-payment-title">{payingBill ? 'You have an amount to pay' : 'Choose your lesson package'}</h2>
          <p>{payingBill
            ? `TutorPro has prepared a payment for ${openBill.sessions} class session${openBill.sessions === 1 ? '' : 's'}. Pay below and the credits are added to your account automatically.`
            : 'Choose flexible weekly credits or the monthly package from our pricing plan, with server-verified payments before scheduling unlocks.'}</p>
          <div className="student-payment-pro__trust-row">
            <span><ShieldCheck size={14} /> Server verified</span>
            <span><Clock3 size={14} /> 25-minute sessions</span>
            <span><CheckCircle2 size={14} /> Credits unlock scheduling</span>
          </div>
        </div>
        <div className="student-payment-pro__amount-card">
          <small style={{ color: 'rgba(255, 255, 255, 0.82)' }}>{payingBill ? 'Amount due' : effectiveMethod === 'chinaQr' && chinaQrAllowed ? 'China QR amount due' : effectiveMethod === 'koreaKrw' && koreaPricingAllowed ? '결제 금액 · Korea amount due' : 'Amount due today'}</small>
          <strong style={{ color: '#ffffff' }}>{payingBill ? formatUsd(openBill.amount) : effectiveMethod === 'chinaQr' && chinaQrAllowed ? formatRmb(chinaTotal) : effectiveMethod === 'koreaKrw' && koreaPricingAllowed ? formatKrw(koreaTotal) : formatUsd(weeklyTotal)}</strong>
          <span style={{ color: 'rgba(255, 255, 255, 0.9)' }}>{payingBill ? `${openBill.sessions} class session${openBill.sessions === 1 ? '' : 's'} · ${openBill.sessions} booking credit${openBill.sessions === 1 ? '' : 's'}` : `${billingPlan === 'monthly' ? 'Monthly package' : 'Weekly plan'} · ${creditCount} booking credit${creditCount > 1 ? 's' : ''}`}</span>
        </div>
      </div>

      <div className="student-payment-pro__layout">
        <div className="student-payment-pro__planner">
          {/* An amount the school has asked this family to pay. Shown first
              and selected by default, because a parent who has been sent a
              bill should not have to reconstruct it from a package picker. */}
          {openBill && (
            <div className="student-payment-pro__panel student-bill-panel">
              <div className="student-payment-pro__panel-heading">
                <div>
                  <small>From TutorPro</small>
                  <h3>Amount due</h3>
                </div>
                <span>{openBill.sessions} session{openBill.sessions === 1 ? '' : 's'}</span>
              </div>
              <div className="student-bill-panel__body">
                <strong className="student-bill-panel__amount">{formatUsd(openBill.amount)}</strong>
                <p>
                  <b>{openBill.sessions} class session{openBill.sessions === 1 ? '' : 's'}</b> at {formatUsd(openBill.rate)} each.
                  Paying adds <b>{openBill.sessions} booking credit{openBill.sessions === 1 ? '' : 's'}</b> to your account.
                </p>
                {openBill.note && <p className="student-bill-panel__note"><MessageSquareText size={14} /> {openBill.note}</p>}
                {openBill.createdAt && <small>Requested {new Date(openBill.createdAt).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}</small>}
              </div>
              <div className="student-bill-panel__choice" role="group" aria-label="What would you like to pay for">
                <button type="button" className={payingBill ? 'active' : ''} onClick={() => { setBillChoice('bill'); setGatewayError(''); setLastPaymentMessage('') }}>
                  Pay this amount
                </button>
                <button type="button" className={payingBill ? '' : 'active'} onClick={() => { setBillChoice('package'); setGatewayError(''); setLastPaymentMessage('') }}>
                  Choose a package myself
                </button>
              </div>
            </div>
          )}
          {settledBill && !openBill && (
            <div className="student-payment-pro__panel student-bill-panel student-bill-panel--paid">
              <div className="student-bill-panel__body">
                <strong><CheckCircle2 size={17} /> Paid — thank you</strong>
                <p>{settledBill.sessions} class session{settledBill.sessions === 1 ? '' : 's'} · {formatUsd(settledBill.amount)}{settledBill.paidAt ? ` on ${new Date(settledBill.paidAt).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}. The credits are on your account.</p>
              </div>
            </div>
          )}
          {!payingBill && (<>
          <div className="student-payment-pro__panel">
            <div className="student-payment-pro__panel-heading">
              <div>
                <small>Step 1</small>
                <h3>Choose package</h3>
              </div>
              <span>{billingPlan === 'monthly' ? 'Monthly' : 'Weekly'}</span>
            </div>
            <div className="student-payment-pro__package-grid" role="list" aria-label="Billing package options">
              <button
                type="button"
                className={`student-payment-pro__package${billingPlan === 'weekly' ? ' student-payment-pro__package--active' : ''}`}
                onClick={() => chooseBillingPlan('weekly')}
                aria-pressed={billingPlan === 'weekly'}
              >
                <small>Weekly</small>
                <strong>Flexible weekly plan</strong>
                <span>1–12 sessions/week · auto-calculated</span>
              </button>
              <button
                type="button"
                className={`student-payment-pro__package${billingPlan === 'monthly' ? ' student-payment-pro__package--active' : ''}`}
                onClick={() => chooseBillingPlan('monthly')}
                aria-pressed={billingPlan === 'monthly'}
              >
                <small>Package</small>
                <strong>Monthly package</strong>
                <span>1–12 sessions/week · monthly total calculated</span>
              </button>
            </div>

            <div className="student-payment-pro__panel-heading student-payment-pro__panel-heading--sub">
              <div>
                <small>{billingPlan === 'monthly' ? 'Monthly package sessions' : 'Weekly sessions'}</small>
                <h3>{billingPlan === 'monthly' ? 'Select your weekly rhythm' : 'Select weekly credits'}</h3>
              </div>
              <span>{weeklySessions} / week</span>
            </div>
            <div className="student-payment-pro__session-grid" role="list" aria-label="Session options">
              {sessionOptions.map((sessions) => {
                const selected = sessions === weeklySessions
                const credits = planCreditCount(billingPlan, sessions)
                return (
                  <button
                    key={`${billingPlan}-${sessions}`}
                    type="button"
                    className={`student-payment-pro__session${selected ? ' student-payment-pro__session--active' : ''}`}
                    onClick={() => { setWeeklySessions(sessions); setGatewayError(''); setLastPaymentMessage('') }}
                    aria-pressed={selected}
                  >
                    <strong>{sessions}</strong>
                    <span>session{sessions > 1 ? 's' : ''} / week</span>
                    <small>{formatUsd(planTotal(billingPlan, sessions))} · {credits} credit{credits > 1 ? 's' : ''}</small>
                    {billingPlan === 'monthly' && <em>4-week monthly billing</em>}
                  </button>
                )
              })}
            </div>
            <div className="student-payment-pro__custom-session-input">
              <label>
                <span>Type exact sessions per week</span>
                <input type="number" min="1" max={MAX_CUSTOM_WEEKLY_SESSIONS} value={weeklySessions} onChange={(event) => setCustomSessionCount(event.target.value)} />
              </label>
              <p>{billingPlan === 'monthly' ? `${creditCount} total monthly credits · 4-week billing` : `${creditCount} weekly credit${creditCount > 1 ? 's' : ''}`} · {formatUsd(sessionRate)} per class · Total {formatUsd(payableTotal)}</p>
            </div>
          </div>

          <div className="student-payment-pro__panel student-payment-pro__summary-panel">
            <div className="student-payment-pro__panel-heading">
              <div>
                <small>Step 2</small>
                <h3>Review summary</h3>
              </div>
            </div>
            <div className="student-payment-pro__summary-list">
              <div><span>Current booking credits</span><strong>{currentCredits}</strong></div>
              <div><span>Credits after verified payment</span><strong>{currentCredits + creditCount}</strong></div>
              {paymentMethod === 'chinaQr' && chinaQrAllowed ? (
                <>
                  <div><span>Tuition</span><strong>{formatRmb(chinaTuition)}</strong></div>
                  <div><span>Processing fee</span><strong>{formatRmb(chinaProcessingFee)}</strong></div>
                  <div className="student-payment-pro__summary-total"><span>Total QR payment</span><strong>{formatRmb(chinaTotal)}</strong></div>
                </>
              ) : paymentMethod === 'koreaKrw' && koreaPricingAllowed ? (
                <>
                  <div className="korea-duration-row">
                    <span>수업 시간 · Lesson length</span>
                    <div className="korea-duration-toggle" role="group" aria-label="Choose lesson length">
                      <button type="button" className={koreaDuration === 25 ? 'active' : ''} onClick={() => setKoreaDuration(25)}>25분 · ₩15,000</button>
                      <button type="button" className={koreaDuration === 50 ? 'active' : ''} onClick={() => setKoreaDuration(50)}>50분 · ₩30,000</button>
                    </div>
                  </div>
                  <div><span>Package</span><strong>{billingPlan === 'monthly' ? 'Monthly package' : 'Weekly plan'}</strong></div>
                  <div><span>수업당 요금 · Per class</span><strong>{formatKrw(koreaRate)} / {koreaDuration}min</strong></div>
                  <div><span>Credits included</span><strong>{creditCount}</strong></div>
                  <div className="student-payment-pro__summary-total"><span>총 결제 금액 · Total</span><strong>{formatKrw(koreaTotal)}</strong></div>
                </>
              ) : (
                <>
                  <div><span>Package</span><strong>{billingPlan === 'monthly' ? 'Monthly package' : 'Weekly plan'}</strong></div>
                  <div><span>Rate</span><strong>{formatUsd(sessionRate)} / class{localPriceHint(sessionRate, account.registrationCountry) && <em className="price-local-hint">{localPriceHint(sessionRate, account.registrationCountry)}</em>}</strong></div>
                  <div><span>Credits included</span><strong>{creditCount}</strong></div>
                  {hasSpecialPrice && studentPrice.saving > 0 && (
                    <div className="student-payment-pro__summary-discount">
                      <span>{studentPrice.mode === 'percent' ? `Your discount (${discountPercent}% off)` : 'Your agreed rate'}</span>
                      <strong>−{formatUsd(studentPrice.saving)}</strong>
                    </div>
                  )}
                  <div className="student-payment-pro__summary-total">
                    <span>Total PayPal payment</span>
                    <strong>
                      {hasSpecialPrice && studentPrice.saving > 0 && <s className="student-payment-pro__was">{formatUsd(weeklyTotal)}</s>}
                      {formatUsd(payableTotal)}
                      {localPriceHint(payableTotal, account.registrationCountry) && <em className="price-local-hint">{localPriceHint(payableTotal, account.registrationCountry)}</em>}
                    </strong>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="student-payment-pro__panel">
            <div className="student-payment-pro__panel-heading">
              <div>
                <small>Step 3</small>
                <h3>Choose payment method</h3>
              </div>
            </div>
            <div className="student-payment-pro__method-grid">
              {methodCards.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  className={`student-payment-pro__method${paymentMethod === method.id ? ' student-payment-pro__method--active' : ''}`}
                  onClick={() => { setPaymentMethod(method.id); setGatewayError(''); setLastPaymentMessage('') }}
                >
                  <span className="student-payment-pro__method-icon">{method.id === 'paypal' ? 'P' : 'QR'}</span>
                  <span>
                    <strong>{method.title}</strong>
                    <small>{method.text}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
          </>)}

          {payingBill && (
            <div className="student-payment-pro__panel student-payment-pro__summary-panel">
              <div className="student-payment-pro__panel-heading"><div><small>Summary</small><h3>What you get</h3></div></div>
              <div className="student-payment-pro__summary-list">
                <div><span>Current booking credits</span><strong>{currentCredits}</strong></div>
                <div><span>Credits after this payment</span><strong>{currentCredits + openBill.sessions}</strong></div>
                <div><span>Price per session</span><strong>{formatUsd(openBill.rate)}</strong></div>
                <div className="student-payment-pro__summary-total">
                  <span>Total to pay</span>
                  <strong>
                    {formatUsd(openBill.amount)}
                    {localPriceHint(openBill.amount, account.registrationCountry) && <em className="price-local-hint">{localPriceHint(openBill.amount, account.registrationCountry)}</em>}
                  </strong>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="student-payment-pro__checkout">
          {effectiveMethod === 'paypal' ? (
            <div className="student-payment-pro__checkout-card student-payment-pro__paypal-card">
              <div className="student-payment-pro__checkout-heading">
                <div>
                  <small>Secure checkout</small>
                  <h3>{isPayPalTestMode ? 'Pay with PayPal Sandbox' : 'Pay with PayPal or card'}</h3>
                </div>
                <span className={isPayPalTestMode ? 'student-payment-pro__badge student-payment-pro__badge--warn' : 'student-payment-pro__badge student-payment-pro__badge--live'}>{isPayPalTestMode ? 'TEST MODE' : 'LIVE PAYPAL'}</span>
              </div>
              <div className="student-payment-pro__secure-note">
                <ShieldCheck size={16} /> PayPal confirms payment on the server before credits are added.
              </div>
              <div id={paypalContainerId} className="student-payment-pro__paypal-buttons" />
              {!gatewayReady && !gatewayError && <p className="student-payment-pro__loading">Loading secure PayPal checkout…</p>}
              <ul className="student-payment-pro__micro-list">
                <li>Debit/credit card availability depends on PayPal and the buyer’s country.</li>
                <li>Successful payment adds the package credits shown in the summary.</li>
              </ul>
            </div>
          ) : (
            <div className="student-payment-pro__checkout-card student-payment-pro__qr-card">
              <div className="student-payment-pro__checkout-heading">
                <div>
                  <small>China QR payment</small>
                  <h3>{selectedMethodName}</h3>
                </div>
                <span className="student-payment-pro__badge student-payment-pro__badge--manual">Admin verified</span>
              </div>
              <div className="student-payment-pro__qr-layout">
                <div className="student-payment-pro__qr-frame">
                  <img src={assetUrl('assets/aub-wechat-pay-qr.jpg')} alt="TutorPro AUB PayMate and WeChat Pay QR code" />
                </div>
                <div className="student-payment-pro__qr-details">
                  <p>For China visitors only. Scan this QR with AUB PayMate or WeChat Pay and pay the exact amount below.</p>
                  <div className="student-payment-pro__summary-list student-payment-pro__qr-breakdown">
                    <div><span>Package</span><strong>{billingPlan === 'monthly' ? 'Monthly package' : 'Weekly plan'}</strong></div>
                    <div><span>Sessions</span><strong>{creditCount} × 25 minutes</strong></div>
                    <div><span>Tuition</span><strong>RMB25 / 25 minutes</strong></div>
                    <div><span>Processing fee</span><strong>RMB5 / session</strong></div>
                    <div className="student-payment-pro__summary-total"><span>Total to pay</span><strong>{formatRmb(chinaTotal)}</strong></div>
                    <div><span>Merchant ID</span><strong>108382</strong></div>
                  </div>
                  <p className="student-payment-pro__manual-warning">After paying, send your receipt to admin support. Credits are added only after admin verification.</p>
                  {adminPreview && <p className="student-payment-pro__admin-note">Admin preview: China QR is visible because you opened the student dashboard from admin access.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="student-payment-pro__footer-notes">
        <span>USD pricing: $8 per 25-minute class for 1–3 classes a week. Monthly package is 3–7 classes/week billed for 4 weeks: 3/week at $8 per class, 4–7/week at $8 per class (same flat rate on every plan). A 50-minute class is double.</span>
        {chinaQrAllowed && <span>China QR rule: RMB25 per 25 minutes plus RMB5 processing fee per selected session. Hidden outside China except for admin preview.</span>}
        <span>{isPayPalTestMode ? 'PayPal is currently in sandbox mode. Add your live PayPal Client ID in Vercel to accept real payments.' : 'PayPal live checkout is active. Successful payments are verified on the server before booking credits are added.'}</span>
      </div>
      {paymentFailure && (
        <div className="student-payment-pro__failure" role="alert">
          <div className="student-payment-pro__failure-head">
            <AlertTriangle size={18} />
            <div>
              <strong>{paymentFailure.title}</strong>
              <p>{paymentFailure.message}</p>
            </div>
          </div>

          {/* Only offer a retry when retrying can actually succeed. */}
          {paymentFailure.canRetry && (
            <button type="button" className="portal-secondary-button student-payment-pro__retry" onClick={retryPayment}>
              Try again
            </button>
          )}

          {/* A merchant-side failure is ours, so hand the parent a human. */}
          {paymentFailure.showContact && (
            <ContactFallback
              compact
              message="You can still book — message us and we will take your booking and payment directly."
              details={{ parentName: account.parentName || '', childName: account.child?.name || '', email: account.email || account.loginId || '' }}
            />
          )}

          {/* Never shown to parents: the sentence the owner needs to fix it. */}
          {adminPreview && paymentFailure.adminHint && (
            <p className="student-payment-pro__admin-note student-payment-pro__admin-fix">
              <ShieldCheck size={15} /> <span><strong>Admin only:</strong> {paymentFailure.adminHint}</span>
            </p>
          )}
        </div>
      )}
      {lastPaymentMessage && <div className="portal-success student-payment-pro__message" role="status"><CheckCircle2 size={16} /> {lastPaymentMessage}</div>}
      <PaymentThankYouDialog
        payment={thankYou}
        parentName={account.parentName}
        onClose={() => setThankYou(null)}
        onBookClass={() => { setThankYou(null); onBookClass?.() }}
      />
    </section>
  )
}

export function StudentDashboard({ account: initialAccount, onAccountChange, onHome, onLogout, adminPreview = false, initialLearnerId = '' }) {
  const [active, setActive] = useHashSection('student', 'overview', !adminPreview, STUDENT_SECTIONS)
  const [account, setAccount] = useState(initialAccount)
  const [activeLearnerId, setActiveLearnerId] = useState(initialLearnerId || initialAccount.children?.[0]?.id || initialAccount.child?.id || '')
  const [showAddStudent, setShowAddStudent] = useState(false)
  const [bookingVersion, setBookingVersion] = useState(0)
  const [lessonsWeek, setLessonsWeek] = useState(0)
  const [mediaVersion, setMediaVersion] = useState(0)
  const [mediaError, setMediaError] = useState('')
  const [ratingBooking, setRatingBooking] = useState(null)
  const [classroomBooking, setClassroomBooking] = useState(null)
  const [managedBooking, setManagedBooking] = useState(null)
  const [profileSaved, setProfileSaved] = useState(false)
  const [directChatUser, setDirectChatUser] = useState(null)
  /* The admin conversation is the same support thread as before, now opened
     as a docked panel instead of filling the page. */
  const [supportDockOpen, setSupportDockOpen] = useState(false)
  const [supportLocale, setSupportLocale] = useState(currentVisitorLocale)
  const learners = (account.children?.length ? account.children : [account.child]).filter(Boolean)
  const hasLearnerProfile = learners.length > 0
  const learner = learners.find((item) => item.id === activeLearnerId) || learners[0] || {
    id: 'profile-setup',
    name: 'New Student',
    year: 'Not selected',
    curriculum: 'Not selected',
    goal: 'Speaking with confidence',
    frequency: '1–2 weekly',
    accessStatus: 'active',
    progress: 0,
    streak: 0,
    lessonsCompleted: 0,
    achievements: [],
  }
  const [profile, setProfile] = useState({ goal: learner.goal, frequency: learner.frequency })
  const allBookings = getBookings({ studentId: account.id })
  const bookings = hasLearnerProfile
    ? allBookings.filter((booking) => booking.learnerId ? booking.learnerId === learner.id : learner.id === learners[0]?.id)
    : []
  const upcoming = bookings.find((booking) => booking.date >= today() && ['pending', 'confirmed', 'ongoing'].includes(booking.status))
  const completed = bookings.filter((booking) => booking.status === 'completed').length
  const pendingCount = bookings.filter((booking) => booking.status === 'pending').length
  const parentChinaSupport = isChineseVisitor(supportLocale) || isChineseVisitor({ language: '', country: account.registrationCountry })
  /*
   * Everyone this family can message: the administrator, plus every teacher
   * who has ever taught one of their children. Built from every booking on
   * the account, not just the selected child's, because the parent is one
   * person writing to one teacher.
   */
  const chatPeople = (() => {
    const list = [{
      id: 'tutorpro-admin',
      key: 'tutorpro-admin',
      kind: 'support',
      name: 'TutorPro Admin',
      subtitle: 'Registration, schedules, payments · English & 中文',
    }]
    const seen = new Set()
    const add = (id, name, subtitle) => {
      if (!id || seen.has(id)) return
      seen.add(id)
      list.push({ id, key: id, kind: 'person', name, subtitle })
    }

    /*
     * Teachers are deliberately not listed. A parent messages the
     * administrator, who speaks to the teacher - the school does not want
     * private staff-to-family threads it cannot see. One constant turns
     * this back on: DIRECT_PARENT_TEACHER_CHAT.
     */
    if (DIRECT_PARENT_TEACHER_CHAT) {
      allBookings.forEach((booking) => {
        add(booking.teacherId, booking.teacherName || 'Teacher', 'Your child’s teacher · lessons, homework, progress')
      })
      learners.forEach((child) => {
        if (!child?.assignedTeacherId) return
        const teacher = getAccountById(child.assignedTeacherId)
        add(child.assignedTeacherId, teacher?.fullName || 'Your teacher', `${child.name}’s teacher`)
      })
      listDirectConversations(account.id).forEach((conversation) => {
        add(conversation.withId, conversation.withName || 'Teacher', 'Existing conversation')
      })
    }

    return list
  })()
  const studentSyncCallbacks = useRef({ onAccountChange, onLogout })
  void bookingVersion

  useEffect(() => subscribeToVisitorLocale(setSupportLocale), [])

  useEffect(() => {
    studentSyncCallbacks.current = { onAccountChange, onLogout }
  }, [onAccountChange, onLogout])

  useEffect(() => {
    const synchronize = () => {
      const latest = getAccountById(initialAccount.id)
      if (!latest) {
        studentSyncCallbacks.current.onLogout()
        return
      }
      const currentLearner = latest.children?.find((item) => item.id === activeLearnerId) || latest.child
      const currentStillExists = latest.children?.some((item) => item.id === activeLearnerId)
      setAccount(latest)
      studentSyncCallbacks.current.onAccountChange(latest)
      if (currentLearner?.goalManagedByAdmin) {
        setProfile((value) => ({ ...value, goal: currentLearner.goal }))
      }
      if (!currentStillExists && latest.children?.[0]) {
        const nextLearner = latest.children[0]
        setActiveLearnerId(nextLearner.id)
        setProfile({ goal: nextLearner.goal, frequency: nextLearner.frequency })
      }
    }
    window.addEventListener('storage', synchronize)
    window.addEventListener('tutorpro:data-change', synchronize)
    window.addEventListener('focus', synchronize)
    const interval = window.setInterval(synchronize, 3000)
    return () => {
      window.removeEventListener('storage', synchronize)
      window.removeEventListener('tutorpro:data-change', synchronize)
      window.removeEventListener('focus', synchronize)
      window.clearInterval(interval)
    }
  }, [initialAccount.id, activeLearnerId])

  useEffect(() => {
    if (!cloudSyncEnabled()) return undefined
    let active = true
    const synchronizeCloud = async () => {
      try {
        await syncPendingCloudProfile(initialAccount.id).catch(() => null)
        /*
         * EGRESS: `get_public_teachers` was the largest single response on the
         * site (measured 85 KB across 26 calls in one idle minute here) and it
         * was being refetched on every sync tick. The teacher directory only
         * changes when an admin approves or hides a teacher, and App.jsx
         * already loads it and keeps it live over Realtime. Refetching it on
         * the student's sync loop was pure duplication, so it is dropped from
         * the recurring path and fetched once when this dashboard mounts.
         */
        const [profiles, sharedBookings] = await Promise.all([fetchCloudProfiles(), fetchCloudBookings()])
        if (active) {
          mergeCloudAccounts(profiles)
          mergeCloudBookings(sharedBookings)
        }
      } catch {
        // The local profile remains usable while cloud connectivity recovers.
      }
    }
    /*
     * EGRESS: this used to re-download every profile, the whole public teacher
     * directory and every booking every 3 seconds, on top of two Realtime
     * subscriptions already delivering the same changes instantly. Measured at
     * 72 requests / 85 KB per idle minute. The scheduler skips hidden tabs and
     * collapses bursts; the interval is now a slow backstop, not the main
     * channel. Realtime is untouched, so cross-device sync is unaffected.
     */
    const scheduledSync = createCloudSyncScheduler(synchronizeCloud)
    synchronizeCloud()
    /*
     * The teacher directory is needed to book a class, so it is still loaded —
     * exactly once, when the dashboard opens, instead of on every sync tick.
     * Realtime keeps it current from there.
     */
    fetchPublicTeachers().then((teachers) => { if (active && teachers.length) mergeCloudAccounts(teachers) }).catch(() => {})
    const unsubscribeProfiles = subscribeToCloudProfiles(scheduledSync)
    const unsubscribeBookings = subscribeToCloudBookings(scheduledSync)
    const interval = window.setInterval(scheduledSync, CLOUD_SYNC_INTERVAL_MS)
    return () => {
      active = false
      scheduledSync.dispose()
      unsubscribeProfiles()
      unsubscribeBookings()
      window.clearInterval(interval)
    }
  }, [initialAccount.id])

  const chooseLearner = (learnerId) => {
    const nextLearner = learners.find((item) => item.id === learnerId)
    if (!nextLearner) return
    setActiveLearnerId(learnerId)
    setProfile({ goal: nextLearner.goal, frequency: nextLearner.frequency })
    setMediaError('')
  }

  const finishAddingStudent = (updatedAccount, learnerId) => {
    const nextLearner = updatedAccount.children.find((item) => item.id === learnerId)
    setAccount(updatedAccount)
    onAccountChange(updatedAccount)
    setShowAddStudent(false)
    setActiveLearnerId(learnerId)
    if (nextLearner) setProfile({ goal: nextLearner.goal, frequency: nextLearner.frequency })
  }

  const uploadStudentPhoto = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setMediaError('')
    try {
      const media = await saveProfileMedia(`${account.id}-${learner.id}`, 'avatar', file)
      if (media.dataUrl) {
        const updated = updateStudentProfile(account.id, { profilePhotoUrl: media.sharedDataUrl || media.dataUrl }, learner.id)
        setAccount(updated)
        onAccountChange(updated)
        /* Same omission as the teacher upload: without this the child's
           photo stays on the family's own device and the administrator
           keeps seeing a grey initial. */
        if (cloudSyncEnabled()) {
          try {
            await withTimeout(updateCloudProfile(updated), 10000, 'Supabase did not confirm the photo upload in time.')
          } catch (syncError) {
            setMediaError(`Saved on this device, but not shared yet: ${syncError.message}`)
          }
        }
      }
      setMediaVersion((value) => value + 1)
    } catch (uploadError) {
      setMediaError(uploadError.message)
    }
    event.target.value = ''
  }

  const saveProfile = () => {
    const updated = updateStudentProfile(account.id, { frequency: profile.frequency }, learner.id)
    setAccount(updated)
    onAccountChange(updated)
    setProfileSaved(true)
    window.setTimeout(() => setProfileSaved(false), 2200)
  }

  const cancel = (bookingId) => {
    const updated = updateBooking(bookingId, { status: 'cancelled' })
    syncBookingNow(updated)
      .then(() => notifyBookingParticipants(updated, 'cancelled'))
      .catch(() => {})
    setBookingVersion((value) => value + 1)
  }

  const completeStudentPayment = useCallback((updatedAccount) => {
    setAccount(updatedAccount)
    onAccountChange(updatedAccount)
    setBookingVersion((value) => value + 1)
  }, [onAccountChange])

  /**
   * Bank a completed Adventure world into the rewards profile that already
   * drives levels, badges and the parent report. The Adventure deliberately
   * does not keep its own separate score: one XP total, one place to look.
   */
  const earnAdventureReward = ({ xp = 0, stars = 0, world = '' }) => {
    const latestAccount = getAccountById(account.id)
    const latestLearner = latestAccount.children.find((item) => item.id === learner.id) || latestAccount.child
    let profile = addReward(getRewardProfile(latestLearner), { xp, stars, coins: Math.round(xp / 2) },
      `English Adventure: ${world}`)
    // The existing "game-starter" badge is exactly this achievement, so it is
    // reused rather than adding a near-duplicate.
    profile = addBadge(profile, 'game-starter')
    const updated = updateStudentProfile(account.id, {
      rewardProfile: profile,
      gameStars: (latestLearner.gameStars || 0) + stars,
    }, learner.id)
    setAccount(updated)
    onAccountChange(updated)
  }

  const earnGameStars = (stars) => {
    const latestAccount = getAccountById(account.id)
    const latestLearner = latestAccount.children.find((item) => item.id === learner.id) || latestAccount.child
    const nextTotal = (latestLearner.gameStars || 0) + stars
    const achievements = nextTotal >= 10 ? [...new Set([...(latestLearner.achievements || []), 'Game champion'])] : latestLearner.achievements
    const updated = updateStudentProfile(account.id, { gameStars: nextTotal, achievements }, learner.id)
    setAccount(updated)
    onAccountChange(updated)
  }

  // Completed classes this family has not reviewed yet. Shown as a badge so a
  // parent does not have to go looking for something to rate.
  const unratedCount = bookings.filter((booking) => booking.status === 'completed' && !booking.studentRating?.score).length

  const nav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'book', label: 'Book a class', icon: CalendarPlus },
    { id: 'lessons', label: 'My lessons', icon: CalendarDays, badge: pendingCount },
    { id: 'my-teachers', label: 'My teachers', icon: Star, badge: unratedCount },
    { id: 'rules', label: 'Class rules', icon: ShieldCheck },
    { id: 'curriculum', label: 'Curriculum Framework', icon: BookOpen },
    { id: 'adventure', label: 'English Adventure', icon: Sparkles },
    { id: 'games', label: 'English games', icon: Gamepad2 },
    { id: 'referrals', label: 'Referrals', icon: Award },
    { id: 'homework', label: 'Homework', icon: BookOpen },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'rewards', label: 'Rewards', icon: Award },
    { id: 'ai-report', label: 'AI report', icon: Bot },
    { id: 'support', label: 'Messages', icon: MessageSquareText },
    { id: 'profile', label: 'My profile', icon: UserRound },
  ]

  if (!hasLearnerProfile) {
    return (
      <PortalShell account={account} role="student" active="profile" onActive={() => {}} onHome={onHome} onLogout={onLogout} navItems={[{ id: 'profile', label: 'Profile setup', icon: UserRound }]} adminPreview={adminPreview}>
        <div className="portal-view incomplete-profile-view"><section className="portal-card incomplete-profile-card"><span><GraduationCap size={31} /></span><small>Profile setup required</small><h1>Finish this student registration</h1><p>The account is connected, but its learner details are incomplete. Add the student name, school year, curriculum and learning goal to open the dashboard.</p><button className="portal-primary-button" onClick={() => setShowAddStudent(true)}><Plus size={17} /> Add student profile</button></section>{showAddStudent && <AddStudentDialog account={account} onClose={() => setShowAddStudent(false)} onAdded={finishAddingStudent} />}</div>
      </PortalShell>
    )
  }

  if (CLASSROOM_ENABLED && !classroomRegionNotice() && classroomBooking && OnlineClassroom) return <Suspense fallback={<ClassroomBootFallback />}><OnlineClassroom booking={classroomBooking} account={account} onExit={() => setClassroomBooking(null)} /></Suspense>

  return (
    <PortalShell account={account} role="student" active={active} onActive={setActive} onHome={onHome} onLogout={onLogout} navItems={nav} adminPreview={adminPreview} mediaVersion={mediaVersion}>
      <SyncHealthBanner account={account} />
      <div className="family-student-switcher">
        <div><span>Learning as</span>{learners.map((item) => <button className={item.id === learner.id ? 'active' : ''} key={item.id} onClick={() => chooseLearner(item.id)}><ProfilePhoto accountId={`${account.id}-${item.id}`} name={item.name} refreshKey={mediaVersion} className="learner-tab-photo" /><span>{item.name}<small className={account.status === 'suspended' || item.accessStatus === 'suspended' ? 'access-mini access-mini--suspended' : 'access-mini access-mini--active'}>{account.status === 'suspended' || item.accessStatus === 'suspended' ? 'suspended' : 'active'}</small></span></button>)}</div>
        {learners.length < 3 && <button className="add-student-button" onClick={() => setShowAddStudent(true)}><Plus size={15} /> Add student <small>{learners.length}/3</small></button>}
      </div>
      {active === 'overview' && (
        <div className="portal-view">
          <AnnouncementBanner account={account} />
          {/* Shown for the first 14 days after registering. Registration used
              to end in silence, with the contact details only on the public
              site — exactly where a new parent does not think to look. */}
          <WelcomeMessage account={account} learnerName={learner.name} onBook={() => setActive('book')} />
          {/*
            * A family with no reachable email cannot reset their own
            * password - and will only discover that on the day they are
            * locked out. Burying the fix on the profile page means they
            * find it after they need it, so it sits on the first screen
            * until it is dealt with, and disappears the moment it is.
            */}
          {!recoveryStateFor(account).reachableAt && (
            <RecoveryEmailCard
              account={account}
              onSaved={(stored) => {
                const updated = updateLocalAccount(account.id, { recoveryEmail: stored })
                if (updated) { setAccount(updated); onAccountChange(updated) }
              }}
            />
          )}
          <section className="student-welcome">
            <div>
              <span className="portal-kicker">Welcome back, {firstName(account)}</span>
              <h1>{learner.name} is building something brilliant.</h1>
              <p>Every lesson is another step toward confident, clear English.</p>
              <button className="portal-primary-button" onClick={() => setActive('book')}>Book the next class <ArrowRight size={17} /></button>
            </div>
            <div className="student-welcome__profile">
              <div className="progress-ring" style={{ '--progress': `${learner.progress || 18}%` }}><span><strong>{learner.progress || 18}%</strong><small>term goal</small></span></div>
              <div><span>Current pathway</span><strong>{learner.curriculum} · {learner.year}</strong><small>{learner.level || 'Building foundations'}</small></div>
            </div>
            <img src={assetUrl('assets/tutorpro-panda-logo.webp')} alt="TutorPro Online English panda mascot" />
          </section>

          <StudentPaymentGateway account={account} adminPreview={adminPreview} onPaymentComplete={completeStudentPayment} onBookClass={() => setActive('book')} />

          <div className="portal-stat-grid">
            <article><span className="stat-icon stat-icon--orange"><BookOpen size={21} /></span><div><small>Lessons completed</small><strong>{learner.lessonsCompleted || completed}</strong><em>Keep going!</em></div></article>
            <article><span className="stat-icon stat-icon--blue"><TrendingUp size={21} /></span><div><small>Learning progress</small><strong>{learner.progress || 18}%</strong><em>On the rise</em></div></article>
            <article><span className="stat-icon stat-icon--gold"><Flame size={21} /></span><div><small>Learning streak</small><strong>{learner.streak || 0} days</strong><em>Personal best</em></div></article>
            <article><span className="stat-icon stat-icon--green"><Gamepad2 size={21} /></span><div><small>Game stars</small><strong>{learner.gameStars || 0}</strong><em>Learn through play</em></div></article>
          </div>

          <div className="student-overview-grid">
            <section className="portal-card">
              <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Coming up</span><h2>Next lesson</h2></div><button className="portal-text-button" onClick={() => setActive('lessons')}>All lessons <ChevronRight size={15} /></button></div>
              {upcoming ? <BookingCard booking={upcoming} showTeacher onEnterClassroom={setClassroomBooking} onManageBooking={setManagedBooking} onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined} /> : <EmptyState title="No lesson booked yet" text="Choose a time that works for your family and start with a focused first class." action={() => setActive('book')} actionLabel="Book a class" />}
            </section>
            <section className="portal-card learning-focus-card">
              <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Personalised path</span><h2>Learning focus</h2></div><span className="portal-card__icon"><Sparkles size={21} /></span></div>
              <div className="focus-visual"><span><TargetIcon /></span><div><small>Main goal</small><strong>{learner.goal}</strong></div></div>
              <div className="focus-progress"><div><span>Foundation</span><strong>{learner.progress || 18}%</strong></div><i><span style={{ width: `${learner.progress || 18}%` }} /></i></div>
              <p>Your next lessons will balance curriculum skills with this personal goal.</p>
            </section>
          </div>
        </div>
      )}

      {/* An administrator who opens a family's dashboard and books from here
          is still an administrator: they get the Trial/Regular choice and the
          booking is confirmed straight away, exactly as on Admin → All
          bookings. Without `adminBooking` this screen silently behaved like a
          parent, which is why the class-type choice appeared to be missing.
          `useCredits` keeps the family's paid credits being spent, because
          that is what has always happened on this screen. */}
      {active === 'book' && <BookLessonPanel account={account} learner={learner} adminBooking={adminPreview} useCredits onBooked={() => { const refreshed = getAccountById(account.id); if (refreshed) { setAccount(refreshed); onAccountChange(refreshed) } setBookingVersion((value) => value + 1) }} />}

      {active === 'my-teachers' && (
        <ParentTeacherReviews
          account={account}
          mediaVersion={mediaVersion}
          version={bookingVersion}
          onRateBooking={setRatingBooking}
          onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined}
        />
      )}

      {active === 'lessons' && (
        <div className="portal-view">
          <div className="portal-page-heading"><div><span className="portal-kicker">Your schedule</span><h1>My lessons</h1><p>A 24-hour weekly calendar with every lesson placed in its 30-minute time slot.</p></div><button className="portal-primary-button" onClick={() => setActive('book')}><CalendarPlus size={17} /> Book a class</button></div>
          <section className="portal-card student-schedule-card">
            <ScheduleCalendar weekOffset={lessonsWeek} onWeekOffset={setLessonsWeek} bookings={bookings} onBookingOpen={setManagedBooking} />
          </section>
          <section className="portal-card lessons-list-card schedule-list-below">
            <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">All requests</span><h2>Lesson details</h2></div></div>
            {bookings.length ? bookings.map((booking) => <BookingCard key={booking.id} booking={booking} showTeacher onEnterClassroom={setClassroomBooking} onManageBooking={setManagedBooking} onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined} actions={['pending', 'confirmed'].includes(booking.status) ? <button className="portal-danger-link" onClick={() => cancel(booking.id)}>Cancel</button> : booking.status === 'completed' && !booking.studentRating ? <button className="rate-class-button" onClick={() => setRatingBooking(booking)}><Star size={14} /> Rate class</button> : booking.studentRating ? <span className="rated-class-label"><Star size={13} fill="currentColor" /> {booking.studentRating.score}/5</span> : null} />) : <EmptyState title="Your lesson list is ready" text="Once you request a class, all updates will appear here." action={() => setActive('book')} actionLabel="Book the first class" />}
          </section>
        </div>
      )}

      {active === 'adventure' && (
        <Suspense fallback={<div className="game-loading"><i /><strong>Opening the English Adventure…</strong><span>Loading {learner.name}'s worlds</span></div>}>
          <EnglishAdventure
            key={learner.id}
            learner={learner}
            totalXp={getRewardProfile(learner).xp}
            onEarn={earnAdventureReward}
          />
        </Suspense>
      )}

      {active === 'games' && <Suspense fallback={<div className="game-loading"><i /><strong>Launching 3D English Game Zone…</strong><span>Preparing the world for {learner.name}</span></div>}><StudentGames key={learner.id} learner={learner} onEarnStars={earnGameStars} /></Suspense>}

      {active === 'referrals' && <ReferralDashboardPanel account={account} role="parent" onAccountChange={(updated) => { setAccount(updated); onAccountChange(updated) }} />}

      {active === 'homework' && <StudentHomeworkPanel account={account} learner={learner} onAccountChange={(updated) => { setAccount(updated); onAccountChange(updated) }} />}

      {active === 'library' && <DigitalLibraryPanel account={account} learner={learner} role="student" />}

      {active === 'rewards' && <StudentRewardsPanel account={account} learner={learner} onAccountChange={(updated) => { setAccount(updated); onAccountChange(updated) }} />}

      {active === 'ai-report' && <StudentAiReportPanel account={account} learner={learner} onOpenLibrary={() => setActive('library')} />}

      {active === 'rules' && <StudentRulesPanel />}
      {active === 'curriculum' && (
        <div className="portal-view">
          <div className="portal-page-heading">
            <div>
              <span className="portal-kicker">TutorPro Syllabus</span>
              <h1>Structured English Curriculum Framework</h1>
              <p>Explore your child's learning milestones, international alignments, and targeted educational standards.</p>
            </div>
          </div>
          
          {/* Scrollable table framework container inside a portal-card with HIGH LEGIBILITY light theme colors */}
          <section className="portal-card" style={{ padding: '0', overflow: 'hidden', border: '1px solid #ddd6e7' }}>
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
              <table style={{ width: '100%', minWidth: '1000px', borderCollapse: 'collapse', textAlign: 'center', background: '#fff' }}>
                <thead>
                  <tr style={{ background: 'rgba(112, 72, 223, 0.08)', borderBottom: '2px solid rgba(112, 72, 223, 0.15)' }}>
                    <th style={{ padding: '14px', color: '#7048df', fontSize: '1.015rem', fontWeight: 'bold', width: '150px' }}>Age</th>
                    {Array.from({ length: 12 }).map((_, i) => (
                      <th key={i} style={{ padding: '14px', color: '#321568', fontSize: '1.015rem', fontWeight: '900', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>Lv.{i}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid rgba(112, 72, 223, 0.1)' }}>
                    <td style={{ padding: '14px', color: '#321568', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(112, 72, 223, 0.02)' }}>Grade level</td>
                    {['K1', 'K2', 'K3', 'Pre-school', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8'].map((g, idx) => (
                      <td key={idx} style={{ padding: '14px', color: '#463650', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>{g}</td>
                    ))}
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(112, 72, 223, 0.1)' }}>
                    <td style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(112, 72, 223, 0.02)' }}>CEFR Level</td>
                    <td colSpan={3} style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold' }}>pre-A1</td>
                    <td colSpan={3} style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>A1</td>
                    <td colSpan={2} style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>A2</td>
                    <td style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>A2+</td>
                    <td colSpan={2} style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>B1</td>
                    <td style={{ padding: '14px', color: '#10b981', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>B1+</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(112, 72, 223, 0.1)' }}>
                    <td style={{ padding: '14px', color: '#d97706', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(112, 72, 223, 0.02)' }}>US CCSS</td>
                    <td colSpan={3} style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold' }}>GK</td>
                    <td colSpan={3} style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>G1</td>
                    <td colSpan={2} style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>G2</td>
                    <td style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>G3</td>
                    <td style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>G4</td>
                    <td style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>G5</td>
                    <td style={{ padding: '14px', color: '#b45309', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>G6</td>
                  </tr>
                  <tr style={{ borderBottom: '1px solid rgba(112, 72, 223, 0.1)' }}>
                    <td style={{ padding: '14px', color: '#a855f7', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(112, 72, 223, 0.02)' }}>Cambridge</td>
                    <td colSpan={3} style={{ padding: '14px', color: '#6b21a8', fontSize: '1.015rem', fontWeight: 'bold' }}>Towards Starters</td>
                    <td colSpan={3} style={{ padding: '14px', color: '#6b21a8', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>YLE Starters</td>
                    <td colSpan={2} style={{ padding: '14px', color: '#6b21a8', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>Start to Movers</td>
                    <td style={{ padding: '14px', color: '#6b21a8', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>Movers to Flyers</td>
                    <td colSpan={2} style={{ padding: '14px', color: '#6b21a8', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>Movers to Flyers / KET</td>
                    <td style={{ padding: '14px', color: '#6b21a8', fontSize: '1.015rem', fontWeight: 'bold', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>PET</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '24px 14px', color: '#ef4444', fontSize: '1.015rem', fontWeight: 'bold', background: 'rgba(112, 72, 223, 0.02)', verticalAlign: 'middle' }}>Outcomes</td>
                    <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.989rem', color: '#51435f', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6' }}>
                      <ul style={{ listStyleType: 'disc', paddingLeft: '14px', margin: 0 }}>
                        <li>Master the 26 letters and 44 basic phonics sounds, including blending.</li>
                        <li style={{ marginTop: '6px' }}>Blend and spell simple words.</li>
                        <li style={{ marginTop: '6px' }}>Gradually build a foundation for English reading and communication.</li>
                      </ul>
                    </td>
                    <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.989rem', color: '#51435f', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>
                      <ul style={{ listStyleType: 'disc', paddingLeft: '14px', margin: 0 }}>
                        <li>Fully master phonics, including letter-combination sounds.</li>
                        <li style={{ marginTop: '6px' }}>Develop reading and written expression.</li>
                        <li style={{ marginTop: '6px' }}>Communicate fluently in everyday conversation.</li>
                      </ul>
                    </td>
                    <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.989rem', color: '#51435f', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>
                      <ul style={{ listStyleType: 'disc', paddingLeft: '14px', margin: 0 }}>
                        <li>Express views, preferences and ideas freely in English.</li>
                        <li style={{ marginTop: '6px' }}>Write paragraphs and short pieces of up to 100 words.</li>
                        <li style={{ marginTop: '6px' }}>Apply a range of reading strategies with confidence.</li>
                      </ul>
                    </td>
                    <td colSpan={3} style={{ padding: '20px 16px', fontSize: '0.989rem', color: '#51435f', textAlign: 'left', verticalAlign: 'top', lineHeight: '1.6', borderLeft: '1px solid rgba(112, 72, 223, 0.1)' }}>
                      <ul style={{ listStyleType: 'disc', paddingLeft: '14px', margin: 0 }}>
                        <li>Communicate fluently and naturally with native speakers on academic and social topics.</li>
                        <li style={{ marginTop: '6px' }}>Interpret complex texts at a US junior-high reading level.</li>
                      </ul>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div style={{ textAlign: 'center', color: '#7048df', fontSize: '0.989rem', padding: '14px', background: 'rgba(112, 72, 223, 0.05)', borderTop: '1px solid rgba(112, 72, 223, 0.1)', fontWeight: 'bold' }}>
              👈 Swipe horizontally to view full levels (Lv.0 to Lv.11) 👉
            </div>
          </section>
        </div>
      )}

      {active === 'support' && (
        <div className="portal-view parent-support-view">
          <div className="portal-page-heading">
            <div><span className="portal-kicker">English & 中文 support</span><h1>Messages</h1><p>Click TutorPro Admin to open the chat. It stays in the corner, so you can look at lessons and schedules while you type.</p></div>
            <span className="support-inbox-live"><i /> Private support</span>
          </div>
          {parentChinaSupport && <div className="support-language-note support-language-note--portal"><Languages size={15} /><span>Facebook/Messenger may not be accessible in China. Please use the secure website chat; admin will reply from the TutorPro inbox.</span></div>}
          <ChatPeoplePanel
            kicker="Your conversations"
            title="Who would you like to message?"
            intro="Admin answers everything: registration, schedules, payments, teachers and how your child is getting on. Messages about a teacher reach that teacher through admin."
            people={chatPeople}
            onOpen={(person) => (person.kind === 'support' || !DIRECT_PARENT_TEACHER_CHAT ? setSupportDockOpen(true) : setDirectChatUser({ id: person.id, name: person.name }))}
            emptyTitle="No teachers yet"
            emptyText="Your teacher appears here once a class is booked, or as soon as the administrator assigns one. You can always message admin above."
          />
          {!parentChinaSupport && (
            <section className="portal-card parent-support-channel-card">
              <div><span className="portal-kicker">Messenger available</span><h2>Prefer Facebook Messenger?</h2><p>Parents outside China can message TutorPro Online English directly on Facebook Messenger. If Messenger is unavailable, use the website chat above.</p></div>
              <a className="portal-primary-button" href="https://m.me/526047974195321" target="_blank" rel="noreferrer"><MessageSquareText size={16} /> Chat on Messenger</a>
            </section>
          )}
        </div>
      )}


      {active === 'profile' && (
        <div className="portal-view">
          <section className="student-profile-hero">
            <div className="student-profile-photo-wrap"><ProfilePhoto accountId={`${account.id}-${learner.id}`} name={learner.name} refreshKey={mediaVersion} className="student-profile-photo" /><label title="Upload display photo"><Camera size={16} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadStudentPhoto} /></label></div>
            <div><span className="portal-kicker">Student profile</span><h1>{learner.name}</h1><p>{learner.year} · {learner.curriculum} English</p><div className="profile-tags"><span><Star size={13} /> {learner.level || 'Building foundations'}</span><span><Flame size={13} /> {learner.streak || 0} day streak</span><span className={learner.accessStatus === 'suspended' ? 'profile-access-suspended' : 'profile-access-active'}>{learner.accessStatus === 'suspended' ? <Ban size={13} /> : <ShieldCheck size={13} />} {learner.accessStatus}</span></div></div>
            <div className="profile-score"><strong>{learner.progress || 18}%</strong><span>Term progress</span></div>
          </section>
          {mediaError && <div className="portal-error" role="alert">{mediaError}</div>}
          {(account.status === 'suspended' || learner.accessStatus === 'suspended') && <div className="student-profile-suspension"><Ban size={20} /><div><strong>{account.status === 'suspended' ? 'This family account is suspended' : 'This student profile is suspended'}</strong><span>Booking, classroom entry and new lesson activity are paused. Contact the administrator for assistance.</span></div></div>}
          <div className="profile-layout">
            <section className="portal-card profile-edit-card">
              <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Learning preferences</span><h2>Shape the learning path</h2></div>{profileSaved && <span className="saved-label"><Check size={14} /> Saved</span>}</div>
              <div className="admin-managed-goal"><span>Main Learning Goal <em><ShieldCheck size={12} /> Admin managed</em></span><strong>{learner.goal || 'Not provided'}</strong><small>Parents can view this goal. Only the TutorPro Online English administrator can type or change it.</small></div>
              <label><span>Preferred lesson rhythm</span><select value={profile.frequency} onChange={(event) => setProfile((value) => ({ ...value, frequency: event.target.value }))}><option>1–2 weekly</option><option>4–5 weekly</option><option>Not sure</option></select></label>
              <div className="profile-info-row"><div><span>Parent / guardian</span><strong>{account.parentName}</strong></div><div><span>Account login</span><strong>{account.loginId || account.email}</strong></div></div>
              <button className="portal-primary-button" onClick={saveProfile}>Save profile changes</button>
            </section>
            <RecoveryEmailCard
              account={account}
              onSaved={(stored) => {
                const updated = updateLocalAccount(account.id, { recoveryEmail: stored })
                if (updated) { setAccount(updated); onAccountChange(updated) }
              }}
            />
            <section className="portal-card achievements-card">
              <span className="portal-kicker">Proud moments</span><h2>Achievements</h2>
              <div className="achievement-list"><div><span>🌱</span><div><strong>First step</strong><small>Profile completed</small></div></div><div className={completed ? '' : 'locked'}><span>📚</span><div><strong>Lesson learner</strong><small>Complete a lesson</small></div></div><div className={(learner.streak || 0) >= 3 ? '' : 'locked'}><span>🔥</span><div><strong>On a roll</strong><small>Reach a 3-day streak</small></div></div></div>
            </section>
          </div>
        </div>
      )}
      {managedBooking && <BookingSlotDialog booking={managedBooking} account={account} onClose={() => setManagedBooking(null)} onChanged={(updated) => { setManagedBooking(updated); setBookingVersion((value) => value + 1) }} />}
      {ratingBooking && <RatingDialog booking={ratingBooking} studentId={account.id} onClose={() => setRatingBooking(null)} onSaved={() => { setRatingBooking(null); setBookingVersion((value) => value + 1) }} />}
      {showAddStudent && <AddStudentDialog account={account} onClose={() => setShowAddStudent(false)} onAdded={finishAddingStudent} />}
      {directChatUser && (
        <DirectChatModal 
          currentUserId={account.id} 
          currentUserRole={account.role} 
          targetUserId={directChatUser.id} 
          targetUserName={directChatUser.name} 
          onClose={() => setDirectChatUser(null)} 
        />
      )}
      {/* The admin conversation, docked in the corner. Rendered here rather
          than inside a `.portal-view`: that element carries an identity
          transform from the motion layer, and any transform makes it the
          containing block for a position:fixed child — which shrank a fixed
          panel to the width of the page content and pushed it off a phone. */}
      {supportDockOpen && <SupportChatWidget docked autoStartForAccount audience="parent" onClose={() => setSupportDockOpen(false)} />}
    </PortalShell>
  )
}

function TargetIcon() {
  return <TrendingUp size={25} />
}

export function TeacherDashboard({ account: initialAccount, onAccountChange, onHome, onLogout, adminPreview = false, initialSection = 'overview' }) {
  const [active, setActive] = useHashSection('teacher', initialSection, !adminPreview, TEACHER_SECTIONS)
  const [account, setAccount] = useState(() => {
    const source = initialAccount.teacher || {}
    return {
      ...initialAccount,
      fullName: initialAccount.fullName || initialAccount.displayName || 'New Teacher',
      teacher: {
        specialization: 'Both Curricula',
        bio: 'Complete your teaching profile to help families learn more about you.',
        education: 'To be updated',
        experience: 0,
        languages: 'English',
        lessonsCompleted: 0,
        rating: 0,
        ...source,
        credentials: Array.isArray(source.credentials) ? source.credentials : [],
        availabilitySlots: Array.isArray(source.availabilitySlots) ? source.availabilitySlots : [],
        classroom: { platform: 'zoom', zoomLink: '', voovLink: '', ...(source.classroom || {}) },
      },
    }
  })
  const [version, setVersion] = useState(0)
  const [availabilitySlots, setAvailabilitySlots] = useState(account.teacher.availabilitySlots || [])
  const [shiftChoice, setShiftChoice] = useState(() => teacherShift(account))
  const [scheduleWeek, setScheduleWeek] = useState(0)
  const [bookingWeek, setBookingWeek] = useState(0)
  const [calendarWeek, setCalendarWeek] = useState(0)
  // Lets the schedule tab switch between viewing booked classes and painting
  // availability, so a teacher never has to leave the calendar they are
  // looking at to open up more time.
  const [calendarEditing, setCalendarEditing] = useState(false)
  /* Opens on the month grid, not the list: the owner's complaint was that
     booked dates hid at the bottom of a long history scroll. The calendar
     shows every booked day on its own square, like the Novakid schedule. */
  const [bookingView, setBookingView] = useState('calendar')
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all')
  /* The day whose classes the panel under the grid shows. Starts on the
     nearest booked day so the page never opens on an empty panel. */
  const [bookingDayKey, setBookingDayKey] = useState(() => nearestBookingKey(getBookings({ teacherId: account.id })))
  const [saved, setSaved] = useState(false)
  const [mediaVersion, setMediaVersion] = useState(0)
  const [mediaError, setMediaError] = useState('')
  const [teacherName, setTeacherName] = useState(account.fullName)
  const [nameSaved, setNameSaved] = useState(false)
  const [nameError, setNameError] = useState('')
  const [feedbackBooking, setFeedbackBooking] = useState(null)
  const [classroomBooking, setClassroomBooking] = useState(null)
  const [managedBooking, setManagedBooking] = useState(null)
  const [classroom, setClassroom] = useState(account.teacher.classroom || { platform: 'zoom', zoomLink: '', voovLink: '' })
  const [classroomSaved, setClassroomSaved] = useState(false)
  const [classroomError, setClassroomError] = useState('')
  const [directChatUser, setDirectChatUser] = useState(null)
  /* The admin conversation, docked in the corner instead of filling the
     support page. */
  const [supportDockOpen, setSupportDockOpen] = useState(false)
  const [sampleClassUrl, setSampleClassUrl] = useState(account.teacher.sampleClassUrl || '')
  const [sampleClassSaved, setSampleClassSaved] = useState(false)
  const [savingSampleClass, setSavingSampleClass] = useState(false)
  const [introVideoUrl, setIntroVideoUrl] = useState(account.teacher.introVideoUrl || '')
  const [introVideoSaved, setIntroVideoSaved] = useState(false)
  const [savingIntroVideo, setSavingIntroVideo] = useState(false)
  const [payoutMethod, setPayoutMethod] = useState(account.teacher.payoutMethod || 'GCash')
  /* The 24-hour thank-you-and-checklist card on the profile. The dismissal
     list lives in this browser; the 24-hour window lives on the account. */
  const [dismissedNotices, setDismissedNotices] = useState(() => readDismissedTeacherNotices())
  const [payoutDetails, setPayoutDetails] = useState(account.teacher.payoutDetails || '')
  const [payoutSaved, setPayoutSaved] = useState(false)
  const [savingPayout, setSavingPayout] = useState(false)
  const bookings = getBookings({ teacherId: account.id })

  /*
   * Everyone this teacher can message: the administrator, plus the parent
   * of every student they teach. Before this, a teacher could only start a
   * conversation from a lesson card — so a parent whose lessons had all
   * finished was unreachable.
   */
  const chatPeople = (() => {
    const list = [{
      id: 'tutorpro-admin',
      key: 'tutorpro-admin',
      kind: 'support',
      name: 'TutorPro Admin',
      subtitle: 'Schedules, payouts, student concerns',
    }]
    const seen = new Set()
    const add = (id, name, subtitle) => {
      if (!id || seen.has(id)) return
      seen.add(id)
      list.push({ id, key: id, kind: 'person', name, subtitle })
    }

    /*
     * Families used to be listed here - from bookings, from assigned
     * students, and from existing threads. They are deliberately gone.
     * A teacher messages the administrator; the administrator deals with
     * the parent. See DIRECT_PARENT_TEACHER_CHAT.
     */
    if (DIRECT_PARENT_TEACHER_CHAT) {
      bookings.forEach((booking) => {
        add(
          booking.studentId,
          booking.learnerName ? `${booking.learnerName}’s parent` : 'Parent',
          booking.learnerName ? `Family of ${booking.learnerName}` : 'Family account',
        )
      })
      getAccounts('student').forEach((family) => {
        const learners = (family.children?.length ? family.children : [family.child]).filter(Boolean)
        const mine = learners.filter((child) => child.assignedTeacherId === account.id)
        if (!mine.length) return
        add(family.id, family.parentName || `${mine[0].name}’s parent`, `Assigned student${mine.length > 1 ? 's' : ''}: ${mine.map((child) => child.name).join(', ')}`)
      })
      listDirectConversations(account.id).forEach((conversation) => {
        add(conversation.withId, conversation.withName || 'Parent', 'Existing conversation')
      })
    }

    return list
  })()

  // Teacher earnings calculation with new business rules (Trial payouts: ₱40 normal / ₱100 if enrolled, Regular: pesoRate)
  const rate = Number(account.teacher.pesoRate || 350)
  const regularCompletedBookings = bookings.filter((booking) => !booking.isTrialClass && (booking.status === 'completed' || booking.status === 'absent'))
  const regularSlotsCount = regularCompletedBookings.reduce((acc, b) => acc + (b.duration || 25) / 25, 0)
  
  const trialCompletedBookings = bookings.filter((booking) => booking.isTrialClass && (booking.status === 'completed' || booking.status === 'absent'))
  const trialEnrolledCount = trialCompletedBookings.filter(b => b.trialEnrolled).length
  const trialNotEnrolledCount = trialCompletedBookings.filter(b => !b.trialEnrolled).length
  const estimatedEarnings = (regularSlotsCount * rate) + (trialEnrolledCount * 100) + (trialNotEnrolledCount * 40)

  /*
   * The embedded Tencent RTC classroom is part of the disabled feature, so it
   * is never "ready". This also stops the teacher settings screen advertising
   * an embedded classroom that cannot open. Importing tencentClassroom.js is
   * avoided entirely so its `trtc-usersig` Edge Function can never be called.
   */
  const tencentClassroomReady = false
  // Booked classrooms previously showed only confirmed/ongoing lessons, so a
  // completed class disappeared and its recap, recording and shared files
  // became unreachable. Upcoming first, then the most recent past lessons.
  const classroomHistory = (() => {
    const relevant = bookings.filter((booking) => ['confirmed', 'ongoing', 'completed', 'absent'].includes(booking.status))
    const when = (booking) => new Date(`${booking.date}T${booking.time || '00:00'}`).getTime() || 0
    const live = relevant.filter((booking) => ['confirmed', 'ongoing'].includes(booking.status)).sort((a, b) => when(a) - when(b))
    const past = relevant.filter((booking) => ['completed', 'absent'].includes(booking.status)).sort((a, b) => when(b) - when(a))
    return [...live, ...past.slice(0, 20)]
  })()

  const pending = bookings.filter((booking) => booking.status === 'pending').length
  const feedbackNeededBookings = bookings
    .filter((booking) => booking.status === 'completed' && !booking.teacherFeedback?.summary?.trim())
    .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`))
  /* Upcoming-first. A teacher opens this page to see what is NEXT; the old
     store order made them scroll past months of completed lessons to reach
     this week. Future classes ascend, then the history descends behind
     them, nearest first. */
  const filteredBookings = (bookingStatusFilter === 'all' ? bookings : bookings.filter((booking) => booking.status === bookingStatusFilter))
    .slice()
    .sort((a, b) => {
      const now = Date.now()
      const av = new Date(`${a.date}T${a.time || '00:00'}:00`).getTime()
      const bv = new Date(`${b.date}T${b.time || '00:00'}:00`).getTime()
      const aUp = av >= now
      const bUp = bv >= now
      if (aUp !== bUp) return aUp ? -1 : 1
      return aUp ? av - bv : bv - av
    })

  /* One builder for the per-status action buttons, shared by the list and
     the calendar day panel so the two can never drift apart. */
  const teacherBookingActions = (booking) => {
    if (booking.status === 'pending') return <><button className="lesson-action lesson-action--wide lesson-action--accept" onClick={() => changeStatus(booking.id, 'confirmed')}>Accept</button><button className="lesson-action lesson-action--wide lesson-action--decline" onClick={() => changeStatus(booking.id, 'declined')}>Decline</button></>
    if (booking.status === 'confirmed') return <><button className="lesson-action lesson-action--wide lesson-action--complete" onClick={() => setFeedbackBooking(booking)}><MessageSquareText size={13} /> Complete & feedback</button><button className="lesson-action lesson-action--wide lesson-action--absent" onClick={() => changeStatus(booking.id, 'absent')}><XCircle size={13} /> Mark absent</button></>
    if (booking.status === 'ongoing') return <><button className="lesson-action lesson-action--wide lesson-action--complete" onClick={() => setFeedbackBooking(booking)}><MessageSquareText size={13} /> Complete & feedback</button><button className="lesson-action lesson-action--wide lesson-action--absent" onClick={() => changeStatus(booking.id, 'absent')}><XCircle size={13} /> Mark absent</button></>
    if (booking.status === 'completed') return <button className="lesson-action lesson-action--wide lesson-action--feedback" onClick={() => setFeedbackBooking(booking)}><MessageSquareText size={13} /> {booking.teacherFeedback ? 'Edit feedback' : 'Add feedback'}</button>
    if (booking.status === 'absent') return <button className="lesson-action lesson-action--wide lesson-action--restore" onClick={() => changeStatus(booking.id, 'confirmed')}><RotateCcw size={13} /> Restore booking</button>
    return null
  }

  const dayPanelBookings = filteredBookings.filter((booking) => booking.date === bookingDayKey)
  const dayPanelLabel = bookingDayKey ? new Date(`${bookingDayKey}T12:00:00`).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : ''

  /**
   * Everything the schedule tab needs for the week being viewed.
   *
   * Cancelled classes are excluded from the counts but still drawn on the
   * calendar: a teacher wants to know their real workload, while still being
   * able to see that a slot was cancelled rather than never booked.
   *
   * Hours are computed from each lesson's own duration, because 25 and 50
   * minute lessons are both common and counting classes alone would misstate
   * a day made of long lessons.
   */
  const weekSchedule = (() => {
    const dates = weekDates(calendarWeek)
    const todayKey = formatDateKey(new Date())
    const keys = dates.map((date) => formatDateKey(date))
    const counted = bookings.filter((booking) => keys.includes(booking.date) && booking.status !== 'cancelled')

    const minutes = counted.reduce((total, booking) => total + (Number(booking.duration) || 25), 0)
    const hours = minutes >= 60 ? `${Math.round((minutes / 60) * 10) / 10}h` : `${minutes}m`
    const students = new Set(counted.map((booking) => booking.learnerName || booking.studentId)).size

    // "Next" means the next class that has not happened yet, searched across
    // all bookings rather than only this week, so the answer stays useful
    // when the teacher is looking at a future or past week.
    const now = new Date()
    const upcoming = bookings
      .filter((booking) => ['pending', 'confirmed', 'ongoing'].includes(booking.status))
      .map((booking) => ({ booking, when: new Date(`${booking.date}T${booking.time || '00:00'}`) }))
      .filter((entry) => !Number.isNaN(entry.when.getTime()) && entry.when >= now)
      .sort((a, b) => a.when - b.when)[0]

    const days = dates.map((date) => {
      const key = formatDateKey(date)
      const lessons = bookings
        .filter((booking) => booking.date === key)
        .sort((a, b) => String(a.time).localeCompare(String(b.time)))
        .map((booking) => ({
          id: booking.id,
          booking,
          time: booking.time ? formatTime(booking.time, booking.date) : '--:--',
          student: booking.learnerName || booking.studentName || 'Student',
          isTrial: Boolean(booking.isTrialClass),
          status: booking.status || 'pending',
        }))
      return {
        key,
        weekday: date.toLocaleDateString('en', { weekday: 'short' }),
        dayLabel: date.toLocaleDateString('en', { day: 'numeric', month: 'short' }),
        isToday: key === todayKey,
        lessons,
      }
    })

    const first = dates[0].toLocaleDateString('en', { day: 'numeric', month: 'short' })
    const last = dates[6].toLocaleDateString('en', { day: 'numeric', month: 'short' })

    return {
      total: counted.length,
      hours,
      students,
      days,
      rangeLabel: `${first} – ${last}`,
      nextLabel: upcoming
        ? new Date(upcoming.when).toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })
        : 'None',
      nextStudent: upcoming
        ? `${formatTime(upcoming.booking.time, upcoming.booking.date)} · ${upcoming.booking.learnerName || upcoming.booking.studentName || 'Student'}`
        : 'No upcoming classes',
    }
  })()
  const bookingStatusCount = (status) => status === 'all' ? bookings.length : bookings.filter((booking) => booking.status === status).length
  const teacherSyncCallbacks = useRef({ onAccountChange, onLogout })
  void version

  useEffect(() => {
    teacherSyncCallbacks.current = { onAccountChange, onLogout }
  }, [onAccountChange, onLogout])

  useEffect(() => {
    const synchronize = () => {
      const latest = getAccountById(initialAccount.id)
      if (!latest || ['rejected', 'suspended', 'removed'].includes(latest.status)) {
        teacherSyncCallbacks.current.onLogout()
        return
      }
      setAccount(latest)
      setVersion((value) => value + 1)
      teacherSyncCallbacks.current.onAccountChange(latest)
    }
    window.addEventListener('storage', synchronize)
    window.addEventListener('tutorpro:data-change', synchronize)
    window.addEventListener('focus', synchronize)
    const interval = window.setInterval(synchronize, 3000)
    return () => {
      window.removeEventListener('storage', synchronize)
      window.removeEventListener('tutorpro:data-change', synchronize)
      window.removeEventListener('focus', synchronize)
      window.clearInterval(interval)
    }
  }, [initialAccount.id])

  useEffect(() => {
    if (!cloudSyncEnabled()) return undefined
    let active = true
    const synchronizeCloud = async (change) => {
      if (!active) return
      if (change?.eventType === 'DELETE' && change.old?.id === initialAccount.id) {
        try { updateLocalAccount(initialAccount.id, { status: 'removed' }) } catch { /* The local profile may already be gone. */ }
        teacherSyncCallbacks.current.onLogout()
        return
      }
      try {
        const [profiles, sharedBookings] = await Promise.all([fetchCloudProfiles(), fetchCloudBookings()])
        if (active) {
          mergeCloudAccounts(profiles)
          mergeCloudBookings(sharedBookings)
        }
      } catch {
        // The teacher dashboard keeps its offline copy until cloud connectivity recovers.
      }
    }
    /*
     * EGRESS: this used to re-download every profile, the whole public teacher
     * directory and every booking every 3 seconds, on top of two Realtime
     * subscriptions already delivering the same changes instantly. Measured at
     * 72 requests / 85 KB per idle minute. The scheduler skips hidden tabs and
     * collapses bursts; the interval is now a slow backstop, not the main
     * channel. Realtime is untouched, so cross-device sync is unaffected.
     */
    const scheduledSync = createCloudSyncScheduler(synchronizeCloud)
    synchronizeCloud()
    const unsubscribeProfiles = subscribeToCloudProfiles(scheduledSync)
    const unsubscribeBookings = subscribeToCloudBookings(scheduledSync)
    const interval = window.setInterval(scheduledSync, CLOUD_SYNC_INTERVAL_MS)
    return () => {
      active = false
      scheduledSync.dispose()
      unsubscribeProfiles()
      unsubscribeBookings()
      window.clearInterval(interval)
    }
  }, [initialAccount.id])

  useEffect(() => {
    if (active !== 'overview') return undefined
    const refreshFeedbackQueue = () => setVersion((value) => value + 1)
    refreshFeedbackQueue()
    window.addEventListener('focus', refreshFeedbackQueue)
    const interval = window.setInterval(refreshFeedbackQueue, 1500)
    return () => {
      window.removeEventListener('focus', refreshFeedbackQueue)
      window.clearInterval(interval)
    }
  }, [active])

  const refresh = () => setVersion((value) => value + 1)

  /*
   * Teachers who uploaded a photo before this was fixed have it in their
   * profile row but not inside the `teacher` object - and the teacher
   * object is the only part a parent can read. Rather than asking every
   * teacher to upload the same picture again, copy it across once, the
   * next time they open their dashboard, and push it up.
   */
  useEffect(() => {
    const existing = account.profilePhotoUrl
    if (!existing || account.teacher?.photo) return
    updateAccount(account.id, { teacher: { ...account.teacher, photo: existing } })
    /* No setAccount here on purpose: the teacher's own view already shows
       the photo from its own storage, and re-rendering from inside an
       effect only risks a render loop. The copy that matters is shared. */
    if (cloudSyncEnabled()) shareTeacherPhoto(account.id, existing).catch(() => { /* retried on the next dashboard open */ })
    // Only the photo fields matter here; re-running on every account change
    // would fight the upload handler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account.id, account.profilePhotoUrl, account.teacher?.photo])

  const uploadTeacherMedia = async (event, kind) => {
    const file = event.target.files?.[0]
    if (!file) return
    setMediaError('')
    try {
      const media = await saveProfileMedia(account.id, kind, file)
      if (kind === 'avatar' && media.dataUrl) {
        /*
         * The photo used to be saved to this browser's IndexedDB and to the
         * local account record, and that was all - uploadTeacherMedia never
         * called updateCloudProfile the way saveTeacherName does. So the
         * teacher saw their own photo and nobody else ever did: not the
         * admin dashboard, not a parent, not the booking list.
         *
         * It goes in two places now. `profilePhotoUrl` is read by anyone
         * who can see the profile row, which is the administrator. The copy
         * inside `teacher` is the one families get: students read teachers
         * through the get_public_teachers RPC, which returns full_name and
         * the teacher JSON and nothing else, so a photo outside that object
         * is invisible to every parent on the site.
         */
        const shared = media.sharedDataUrl || media.dataUrl
        const updated = updateAccount(account.id, {
          profilePhotoUrl: shared,
          teacher: { ...account.teacher, photo: shared },
        })
        setAccount(updated)
        onAccountChange(updated)
        if (cloudSyncEnabled()) {
          /*
           * The server route, not a PATCH from here. A browser write to
           * `profiles` goes through row-level security and the column-lock
           * trigger, and when it is refused the teacher never finds out:
           * their own browser still has the picture, so the dashboard
           * looks right. Three approved teachers and one stored photo on
           * the live site was the result.
           */
          try {
            await shareTeacherPhoto(account.id, shared)
          } catch (syncError) {
            setMediaError(`Saved on this device, but NOT shared with anyone yet: ${syncError.message}`)
          }
        }
      }
      setMediaVersion((value) => value + 1)
    } catch (uploadError) {
      setMediaError(uploadError.message)
    }
    event.target.value = ''
  }

  const saveTeacherName = async () => {
    const name = teacherName.trim()
    setNameError('')
    if (name.length < 2 || name.length > 80) {
      setNameError('Enter a teacher display name between 2 and 80 characters.')
      return
    }
    const previousName = account.fullName
    try {
      const updated = updateAccount(account.id, { fullName: name })
      if (cloudSyncEnabled()) await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the name update in time.')
      bookings.forEach((booking) => updateBooking(booking.id, { teacherName: name }))
      setAccount(updated)
      onAccountChange(updated)
      setNameSaved(true)
      window.setTimeout(() => setNameSaved(false), 2000)
    } catch (saveError) {
      const reverted = updateLocalAccount(account.id, { fullName: previousName })
      setAccount(reverted)
      setTeacherName(previousName)
      setNameError(saveError.message)
    }
  }

  const saveSampleClassUrl = async () => {
    setSavingSampleClass(true)
    setSampleClassSaved(false)
    try {
      const updated = updateTeacherProfile(account.id, { sampleClassUrl: sampleClassUrl.trim() })
      if (cloudSyncEnabled()) {
        await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the profile update in time.')
      }
      setAccount(updated)
      onAccountChange(updated)
      setSampleClassSaved(true)
    } catch (err) {
      alert("Failed to save sample class URL: " + err.message)
    } finally {
      setSavingSampleClass(false)
    }
  }

  const saveIntroVideoUrl = async () => {
    setSavingIntroVideo(true)
    setIntroVideoSaved(false)
    try {
      const updated = updateTeacherProfile(account.id, { introVideoUrl: introVideoUrl.trim() })
      if (cloudSyncEnabled()) {
        await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the profile update in time.')
      }
      setAccount(updated)
      onAccountChange(updated)
      setIntroVideoSaved(true)
    } catch (err) {
      alert("Failed to save introduction video URL: " + err.message)
    } finally {
      setSavingIntroVideo(false)
    }
  }

  const savePayoutPreferences = async () => {
    setSavingPayout(true)
    setPayoutSaved(false)
    try {
      const updated = updateTeacherProfile(account.id, { 
        payoutMethod, 
        payoutDetails: payoutDetails.trim() 
      })
      if (cloudSyncEnabled()) {
        await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the payout update.')
      }
      setAccount(updated)
      onAccountChange(updated)
      setPayoutSaved(true)
    } catch (err) {
      alert("Failed to save payout preferences: " + err.message)
    } finally {
      setSavingPayout(false)
    }
  }

  const recordCompletedLesson = (booking) => {
    const student = getAccountById(booking.studentId)
    const lessonLearner = student?.children?.find((item) => item.id === booking.learnerId) || student?.child
    if (lessonLearner) {
      updateStudentProfile(student.id, {
        lessonsCompleted: (lessonLearner.lessonsCompleted || 0) + 1,
        progress: Math.min(100, (lessonLearner.progress || 0) + 8),
        streak: (lessonLearner.streak || 0) + 1,
        achievements: [...new Set([...(lessonLearner.achievements || []), 'Lesson learner'])],
      }, lessonLearner.id)
    }
    const latestTeacher = getAccountById(account.id)
    const updated = updateTeacherProfile(account.id, { lessonsCompleted: (latestTeacher.teacher.lessonsCompleted || 0) + 1 })
    setAccount(updated)
    onAccountChange(updated)
  }

  const changeStatus = (bookingId, status) => {
    const previous = bookings.find((booking) => booking.id === bookingId)
    const booking = updateBooking(bookingId, { status })
    if (status === 'completed' && previous?.status !== 'completed') recordCompletedLesson(booking)
    if (['confirmed', 'declined', 'cancelled'].includes(status)) {
      syncBookingNow(booking)
        .then(() => notifyBookingParticipants(booking, status === 'confirmed' ? 'confirmed' : 'cancelled'))
        .catch(() => {})
    } else if (['ongoing', 'absent', 'completed', 'pending'].includes(status)) {
      // 'completed' was missing here, so marking a class finished only ever
      // updated this device. The calendar stayed pink on every other computer
      // because the status change was never uploaded.
      syncBookingNow(booking).catch(() => {})
    }
    refresh()
  }

  const unbookCalendarClass = async (booking) => {
    const updated = updateBooking(booking.id, { status: 'cancelled', cancelledBy: 'teacher', cancelledAt: new Date().toISOString() })
    refresh()
    if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'The shared booking database did not confirm the cancellation in time.')
    void notifyBookingParticipants(updated, 'cancelled')
    return updated
  }

  const openTeacherClassroom = (booking) => {
    /*
     * With the classroom disabled this must do nothing at all. Previously it
     * flipped the booking to "ongoing" and immediately pushed that to
     * Supabase — a write, plus the Realtime fan-out it triggers — before
     * mounting the classroom. Leaving that in would mean the disabled feature
     * still generated database traffic and, worse, marked lessons as ongoing
     * that nobody could actually join.
     */
    if (!CLASSROOM_ENABLED || classroomRegionNotice()) return
    const activeClassroomBooking = booking.status === 'confirmed'
      ? updateBooking(booking.id, { status: 'ongoing', classStartedAt: new Date().toISOString() })
      : booking
    if (activeClassroomBooking.status === 'ongoing') syncBookingNow(activeClassroomBooking).catch(() => {})
    setClassroomBooking(activeClassroomBooking)
    refresh()
  }

  const [resyncState, setResyncState] = useState('')

  /**
   * Re-upload every lesson this teacher owns.
   *
   * Anything saved while this device had no Supabase session was rejected by
   * the database and exists here only. Once the session is working again there
   * is otherwise no trigger to send it, so the teacher would have to re-type
   * feedback they already wrote. This pushes the local copies up.
   */
  const resyncEverything = async () => {
    setResyncState('working')
    const mine = getBookings({ teacherId: account.id })
    let sent = 0
    let failed = 0
    // Report WHY it failed. Swallowing the error made a systematic failure —
    // no session, a row-level-security rejection, an unreachable project —
    // indistinguishable from a flaky connection, so the advice to 'try again'
    // was useless.
    let firstError = ''
    for (const booking of mine) {
      try {
        await withTimeout(syncBookingNow(booking), 12000, 'The shared database did not respond in time.')
        sent += 1
      } catch (error) {
        failed += 1
        if (!firstError) firstError = String(error?.message || error).slice(0, 200)
      }
    }
    if (!failed) {
      setResyncState(`Uploaded ${sent} ${sent === 1 ? 'lesson' : 'lessons'}. Your other devices will show them within a few seconds.`)
      return
    }
    // A rejection on every single lesson is a permissions or session problem,
    // never bad luck, so say so plainly rather than suggesting a retry.
    const everyOneFailed = sent === 0
    const permissionProblem = /not allowed|row-level security|row level security|fix_booking_permissions/i.test(firstError)
    if (everyOneFailed && permissionProblem) {
      // The database is refusing on permissions, not connectivity. Telling the
      // teacher to log in again wastes their time — nothing they can do at the
      // keyboard changes it; an administrator has to adjust the database rule.
      setResyncState(`None of your ${failed} lessons could be uploaded because the shared database is refusing them on permissions, not because of your connection. `
        + 'Your work is safe on this computer. An administrator needs to run supabase/fix_booking_permissions.sql once in Supabase, then press this button again. '
        + `Exact message from the database: "${firstError}"`)
      return
    }
    setResyncState(everyOneFailed
      ? `Nothing could be uploaded. The shared database refused all ${failed} lessons: "${firstError}" — this normally means this device is signed in locally only. Log out, log back in, and try again.`
      : `Uploaded ${sent}, but ${failed} failed: "${firstError}"`)
  }

  const finishFeedback = (wasNewCompletion) => {
    if (wasNewCompletion && feedbackBooking) recordCompletedLesson(feedbackBooking)
    // Saving feedback also marks the lesson completed. The feedback itself is
    // uploaded by the dialog, but the status change was left behind, so other
    // devices kept showing the class as unfinished.
    if (wasNewCompletion && feedbackBooking) {
      const finished = getBookings({ teacherId: account.id }).find((item) => item.id === feedbackBooking.id)
      if (finished) syncBookingNow(finished).catch(() => {})
    }
    setFeedbackBooking(null)
    refresh()
  }

  const paintAvailability = (slotKey, shouldAdd) => {
    setAvailabilitySlots((current) => {
      const next = new Set(current)
      if (shouldAdd) next.add(slotKey)
      else next.delete(slotKey)
      return [...next]
    })
    setSaved(false)
  }

  const saveAvailability = () => {
    const updated = updateTeacherProfile(account.id, { availabilitySlots, shift: shiftChoice })
    setAccount(updated)
    onAccountChange(updated)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2000)
  }

  /* Day shift or night shift, one tap: fills the whole week with the preset
     window so a teacher - approved or still under review - never has to
     paint forty cells by hand. They can still paint over it before saving. */
  const applyShift = (shiftId) => {
    setShiftChoice(shiftId)
    setAvailabilitySlots(buildShiftSlots(shiftId))
    setSaved(false)
  }

  const saveClassroom = () => {
    const links = [classroom.zoomLink, classroom.voovLink].filter(Boolean)
    if (links.some((link) => !/^https:\/\//i.test(link))) {
      setClassroomError('Meeting links must start with https:// so students can open them safely.')
      return
    }
    const embeddedTencent = classroom.platform === 'voov' && tencentClassroomReady
    const activeLink = classroom.platform === 'zoom' ? classroom.zoomLink : classroom.voovLink
    if (!activeLink && !embeddedTencent) {
      setClassroomError(`Add the ${classroom.platform === 'zoom' ? 'Zoom' : 'VooV'} meeting link before selecting it as the classroom platform.`)
      return
    }
    const updated = updateTeacherProfile(account.id, { classroom })
    setAccount(updated)
    onAccountChange(updated)
    setClassroomError('')
    setClassroomSaved(true)
    window.setTimeout(() => setClassroomSaved(false), 2200)
  }

  const nav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'calendar', label: 'My schedule', icon: CalendarDays },
    { id: 'bookings', label: 'Bookings', icon: ClipboardCheck, badge: pending },
    { id: 'classroom', label: 'Classroom', icon: Video },
    { id: 'courseware', label: 'Courseware', icon: BookOpen },
    { id: 'schedule', label: 'Availability', icon: CalendarDays },
    { id: 'support', label: 'Messages', icon: MessageSquareText },
    { id: 'referrals', label: 'Teacher referrals', icon: Award },
    { id: 'homework', label: 'Homework', icon: BookOpen },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'profile', label: 'My profile', icon: UserRound },
  ]

  if (CLASSROOM_ENABLED && !classroomRegionNotice() && classroomBooking && OnlineClassroom) return <Suspense fallback={<ClassroomBootFallback />}><OnlineClassroom booking={classroomBooking} account={account} onExit={() => setClassroomBooking(null)} /></Suspense>

  return (
    <PortalShell account={account} role="teacher" active={active} onActive={setActive} onHome={onHome} onLogout={onLogout} navItems={nav} adminPreview={adminPreview} mediaVersion={mediaVersion}>
      <SyncHealthBanner account={account} />
      {account.status !== 'approved' && <div className={`approval-banner approval-banner--${account.status}`}><ShieldCheck size={21} /><div><strong>{account.status === 'pending' ? 'Profile under review' : `Account ${account.status}`}</strong><span>{account.status === 'pending' ? 'An administrator will review your profile and credentials before students can book you.' : 'Contact the TutorPro Online English administrator if you need help.'}</span></div></div>}

      {active === 'overview' && (
        <div className="portal-view">
          <AnnouncementBanner account={account} />
          <div className="portal-page-heading"><div><span className="portal-kicker">Teacher studio</span><h1>Good day, {firstName(account)}.</h1><p>Keep every learner, booking and teaching hour in view.</p></div><button className="portal-primary-button" onClick={() => setActive('schedule')}><CalendarDays size={17} /> Update availability</button></div>
          <div className="portal-stat-grid portal-stat-grid--four" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginBottom: '24px' }}>
            <article><span className="stat-icon stat-icon--orange"><ClipboardCheck size={21} /></span><div><small>Pending requests</small><strong>{pending}</strong><em>Needs attention</em></div></article>
            <article><span className="stat-icon stat-icon--blue"><Video size={21} /></span><div><small>Lessons completed</small><strong>{account.teacher.lessonsCompleted || 0}</strong><em>All time</em></div></article>
            <article><span className="stat-icon stat-icon--gold"><Star size={21} /></span><div><small>Teacher rating</small><strong>{account.teacher.rating ? `${account.teacher.rating}.0` : 'New'}</strong><em>Student feedback</em></div></article>
            <article className="teacher-feedback-due-stat"><span className="stat-icon stat-icon--pink"><MessageSquareText size={21} /></span><div><small>Feedback due</small><strong>{feedbackNeededBookings.length}</strong><em>Needs remark</em></div></article>
            <article style={{ border: '1px solid rgba(16, 185, 129, 0.2)', background: 'rgba(16, 185, 129, 0.04)' }}><span className="stat-icon stat-icon--green"><Coins size={21} style={{ color: '#10b981' }} /></span><div><small style={{ color: '#10b981' }}>Estimated Earnings</small><strong style={{ color: '#10b981' }}>₱{estimatedEarnings.toLocaleString()}</strong><em style={{ fontSize: '0.917rem' }}>{trialCompletedBookings.length} trials · {regularCompletedBookings.length} regular classes</em></div></article>
          </div>
          <section className="portal-card teacher-feedback-queue-card">
            <div className="portal-card__heading portal-card__heading--small">
              <div><span className="portal-kicker">Smart feedback queue</span><h2>Completed classes needing remarks</h2><p>All completed lessons without teacher feedback appear here until remarks are saved.</p></div>
              <div className="teacher-feedback-queue-actions"><button className="portal-text-button" onClick={refresh}>Refresh <RotateCcw size={15} /></button><button className="portal-text-button" onClick={() => setActive('bookings')}>All bookings <ChevronRight size={15} /></button></div>
            </div>
            {feedbackNeededBookings.length ? (
              <div className="teacher-feedback-queue-list">
                {feedbackNeededBookings.slice(0, 4).map((booking) => (
                  <article key={booking.id}>
                    <div><strong>{booking.learnerName || 'Student'}</strong><span>{formatLessonDate(booking.date, booking.time)} · {formatTime(booking.time, booking.date)} · {booking.focus}</span></div>
                    <StatusBadge status={booking.status} />
                    <button type="button" onClick={() => setFeedbackBooking(booking)}><MessageSquareText size={15} /> Write feedback</button>
                  </article>
                ))}
              </div>
            ) : <EmptyState icon={MessageSquareText} title="No completed classes need remarks" text="Every completed class already has teacher feedback." />}
          </section>

          <div className="teacher-overview-grid">
            <section className="portal-card">
              <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Action centre</span><h2>Booking requests</h2></div><button className="portal-text-button" onClick={() => setActive('bookings')}>View all <ChevronRight size={15} /></button></div>
              {bookings.filter((booking) => booking.status === 'pending').slice(0, 3).map((booking) => <BookingCard key={booking.id} booking={booking} showStudent onManageBooking={setManagedBooking} onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined} actions={<><button className="lesson-action lesson-action--accept" onClick={() => changeStatus(booking.id, 'confirmed')}><Check size={15} /></button><button className="lesson-action lesson-action--decline" onClick={() => changeStatus(booking.id, 'declined')}><X size={15} /></button></>} />)}
              {!pending && <EmptyState icon={ClipboardCheck} title="You’re all caught up" text="New lesson requests will appear here for your review." />}
            </section>
            <section className="portal-card teacher-profile-snapshot">
              <div className="teacher-profile-snapshot__avatar"><ProfilePhoto accountId={account.id} name={account.fullName} refreshKey={mediaVersion} className="teacher-snapshot-photo" /><span className="teacher-snapshot-verified"><ShieldCheck size={16} /></span></div>
              <StatusBadge status={account.status} />
              <h2>{account.fullName}</h2><p>{account.teacher.specialization}</p>
              <dl><div><dt>Experience</dt><dd>{account.teacher.experience} years</dd></div><div><dt>Languages</dt><dd>{account.teacher.languages}</dd></div><div><dt>Education</dt><dd>{account.teacher.education}</dd></div></dl>
              <button className="portal-secondary-button" onClick={() => setActive('profile')}>View full profile</button>
            </section>
          </div>
        </div>
      )}

      {active === 'bookings' && (
        <div className="portal-view">
          <div className="portal-page-heading teacher-bookings-heading"><div><span className="portal-kicker">Lesson management</span><h1>Bookings</h1><p>Keep upcoming, ongoing, completed, absent and cancelled classes clearly separated.</p></div><div className="teacher-booking-view-toggle" role="group" aria-label="Choose booking view"><button type="button" className={bookingView === 'list' ? 'active' : ''} onClick={() => setBookingView('list')}><ClipboardCheck size={15} /> List view</button><button type="button" className={bookingView === 'calendar' ? 'active' : ''} onClick={() => setBookingView('calendar')}><CalendarDays size={15} /> Calendar view</button></div></div>
          <section className="portal-card teacher-resync-card">
            <div>
              <span className="portal-kicker">Not showing on your other devices?</span>
              <strong>Re-upload everything from this computer</strong>
              <small>Feedback or statuses saved while this device was disconnected stay here until they are uploaded. This sends them all again. Safe to run any time.</small>
            </div>
            <div className="teacher-resync-card__action">
              <button type="button" className="portal-secondary-button" onClick={resyncEverything} disabled={resyncState === 'working'}>
                <CloudUpload size={16} /> {resyncState === 'working' ? 'Uploading…' : 'Re-upload my lessons'}
              </button>
              {resyncState && resyncState !== 'working' && <small className="teacher-resync-card__result">{resyncState}</small>}
            </div>
          </section>
          <section className="portal-card teacher-booking-status-card"><div><span className="portal-kicker">Class status</span><strong>Choose which bookings to show</strong></div><div className="booking-status-filters teacher-booking-status-filters" role="group" aria-label="Filter teacher bookings by status">{BOOKING_STATUS_OPTIONS.map((option) => <button type="button" key={option.id} className={`booking-status-filter booking-status-filter--${option.id} ${bookingStatusFilter === option.id ? 'active' : ''}`} onClick={() => setBookingStatusFilter(option.id)}><span>{option.label}</span><strong>{bookingStatusCount(option.id)}</strong></button>)}</div></section>
          {bookingView === 'list' ? <section className="portal-card lessons-list-card">
            {filteredBookings.length ? filteredBookings.map((booking) => {
              const actions = teacherBookingActions(booking)
              return <BookingCard key={booking.id} booking={booking} showStudent onEnterClassroom={openTeacherClassroom} onManageBooking={setManagedBooking} onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined} actions={actions} />
            }) : <EmptyState title={`No ${bookingStatusFilter === 'all' ? '' : `${bookingStatusFilter} `}bookings`} text="Choose another class status to see matching teacher bookings." />}
          </section> : <section className="portal-card booking-calendar-card teacher-booking-calendar"><div className="drag-instruction teacher-feedback-instruction"><span><CalendarDays size={18} /></span><div><strong>Booked days at a glance</strong><small>Every class sits on its own day, coloured by status, and the month opens on your nearest upcoming class. Pick a day to open its classes below, or click a class chip to manage it straight away.</small></div></div><BookingsMonthCalendar bookings={filteredBookings} selectedKey={bookingDayKey} onSelectDay={setBookingDayKey} onOpenBooking={setManagedBooking} /><div className="tbcal-daypanel">{dayPanelBookings.length ? <><div className="tbcal-daypanel__title"><CalendarDays size={15} /> {dayPanelLabel}</div>{dayPanelBookings.map((booking) => <BookingCard key={booking.id} booking={booking} showStudent onEnterClassroom={openTeacherClassroom} onManageBooking={setManagedBooking} onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined} actions={teacherBookingActions(booking)} />)}</> : <EmptyState icon={CalendarDays} title="No classes on this day" text="Pick a day carrying coloured chips to see its classes here." />}</div></section>}
        </div>
      )}

      {active === 'classroom' && (
        <div className="portal-view">
          <div className="portal-page-heading"><div><span className="portal-kicker">Private virtual classroom</span><h1>Class platform</h1><p>Choose Zoom or VooV and add the private link students will use for confirmed lessons.</p></div>{classroomSaved && <span className="saved-label"><Check size={14} /> Classroom saved</span>}</div>
          {classroomError && <div className="portal-error" role="alert">{classroomError}</div>}
          <div className="classroom-layout">
            <section className="portal-card classroom-settings">
              <div className="platform-choice">
                <button className={classroom.platform === 'zoom' ? 'active' : ''} onClick={() => { setClassroom((current) => ({ ...current, platform: 'zoom' })); setClassroomError('') }}><span className="platform-logo platform-logo--zoom">Z</span><div><strong>Zoom</strong><small>Use Zoom for upcoming classes</small></div><i>{classroom.platform === 'zoom' && <Check size={14} />}</i></button>
                <button className={classroom.platform === 'voov' ? 'active' : ''} onClick={() => { setClassroom((current) => ({ ...current, platform: 'voov' })); setClassroomError('') }}><span className="platform-logo platform-logo--voov">V</span><div><strong>VooV / Tencent RTC</strong><small>{tencentClassroomReady ? 'Embedded securely inside TutorPro Online English' : 'Add a VooV fallback meeting link'}</small></div><i>{classroom.platform === 'voov' && <Check size={14} />}</i></button>
              </div>
              <div className="classroom-link-fields">
                <label><span>Zoom meeting link</span><div><Video size={17} /><input type="url" value={classroom.zoomLink || ''} onChange={(event) => setClassroom((current) => ({ ...current, zoomLink: event.target.value }))} placeholder="https://zoom.us/j/…" /></div></label>
                <label><span>{tencentClassroomReady ? 'Optional VooV fallback link' : 'VooV meeting link'}</span><div><Video size={17} /><input type="url" value={classroom.voovLink || ''} onChange={(event) => setClassroom((current) => ({ ...current, voovLink: event.target.value }))} placeholder="https://voovmeeting.com/…" /></div></label>
              </div>
              <button className="portal-primary-button" onClick={saveClassroom}><ShieldCheck size={16} /> Save private classroom</button>
            </section>
            <aside className="classroom-privacy-card"><span><ShieldCheck size={27} /></span><h2>Private by design</h2><p>Every confirmed booking receives a different classroom ID and secret token. Only its teacher, student and administrator can enter during the scheduled window.</p><ul><li><Check size={14} /> Unique room for every booking</li><li><Check size={14} /> Camera, microphone and screen sharing</li><li><Check size={14} /> Live annotation and lesson files</li></ul></aside>
          </div>
          <section className="portal-card classroom-launch-list"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Booked classrooms</span><h2>Launch or resume a class</h2></div></div>{classroomHistory.length ? classroomHistory.map((booking) => <BookingCard key={booking.id} booking={booking} showStudent onEnterClassroom={openTeacherClassroom} onManageBooking={setManagedBooking} onOpenChat={DIRECT_PARENT_TEACHER_CHAT ? (id, name) => setDirectChatUser({ id, name }) : undefined} />) : <EmptyState icon={Video} title="No classrooms yet" text="Accept a student booking and its unique classroom will appear here." />}</section>
        </div>
      )}

      {active === 'calendar' && (
        <div className="portal-view teacher-calendar-view">
          <div className="portal-page-heading">
            <div>
              <span className="portal-kicker">Your teaching week</span>
              <h1>My schedule</h1>
              <p>Every booked class in one weekly calendar. Click a student to open the lesson, write feedback or cancel.</p>
            </div>
            <button className="portal-secondary-button" onClick={() => setCalendarWeek(0)} disabled={calendarWeek === 0}>
              <CalendarDays size={16} /> Jump to this week
            </button>
          </div>

          {/*
            A calendar alone answers "when", but the questions a teacher
            actually has first thing are "what is next" and "how busy am I".
            These four figures answer both without any counting.
          */}
          <div className="portal-stat-grid">
            <article>
              <span className="stat-icon stat-icon--blue"><CalendarCheck2 size={21} /></span>
              <div><small>Classes this week</small><strong>{weekSchedule.total}</strong><em>{weekSchedule.rangeLabel}</em></div>
            </article>
            <article>
              <span className="stat-icon stat-icon--green"><Clock3 size={21} /></span>
              <div><small>Teaching hours</small><strong>{weekSchedule.hours}</strong><em>Scheduled this week</em></div>
            </article>
            <article>
              <span className="stat-icon stat-icon--orange"><Users size={21} /></span>
              <div><small>Students</small><strong>{weekSchedule.students}</strong><em>Different learners</em></div>
            </article>
            <article>
              <span className="stat-icon stat-icon--gold"><Sparkles size={21} /></span>
              <div><small>Next class</small><strong>{weekSchedule.nextLabel}</strong><em>{weekSchedule.nextStudent}</em></div>
            </article>
          </div>

          <section className="portal-card booking-calendar-card teacher-booking-calendar">
            {/*
              Two modes over one calendar. Viewing answers "who am I teaching";
              editing answers "when else am I free". Keeping them on the same
              grid means a teacher can see a gap and open it up immediately,
              instead of memorising the gap and going to another tab.
            */}
            <div className="calendar-mode-bar" role="group" aria-label="Calendar mode">
              <div className="calendar-mode-switch">
                <button
                  type="button"
                  className={calendarEditing ? '' : 'active'}
                  aria-pressed={!calendarEditing}
                  onClick={() => setCalendarEditing(false)}
                >
                  <CalendarCheck2 size={15} /> Booked classes
                </button>
                <button
                  type="button"
                  className={calendarEditing ? 'active' : ''}
                  aria-pressed={calendarEditing}
                  onClick={() => setCalendarEditing(true)}
                >
                  <CalendarPlus size={15} /> Add availability
                </button>
              </div>
              {calendarEditing && (
                <div className="calendar-mode-actions">
                  <span className="calendar-mode-count">
                    {availabilitySlots.length} slots · {(availabilitySlots.length / 2).toFixed(1)} hours/week
                  </span>
                  {saved && <span className="saved-label"><Check size={14} /> Saved</span>}
                  <button className="portal-primary-button" onClick={saveAvailability}>
                    <Save size={16} /> Save availability
                  </button>
                </div>
              )}
            </div>

            <div className="drag-instruction teacher-feedback-instruction">
              <span>{calendarEditing ? <CalendarPlus size={18} /> : <CalendarDays size={18} />}</span>
              <div>
                {calendarEditing ? (
                  <>
                    <strong>Paint your available time</strong>
                    <small>Click and drag across the calendar to add time. Drag across green slots to remove them. Each cell is 30 minutes, and booked lessons are locked so they cannot be painted over. Remember to save when you are done.</small>
                  </>
                ) : (
                  <>
                    <strong>Your booked classes</strong>
                    <small>Colours separate ongoing, completed, absent and cancelled classes. Click a student name to open the lesson, write feedback or unbook it. Use the arrows to move between weeks.</small>
                  </>
                )}
              </div>
            </div>

            <ScheduleCalendar
              weekOffset={calendarWeek}
              onWeekOffset={setCalendarWeek}
              availabilitySlots={availabilitySlots}
              bookings={bookings}
              editable={calendarEditing}
              onPaint={calendarEditing ? paintAvailability : undefined}
              onBookingOpen={setManagedBooking}
              onBookingFeedback={calendarEditing ? undefined : setFeedbackBooking}
              onBookingCancel={calendarEditing ? undefined : unbookCalendarClass}
              showInactiveBookings={!calendarEditing}
            />
          </section>

          <section className="portal-card">
            <div className="portal-card__heading portal-card__heading--small">
              <div><span className="portal-kicker">Day by day</span><h2>{weekSchedule.rangeLabel}</h2></div>
            </div>
            {weekSchedule.total ? (
              <div className="teacher-day-list">
                {weekSchedule.days.map((day) => (
                  <article className={`teacher-day ${day.isToday ? 'teacher-day--today' : ''}`} key={day.key}>
                    <header>
                      <strong>{day.weekday}</strong>
                      <small>{day.dayLabel}</small>
                      {day.isToday && <span className="teacher-day__today">Today</span>}
                    </header>
                    {day.lessons.length ? (
                      <ul>
                        {day.lessons.map((lesson) => (
                          <li key={lesson.id}>
                            <button type="button" onClick={() => setManagedBooking(lesson.booking)}>
                              <span className="teacher-day__time">{lesson.time}</span>
                              <span className="teacher-day__who">{lesson.student}{lesson.isTrial && <b className="teacher-day__trial"><Gift size={10} /> Trial</b>}</span>
                              <span className={`teacher-day__status teacher-day__status--${lesson.status}`}>{lesson.status}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : <p className="teacher-day__free">No classes</p>}
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={CalendarDays}
                title="No classes booked this week"
                text="When a family books you, the class appears here and in the calendar above."
              />
            )}
          </section>
        </div>
      )}

      {active === 'schedule' && (
        <div className="portal-view">
          <div className="portal-page-heading schedule-page-heading">
            <div><span className="portal-kicker">Recurring weekly calendar</span><h1>Set availability</h1><p>Click and drag across the calendar to add time. Drag across green slots to make them unavailable.{account.status !== 'approved' ? ' You can open your hours now, while your profile is still under review - approved teachers book straight into them.' : ''}</p></div>
            <div className="schedule-save-actions"><span>{availabilitySlots.length} slots · {(availabilitySlots.length / 2).toFixed(1)} hours/week</span>{saved && <span className="saved-label"><Check size={14} /> Saved</span>}<button className="portal-primary-button" onClick={saveAvailability}><Check size={16} /> Save availability</button></div>
          </div>
          <section className="portal-card availability-calendar-card">
            <div className="drag-instruction"><span><CalendarDays size={18} /></span><div><strong>Paint your available time</strong><small>Each cell is 30 minutes. Booked lessons are locked and cannot be removed.</small></div></div>
            <div className="shift-pick" role="group" aria-label="Choose your working shift">
              <div className="shift-pick__label"><Sparkles size={15} aria-hidden="true" /> Your working shift</div>
              <div className="shift-pick__row">
                {Object.values(TEACHER_SHIFTS).map((shift) => (
                  <button
                    key={shift.id}
                    type="button"
                    className={`shift-pick__btn shift-pick__btn--${shift.id}${shiftChoice === shift.id ? ' is-active' : ''}`}
                    aria-pressed={shiftChoice === shift.id}
                    onClick={() => applyShift(shift.id)}
                    title={`Open ${shift.hours} across the whole week`}
                  >
                    <span className="shift-pick__icon" aria-hidden="true">{shift.id === 'day' ? <Sun size={26} /> : <MoonStar size={26} />}</span>
                    <span className="shift-pick__text">
                      <strong>{shift.label}</strong>
                      <small>{shift.hours} · Manila time</small>
                    </span>
                    <span className="shift-pick__tick" aria-hidden="true"><Check size={16} /></span>
                  </button>
                ))}
              </div>
              <small className="shift-pick__hint">One tap opens your shift across the whole week. Paint over the calendar to adjust, then press Save availability.</small>
            </div>
            <ScheduleCalendar
              weekOffset={scheduleWeek}
              onWeekOffset={setScheduleWeek}
              availabilitySlots={availabilitySlots}
              bookings={bookings}
              editable
              onPaint={paintAvailability}
              onBookingOpen={setManagedBooking}
            />
          </section>
        </div>
      )}

      {active === 'support' && (
        <div className="portal-view parent-support-view">
          <div className="portal-page-heading">
            <div>
              <span className="portal-kicker">TutorPro Helpdesk</span>
              <h1>Messages</h1>
              <p>Click TutorPro Admin to open the chat. It docks in the corner, so your schedule and bookings stay on screen while you write. Anything for a parent goes through admin.</p>
            </div>
            <span className="support-inbox-live"><i /> Teacher support</span>
          </div>
          <ChatPeoplePanel
            kicker="Your conversations"
            title="Who would you like to message?"
            intro="Admin handles schedules, payouts and anything to do with a family. Write here and admin will pass it on to the parent."
            people={chatPeople}
            onOpen={(person) => (person.kind === 'support' || !DIRECT_PARENT_TEACHER_CHAT ? setSupportDockOpen(true) : setDirectChatUser({ id: person.id, name: person.name }))}
            emptyTitle="No families yet"
            emptyText="A family appears here as soon as a lesson is booked with you, or the administrator assigns a student to you. You can always message admin above."
          />
          <section className="portal-card teacher-support-channel-card">
            <div><span className="portal-kicker">Another way to reach admin</span><h2>Prefer Facebook Messenger?</h2><p>Messenger is quick where it is accessible. The website chat above works inside TutorPro and never asks for your email again.</p></div>
            <div className="teacher-support-channel-card__actions">
              <a className="portal-primary-button" href="https://m.me/526047974195321" target="_blank" rel="noreferrer"><MessageSquareText size={16} /> Facebook Messenger</a>
            </div>
          </section>
        </div>
      )}

      {active === 'referrals' && <ReferralDashboardPanel account={account} role="teacher" onAccountChange={(updated) => { setAccount(updated); onAccountChange(updated) }} />}

      {active === 'courseware' && <Suspense fallback={<PanelFallback label="Loading courseware…" />}><CoursewareManager account={account} mode="teacher" /></Suspense>}

      {active === 'homework' && <TeacherHomeworkPanel account={account} />}

      {active === 'library' && <DigitalLibraryPanel account={account} role="teacher" />}

      {active === 'profile' && (
        <div className="portal-view">
          {shouldShowApplicationNotice(account, dismissedNotices) && (
            <section className="portal-card teacher-application-notice" role="status" style={{ borderLeft: '4px solid #bce94e', padding: '18px 20px', position: 'relative' }}>
              <button type="button" className="portal-text-button" style={{ position: 'absolute', top: '10px', right: '12px' }} onClick={() => setDismissedNotices(rememberDismissedTeacherNotice(account.id))} aria-label="Dismiss the application notice">Got it</button>
              <span className="portal-kicker">Application received</span>
              <p style={{ margin: '8px 44px 0 0', lineHeight: 1.65, whiteSpace: 'pre-wrap' }}>
                {noticeSegments().map((segment, index) => (segment.strong ? <strong key={index}>{segment.text}</strong> : <span key={index}>{segment.text}</span>))}
              </p>
            </section>
          )}
          <section className="teacher-profile-hero"><div className="teacher-profile-photo-wrap"><ProfilePhoto accountId={account.id} name={account.fullName} refreshKey={mediaVersion} className="teacher-profile-photo" /><label title="Upload display photo"><Camera size={16} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadTeacherMedia(event, 'avatar')} /></label></div><div><StatusBadge status={account.status} /><h1>{account.fullName}</h1><p>{account.teacher.specialization} · {account.teacher.experience} years experience</p></div><div className="teacher-profile-hero__score"><Star size={21} /><strong>{account.teacher.rating || 'New'}</strong><span>{account.teacher.ratingCount ? `${account.teacher.ratingCount} class ratings` : 'rating'}</span></div></section>
          {mediaError && <div className="portal-error" role="alert">{mediaError}</div>}
          <section className="portal-card teacher-name-editor"><div><span className="portal-kicker">Public teacher name</span><h2>Edit display name</h2><p>This name appears to parents, students, bookings and the Admin Dashboard.</p></div><label><span>Teacher display name</span><input value={teacherName} onChange={(event) => { setTeacherName(event.target.value); setNameSaved(false); setNameError('') }} maxLength="80" /></label><button className="portal-primary-button" onClick={saveTeacherName}>Save name <Check size={16} /></button>{nameSaved && <span className="saved-label"><Check size={14} /> Saved</span>}{nameError && <div className="portal-error" role="alert">{nameError}</div>}</section>
          <div className="teacher-public-profile-grid">
            <section className="portal-card teacher-profile-detail"><span className="portal-kicker">Professional profile</span><h2>About my teaching</h2><p className="teacher-bio">{account.teacher.bio}</p><div className="profile-info-row profile-info-row--three"><div><span>Education</span><strong>{account.teacher.education}</strong></div><div><span>Languages</span><strong>{account.teacher.languages}</strong></div><div><span>Credentials</span><strong>{account.teacher.credentials?.length || 0} submitted</strong></div></div></section>
            <section className="portal-card teacher-video-manager">
              <div className="portal-card__heading portal-card__heading--small">
                <div><span className="portal-kicker">Public introduction</span><h2>Introduction video</h2></div>
                <span className="portal-card__icon"><Film size={21} /></span>
              </div>
              <IntroVideo accountId={account.id} refreshKey={mediaVersion} />
              
              <div style={{ marginTop: '14px', padding: '12px', background: 'rgba(0,0,0,0.15)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ display: 'block', fontSize: '0.956rem', fontWeight: 'bold', color: '#bce94e', marginBottom: '8px', textTransform: 'uppercase' }}>Option A: Paste Video Link</span>
                <input 
                  type="text"
                  placeholder="Paste YouTube, Shorts, Drive or Vimeo link..."
                  value={introVideoUrl}
                  onChange={(e) => {
                    setIntroVideoUrl(e.target.value)
                    setIntroVideoSaved(false)
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '8px 12px',
                    color: '#fff',
                    fontSize: '0.989rem',
                    outline: 'none',
                    marginBottom: '8px'
                  }}
                />
                <button 
                  type="button"
                  className="portal-primary-button" 
                  onClick={saveIntroVideoUrl}
                  disabled={savingIntroVideo}
                  style={{ width: '100%', padding: '8px 12px', fontSize: '0.972rem' }}
                >
                  {savingIntroVideo ? 'Saving Intro Link...' : 'Save Intro Link'}
                </button>
                {introVideoSaved && (
                  <span className="saved-label" style={{ display: 'inline-block', marginTop: '6px', color: '#bce94e', fontSize: '0.956rem' }}>
                    <Check size={12} /> Introduction link saved!
                  </span>
                )}
              </div>

              <div style={{ marginTop: '14px', textAlign: 'center', color: '#b9adc7', fontSize: '0.945rem', fontWeight: 'bold' }}>— OR —</div>

              <div style={{ marginTop: '14px' }}>
                <span style={{ display: 'block', fontSize: '0.956rem', fontWeight: 'bold', color: '#bce94e', marginBottom: '8px', textTransform: 'uppercase' }}>Option B: Upload raw video file</span>
                <label className="media-upload-button" style={{ margin: 0 }}><Upload size={16} /> Upload introduction video<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => uploadTeacherMedia(event, 'intro-video')} /></label>
                <p style={{ marginTop: '6px', fontSize: '0.917rem', color: '#b9adc7' }}>MP4 or WebM, up to 50 MB.</p>
              </div>
            </section>
            
            {/* PASTING SAMPLE CLASS LINK FORM */}
            <section className="portal-card teacher-sample-class">
              <div className="portal-card__heading portal-card__heading--small">
                <div><span className="portal-kicker">Sample Lesson Recording</span><h2>Sample class video link</h2></div>
                <span className="portal-card__icon"><Video size={21} /></span>
              </div>
              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.972rem', fontWeight: 'bold', color: '#b9adc7', marginBottom: '6px' }}>
                  Paste link to your sample class (YouTube, YouTube Shorts, Vimeo, Bilibili, Google Drive video, or Raw Mp4 url)
                </label>
                <input 
                  type="text"
                  placeholder="e.g. https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                  value={sampleClassUrl}
                  onChange={(e) => {
                    setSampleClassUrl(e.target.value)
                    setSampleClassSaved(false)
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    color: '#fff',
                    fontSize: '1.015rem',
                    outline: 'none',
                    marginBottom: '10px'
                  }}
                />
                <button 
                  type="button"
                  className="portal-primary-button" 
                  onClick={saveSampleClassUrl}
                  disabled={savingSampleClass}
                  style={{ width: '100%' }}
                >
                  {savingSampleClass ? 'Saving & Syncing...' : 'Save Sample Class Link'}
                </button>
                {sampleClassSaved && (
                  <span className="saved-label" style={{ display: 'inline-block', marginTop: '6px', color: '#bce94e', fontSize: '0.972rem' }}>
                    <Check size={14} /> Saved and synced to public showcase!
                  </span>
                )}
              </div>
            </section>

            {/* PHILIPPINE PAYOUT PREFERENCES */}
            <section className="portal-card teacher-payout-preferences">
              <div className="portal-card__heading portal-card__heading--small">
                <div><span className="portal-kicker">Salary Payout Settings</span><h2>Philippine Payout Preferences</h2></div>
                <span className="portal-card__icon"><Coins size={21} /></span>
              </div>
              <div style={{ marginTop: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.972rem', fontWeight: 'bold', color: '#b9adc7', marginBottom: '6px' }}>
                  Select your preferred payout channel (Philippines local wallets & bank transfers)
                </label>
                <select
                  value={payoutMethod}
                  onChange={(e) => {
                    setPayoutMethod(e.target.value)
                    setPayoutSaved(false)
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    color: '#fff',
                    fontSize: '1.015rem',
                    outline: 'none',
                    marginBottom: '10px'
                  }}
                >
                  <option value="GCash">GCash Wallet (Philippines)</option>
                  <option value="Maya">Maya Wallet (Philippines)</option>
                  <option value="BDO">BDO Unibank (Bank Transfer)</option>
                  <option value="BPI">BPI (Bank Transfer)</option>
                  <option value="PayPal">PayPal Business Account</option>
                </select>

                <label style={{ display: 'block', fontSize: '0.972rem', fontWeight: 'bold', color: '#b9adc7', marginBottom: '6px' }}>
                  Mobile Phone Number or Bank Account Number
                </label>
                <input 
                  type="text"
                  placeholder="e.g. 0917-123-4567 or 1234-5678-90"
                  value={payoutDetails}
                  onChange={(e) => {
                    setPayoutDetails(e.target.value)
                    setPayoutSaved(false)
                  }}
                  style={{
                    width: '100%',
                    background: 'rgba(0,0,0,0.2)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    padding: '10px 14px',
                    color: '#fff',
                    fontSize: '1.015rem',
                    outline: 'none',
                    marginBottom: '12px'
                  }}
                />

                <button 
                  type="button"
                  className="portal-primary-button" 
                  onClick={savePayoutPreferences}
                  disabled={savingPayout}
                  style={{ width: '100%' }}
                >
                  {savingPayout ? 'Saving Payouts...' : 'Save Philippine Payout Details'}
                </button>
                {payoutSaved && (
                  <span className="saved-label" style={{ display: 'inline-block', marginTop: '6px', color: '#bce94e', fontSize: '0.972rem' }}>
                    <Check size={14} /> Salary preferences saved successfully!
                  </span>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
      {managedBooking && <BookingSlotDialog booking={managedBooking} account={account} onClose={() => setManagedBooking(null)} onChanged={(updated) => { setManagedBooking(updated); refresh() }} />}
      {feedbackBooking && <FeedbackDialog booking={feedbackBooking} teacherId={account.id} onClose={() => setFeedbackBooking(null)} onSaved={finishFeedback} />}
      {directChatUser && (
        <DirectChatModal 
          currentUserId={account.id} 
          currentUserRole={account.role} 
          targetUserId={directChatUser.id} 
          targetUserName={directChatUser.name} 
          onClose={() => setDirectChatUser(null)} 
        />
      )}
      {/* Outside any `.portal-view`: that element carries an identity
          transform, which would make it the containing block for this fixed
          panel and shrink it to the content column. */}
      {supportDockOpen && <SupportChatWidget docked autoStartForAccount audience="teacher" onClose={() => setSupportDockOpen(false)} />}
    </PortalShell>
  )
}

function AdminInterviewRecordings({ interview }) {
  const sessionId = interview?.recordingSessionId
  const [recordingResult, setRecordingResult] = useState({ sessionId: null, items: [], error: '' })
  const [recordingUrls, setRecordingUrls] = useState({})
  const [loadingIndex, setLoadingIndex] = useState(null)
  const [recordingError, setRecordingError] = useState('')
  const recordings = recordingResult.sessionId === sessionId ? recordingResult.items : []
  const loading = Boolean(sessionId && recordingResult.sessionId !== sessionId)
  const displayedError = recordingError || (recordingResult.sessionId === sessionId ? recordingResult.error : '')

  useEffect(() => {
    let active = true
    if (!sessionId) return () => { active = false }
    import('./teacherInterviewMedia.js')
      .then(({ fetchAdminTeacherInterviewRecordings }) => fetchAdminTeacherInterviewRecordings(sessionId))
      .then((items) => { if (active) setRecordingResult({ sessionId, items, error: '' }) })
      .catch((loadError) => { if (active) setRecordingResult({ sessionId, items: [], error: loadError.message }) })
    return () => { active = false }
  }, [sessionId])

  const openRecording = async (recording) => {
    setLoadingIndex(recording.question_index)
    setRecordingError('')
    try {
      const { createAdminInterviewRecordingUrl } = await import('./teacherInterviewMedia.js')
      const url = await createAdminInterviewRecordingUrl(recording.storage_path)
      setRecordingUrls((current) => ({ ...current, [`${sessionId}-${recording.question_index}`]: url }))
    } catch (loadError) {
      setRecordingError(loadError.message)
    } finally {
      setLoadingIndex(null)
    }
  }

  return (
    <div className="admin-interview-recordings">
      <div className="admin-interview-recordings__heading"><div><span className="portal-kicker">Private applicant audio</span><h3>Recorded answers</h3></div><span>{interview?.recordingCount || recordings.length || 0} recordings</span></div>
      {!sessionId && <div className="admin-interview-recordings__notice"><AudioLines size={19} /><span><strong>Audio is not available for this application.</strong><small>{interview?.recordingNotice || 'This application was submitted before secure recorded interviews were enabled.'}</small></span></div>}
      {loading && <div className="admin-interview-recordings__loading"><i /> Loading private recordings…</div>}
      {displayedError && <div className="portal-error" role="alert">{displayedError}</div>}
      {!loading && recordings.length > 0 && <div className="admin-interview-recordings__list">{recordings.map((recording) => <article key={recording.question_index}><div><span>Answer {recording.question_index + 1} · {recording.stage}</span><strong>{recording.question}</strong><small>{Math.floor(recording.duration_seconds / 60)}:{String(recording.duration_seconds % 60).padStart(2, '0')} · {(recording.byte_size / 1024).toFixed(0)} KB</small></div>{recordingUrls[`${sessionId}-${recording.question_index}`] ? <audio controls src={recordingUrls[`${sessionId}-${recording.question_index}`]}>Recorded answer playback is not supported by this browser.</audio> : <button type="button" onClick={() => openRecording(recording)} disabled={loadingIndex === recording.question_index}><Volume2 size={15} /> {loadingIndex === recording.question_index ? 'Opening…' : 'Listen securely'}</button>}</article>)}</div>}
    </div>
  )
}

/* Families and teachers without a mailbox still chat: their dashboard
   widget keys the thread to a synthetic local address built from the
   account id (see SupportChatWidget), so every admin entry point must open
   that same key. Module scope on purpose - the profile views are siblings
   of AdminDashboard, and calling a helper defined inside it threw
   ReferenceError on click, which is why the owner's "Chat on Website"
   button appeared dead (2026-11-09). */
function chatKeyForAccount(account) {
  return account?.email || (account?.id ? `${account.id}@tutorpro.local` : account?.loginId || '')
}

export function AdminTeacherProfile({ teacher, onBack, onStatusChange, onRemove, processing, error, onOpenChat }) {
  const [pesoRate, setPesoRate] = useState(350)
  const [savingRate, setSavingRate] = useState(false)

  const profile = teacher?.teacher || {}

  useEffect(() => {
    if (profile?.pesoRate) {
      setPesoRate(profile.pesoRate)
    }
  }, [teacher])

  try {
    const credentials = Array.isArray(profile.credentials) ? profile.credentials : []
    const availabilitySlots = Array.isArray(profile.availabilitySlots) ? profile.availabilitySlots : []
    const teacherBookings = getBookings({ teacherId: teacher?.id }) || []
    const completedLessons = teacherBookings.filter((booking) => booking.status === 'completed' || booking.status === 'absent').length
    const rate = Number.isFinite(Number(profile.pesoRate)) ? Number(profile.pesoRate) : 350
    const regularCompletedBookings = teacherBookings.filter((booking) => !booking.isTrialClass && (booking.status === 'completed' || booking.status === 'absent'))
    const regularSlotsCount = regularCompletedBookings.reduce((acc, b) => acc + (b.duration || 25) / 25, 0)
    
    const trialCompletedBookings = teacherBookings.filter((booking) => booking.isTrialClass && (booking.status === 'completed' || booking.status === 'absent'))
    const trialEnrolledCount = trialCompletedBookings.filter(b => b.trialEnrolled).length
    const trialNotEnrolledCount = trialCompletedBookings.filter(b => !b.trialEnrolled).length

    const computedEarnings = (regularSlotsCount * rate) + (trialEnrolledCount * 100) + (trialNotEnrolledCount * 40)
    const estimatedEarnings = Number.isFinite(computedEarnings) ? computedEarnings : 0
    const interview = profile.interview || null
    const recommendationClass = interview?.overallRecommendation?.startsWith('Strong') ? 'strong' : interview?.overallRecommendation?.startsWith('Consider') ? 'consider' : 'review'

    const handleSavePesoRate = async () => {
      setSavingRate(true)
      try {
        const updated = updateAccount(teacher.id, {
          teacher: {
            ...profile,
            pesoRate: Number(pesoRate)
          }
        })
        if (cloudSyncEnabled()) {
          await updateCloudProfile(updated)
        }
        alert("Teacher's Peso Rate successfully saved!")
      } catch (err) {
        alert("Failed to save peso rate: " + err.message)
      } finally {
        setSavingRate(false)
      }
    }

    return (
      <div className="portal-view admin-teacher-profile-view">
        <div className="admin-profile-backbar"><button onClick={onBack}><ChevronLeft size={17} /> Back to teachers</button><span><ShieldCheck size={15} /> Administrator profile view</span></div>
        {error && <div className="portal-error" role="alert">{error}</div>}
        <section className="admin-teacher-profile-hero">
          <ProfilePhoto accountId={teacher?.id} name={teacher?.fullName} className="admin-teacher-profile-photo" />
          <div><StatusBadge status={teacher?.status || 'pending'} /><h1>{onOpenChat ? <button type="button" className="chat-name-button" title={`Message ${teacher?.fullName || 'this teacher'}`} onClick={() => onOpenChat(teacher?.email || teacher?.loginId, teacher?.fullName)}>{teacher?.fullName || 'New Teacher'}</button> : (teacher?.fullName || 'New Teacher')}</h1><p>{profile.specialization || 'Specialization not provided'} · {Number(profile.experience) || 0} years experience</p><div className="profile-tags"><span><Star size={13} /> {profile.rating || 'New'} rating</span><span><Video size={13} /> {profile.lessonsCompleted || completedLessons} lessons</span></div></div>
          <div className="admin-teacher-profile-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            
            {/* NATIVE INTER-WEBSITE CHAT BUTTON */}
            <button
              type="button"
              onClick={() => onOpenChat?.(chatKeyForAccount(teacher), teacher?.fullName)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: '#bce94e',
                color: '#090510',
                fontWeight: '850',
                border: 'none',
                borderRadius: '8px',
                padding: '6px 12px',
                fontSize: '0.956rem',
                cursor: 'pointer'
              }}
            >
              <MessageSquareText size={15} /> 💬 Chat on Website
            </button>

            <button 
              type="button" 
              onClick={async () => {
                const bodyText = prompt(`Send a direct email message to ${teacher?.fullName} (${teacher?.email || teacher?.loginId}):`);
                if (!bodyText?.trim()) return;
                try {
                  const { supabase } = await import('./supabaseClient.js');
                  const { data, error: invokeError } = await supabase.functions.invoke('mass-announcement', {
                    body: {
                      subject: "Message from TutorPro Administration",
                      body: bodyText.trim(),
                      recipientEmail: (teacher?.email || teacher?.loginId || '').includes('@')
                        ? (teacher?.email || teacher?.loginId)
                        : ''
                    }
                  });
                  if (invokeError || data?.error) throw new Error(invokeError?.message || data?.error || 'Failed to send email');
                  // Do not claim success when nothing was actually delivered.
                  if (Number(data?.recipients) === 0) {
                    throw new Error(`${teacher?.fullName || 'This teacher'} has no email address on file, so nothing was sent.`);
                  }
                  alert(`Message successfully emailed to ${teacher?.fullName}!`);
                } catch(err) {
                  alert("Failed to send message: " + err.message);
                }
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '6px 12px', fontSize: '0.956rem', cursor: 'pointer' }}
            >
              <Send size={15} /> Send Email
            </button>

            {teacher?.status !== 'approved' && <button className="approve" onClick={() => onStatusChange(teacher?.id, 'approved')} disabled={processing}><UserCheck size={16} /> {processing ? 'Saving…' : 'Approve teacher'}</button>}
            {teacher?.status === 'approved' && <button className="suspend" onClick={() => onStatusChange(teacher?.id, 'suspended')} disabled={processing}><Ban size={16} /> Suspend</button>}
            {teacher?.status !== 'rejected' && !teacher?.systemProfile && <button className="reject" onClick={() => onStatusChange(teacher?.id, 'rejected')} disabled={processing}><XCircle size={16} /> Reject</button>}
            {!teacher?.systemProfile && onRemove && <button className="delete" onClick={() => onRemove(teacher)} disabled={processing}><Trash2 size={16} /> Delete profile</button>}
          </div>
        </section>
      <div className="admin-teacher-profile-grid">
        <section className="portal-card"><span className="portal-kicker">Professional profile</span><h2>About the teacher</h2><p className="teacher-bio">{profile.bio || 'The teacher has not added a biography yet.'}</p><div className="profile-info-row profile-info-row--three"><div><span>Education</span><strong>{profile.education || 'Not provided'}</strong></div><div><span>Languages</span><strong>{profile.languages || 'Not provided'}</strong></div><div><span>Curriculum</span><strong>{profile.specialization || 'Not provided'}</strong></div></div></section>
        <section className="portal-card admin-teacher-media"><span className="portal-kicker">Public introduction</span><h2>Introduction video</h2><IntroVideo accountId={teacher.id} compact /><p>Visible to parents on the public teacher profile.</p></section>
        <section className="portal-card"><span className="portal-kicker">Teaching access</span><h2>Availability & classroom</h2><dl className="admin-teacher-detail-list"><div><dt>Weekly slots</dt><dd>{availabilitySlots.length} × 30 min</dd></div><div><dt>Class platform</dt><dd>{profile.classroom?.platform === 'voov' ? 'VooV' : 'Zoom / TutorPro Classroom'}</dd></div><div><dt>Confirmed bookings</dt><dd>{teacherBookings.filter((booking) => booking.status === 'confirmed').length}</dd></div><div><dt>Completed/Absent lessons</dt><dd>{completedLessons} classes</dd></div><div style={{ background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '6px', gridColumn: '1/-1' }}><dt style={{ fontSize: '0.956rem', color: '#b9adc7' }}>Earnings Breakdown</dt><dd style={{ fontSize: '0.956rem', color: '#fff', textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '4px' }}><span>Regular: {regularSlotsCount} slots × ₱{rate} = ₱{(regularSlotsCount * rate).toLocaleString()}</span><span>Trial Enrolled: {trialEnrolledCount} × ₱100 = ₱{(trialEnrolledCount * 100).toLocaleString()}</span><span>Trial Not Enrolled: {trialNotEnrolledCount} × ₱40 = ₱{(trialNotEnrolledCount * 40).toLocaleString()}</span></dd></div><div><dt style={{ color: '#10b981', fontWeight: 'bold' }}>Estimated Earnings</dt><dd style={{ color: '#10b981', fontWeight: 'black', fontSize: '1.3rem' }}>₱{estimatedEarnings.toLocaleString()}</dd></div></dl>
          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
            <label style={{ display: 'block', fontSize: '0.934rem', fontWeight: 'bold', color: '#b9adc7', marginBottom: '6px' }}>Configure Peso Rate (PHP per completed/absent class)</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <span style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', padding: '0 10px', borderRadius: '8px', color: '#b9adc7', fontSize: '1rem' }}>₱</span>
              <input 
                type="number" 
                value={pesoRate}
                onChange={(e) => setPesoRate(e.target.value)}
                style={{
                  flex: 1,
                  background: 'rgba(0,0,0,0.2)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  color: '#fff',
                  fontSize: '1rem',
                  outline: 'none'
                }}
              />
              <button
                onClick={handleSavePesoRate}
                disabled={savingRate}
                style={{
                  background: '#bce94e',
                  color: '#090510',
                  fontWeight: '850',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontSize: '0.956rem',
                  cursor: 'pointer'
                }}
              >
                {savingRate ? 'Saving...' : 'Save Rate'}
              </button>
            </div>
          </div>
        </section>
        <section className="portal-card"><span className="portal-kicker">Verification</span><h2>Submitted credentials</h2>{credentials.length ? <ul className="admin-credential-list">{credentials.map((credential, index) => <li key={credential} style={{ display: 'block', margin: '4px 0' }}><button type="button" onClick={async () => { try { const record = await getProfileMedia(teacher.id, `credential-${index}`); if (record?.blob) { const objectUrl = URL.createObjectURL(record.blob); window.open(objectUrl, '_blank'); } else { alert("This credential file binary has not been uploaded yet or is empty."); } } catch(err) { alert("Error opening file: " + err.message); } }} style={{ background: 'transparent', border: 'none', color: '#bce94e', cursor: 'pointer', textDecoration: 'underline', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.956rem', padding: '0', fontWeight: 'bold' }}><ShieldCheck size={15} /> {credential} (Click to View File)</button></li>)}</ul> : <EmptyState icon={ShieldCheck} title="No credentials submitted" text="The teacher has not uploaded credential names yet." />}</section>
      </div>
      <section className="portal-card admin-interview-review">
        <div className="admin-interview-heading">
          <div>
            <span className="portal-kicker">Required first-round screening</span>
            <h2>AI teacher interview</h2>
            <p>Internal evaluation and full applicant transcript. Never shown to the applicant.</p>
          </div>
          {interview?.recordingStatus === 'secure-upload-unavailable' || interview?.recordingStatus === 'secure-upload-skipped' ? (
            <span className="interview-audio-missing" title={interview.recordingNotice || 'Private audio was not stored for this interview'}>Private audio not stored - run teacher_interview_recordings.sql in Supabase</span>
          ) : null}
          {interview ? (
            <span className={`interview-recommendation interview-recommendation--${recommendationClass}`}>{interview.overallRecommendation}</span>
          ) : (
            <span className="interview-recommendation interview-recommendation--review">Not completed</span>
          )}
        </div>
        {interview ? (
          <>
            <div className="admin-interview-metrics">
              <div>
                <span>English proficiency</span>
                <strong>{interview.englishProficiency?.band || 'Needs review'}</strong>
                <small>{interview.englishProficiency?.justification}</small>
              </div>
              <div>
                <span>Live micro-demo</span>
                <strong>{interview.liveDemo?.band || 'Needs review'}</strong>
                <small>{interview.liveDemo?.justification}</small>
              </div>
              <div>
                <span>Availability</span>
                <strong>Applicant statement</strong>
                <small>{interview.availability || 'Not stated'}</small>
              </div>
            </div>
            <div className="admin-interview-evidence">
              <div>
                <h3>Strengths</h3>
                {Array.isArray(interview.strengths) && interview.strengths.length ? (
                  <ul>
                    {interview.strengths.map((item) => (
                      <li key={item}><CheckCircle2 size={14} /> {item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No strengths were extracted automatically.</p>
                )}
              </div>
              <div>
                <h3>Concerns / gaps</h3>
                {Array.isArray(interview.concerns) && interview.concerns.length ? (
                  <ul>
                    {interview.concerns.map((item) => (
                      <li key={item}><XCircle size={14} /> {item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>No specific concerns were flagged.</p>
                )}
              </div>
            </div>
            <div className="admin-interview-next">
              <strong>Suggested next step</strong>
              <p>{interview.suggestedNextStep}</p>
              <small>Evaluation source: {interview.source === 'ai-evaluator' ? 'AI evaluator' : 'Structured fallback — human review required'} · Completed {interview.completedAt ? new Date(interview.completedAt).toLocaleString('en') : 'recently'}</small>
            </div>
            <AdminInterviewRecordings interview={interview} />
            <details className="admin-interview-transcript">
              <summary>Open complete interview transcript ({Array.isArray(interview.transcript) ? interview.transcript.length : 0} responses)</summary>
              <div>
                {Array.isArray(interview.transcript) && interview.transcript.map((item, index) => (
                  <article key={`${item.stage}-${index}`}>
                    <span>{item.stage}</span>
                    <h4>{item.question}</h4>
                    <p>{item.answer}</p>
                  </article>
                ))}
              </div>
            </details>
          </>
        ) : (
          <div className="admin-interview-empty">
            <Bot size={27} />
            <strong>No interview record</strong>
            <span>Teacher accounts created directly by an administrator may not include an applicant interview.</span>
          </div>
        )}
      </section>
      <section className="portal-card classroom-launch-list"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Teacher activity</span><h2>Recent bookings</h2></div></div>{teacherBookings.length ? teacherBookings.slice(0, 5).map((booking) => <BookingCard key={booking.id} booking={booking} showStudent />) : <EmptyState icon={CalendarDays} title="No bookings yet" text="Teacher bookings will appear here." />}</section>
    </div>
  )
  } catch (renderError) {
    console.error("Render error inside AdminTeacherProfile: ", renderError)
    return (
      <div className="role-error-card" style={{ padding: '30px', background: '#110925', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff', margin: '20px' }}>
        <h2 style={{ fontSize: '1.562rem', color: '#ff4d4d', fontWeight: 'bold', marginBottom: '10px' }}>⚠️ Layout Evaluation Exception</h2>
        <p style={{ color: '#b9adc7', fontSize: '1.075rem', marginBottom: '15px' }}>
          TutorPro Online English was unable to compile the teacher profile layout. Detail description:
        </p>
        <pre style={{ background: 'rgba(0,0,0,0.3)', padding: '12px', borderRadius: '8px', fontSize: '1rem', color: '#ff4d4d', overflowX: 'auto', border: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'pre-wrap' }}>
          {renderError.stack || renderError.message}
        </pre>
        <button onClick={onBack} className="portal-primary-button" style={{ marginTop: '15px' }}>Return to Admin</button>
      </div>
    )
  }
}

export function AdminStudentProfile({ account, learnerId, onBack, onStatusChange, onGoalChange, onRemove, processing, error, teachers = [], onOpenChat, onAccountChange }) {
  const learners = (account.children?.length ? account.children : account.child ? [account.child] : []).filter(Boolean)
  const learner = learners.find((item) => item.id === learnerId) || learners[0] || {
    id: `incomplete-${account.id}`,
    name: 'Incomplete student profile',
    year: 'Not provided',
    curriculum: 'Not provided',
    goal: 'Profile setup required',
    frequency: 'Not provided',
    accessStatus: 'incomplete',
    progress: 0,
    streak: 0,
    lessonsCompleted: 0,
    achievements: [],
    incomplete: true,
  }
  const isIncomplete = Boolean(learner.incomplete || !learners.length)
  const effectiveStatus = account.status === 'suspended' ? 'suspended' : learner.accessStatus || 'active'
  const learnerBookings = getBookings({ studentId: account.id }).filter((booking) => booking.learnerId ? booking.learnerId === learner.id : learner === learners[0])
  const completedLessons = learnerBookings.filter((booking) => booking.status === 'completed').length
  const [parentNameDraft, setParentNameDraft] = useState(account.parentName || '')
  const [parentNameError, setParentNameError] = useState('')
  const [parentNameSaved, setParentNameSaved] = useState(false)
  const [goalDraft, setGoalDraft] = useState(learner.goal || '')
  const [goalError, setGoalError] = useState('')
  const [goalSaved, setGoalSaved] = useState(false)

  const [paidBalance, setPaidBalance] = useState(typeof account.paidLessonsBalance === 'number' ? account.paidLessonsBalance : 0)
  const [savingBalance, setSavingBalance] = useState(false)
  const [balanceSaved, setBalanceSaved] = useState(false)
  const [enrollmentSaving, setEnrollmentSaving] = useState(false)
  const [enrollmentSaved, setEnrollmentSaved] = useState(false)
  const [enrollmentStatus, setEnrollmentStatus] = useState(learner.enrollmentStatus || (learner.trialClass ? 'trial' : 'enrolled'))

  const saveParentName = async () => {
    const name = parentNameDraft.trim()
    setParentNameError('')
    setParentNameSaved(false)
    if (name.length < 2 || name.length > 100) {
      setParentNameError('Enter the parent or guardian name (2–100 characters).')
      return
    }
    try {
      /* Admin-editable, cloud-backed: this changes the profile row's
         parent_name, so the Students list, emails and future dashboard
         refreshes all use the same name. */
      const updated = updateAccount(account.id, { parentName: name, fullName: name })
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      onAccountChange?.(updated)
      setParentNameSaved(true)
      window.setTimeout(() => setParentNameSaved(false), 2200)
    } catch (caught) {
      setParentNameError(caught.message)
    }
  }

  const handleSaveBalance = async () => {
    setSavingBalance(true)
    setBalanceSaved(false)
    try {
      const updated = updateAccount(account.id, { paidLessonsBalance: Number(paidBalance) })
      if (cloudSyncEnabled()) {
        await updateCloudProfile(updated)
      }
      setBalanceSaved(true)
      window.setTimeout(() => setBalanceSaved(false), 2000)
    } catch (err) {
      alert("Failed to save booking credits: " + err.message)
    } finally {
      setSavingBalance(false)
    }
  }

  const updateEnrollmentStatus = async (nextStatus) => {
    if (isIncomplete || nextStatus === enrollmentStatus) return
    setEnrollmentSaving(true)
    setEnrollmentSaved(false)
    try {
      const updated = updateStudentProfile(account.id, {
        enrollmentStatus: nextStatus,
        trialClass: nextStatus === 'trial',
        enrolledAt: nextStatus === 'enrolled' ? new Date().toISOString() : learner.enrolledAt || '',
      }, learner.id)
      if (cloudSyncEnabled()) await updateCloudProfile(updated)
      setEnrollmentStatus(nextStatus)
      setEnrollmentSaved(true)
      window.setTimeout(() => setEnrollmentSaved(false), 2200)
    } catch (err) {
      alert('Failed to update enrollment status: ' + err.message)
    } finally {
      setEnrollmentSaving(false)
    }
  }

  useEffect(() => {
    setEnrollmentStatus(learner.enrollmentStatus || (learner.trialClass ? 'trial' : 'enrolled'))
  }, [learner.enrollmentStatus, learner.trialClass])

  useEffect(() => {
    if (typeof account.paidLessonsBalance === 'number') {
      setPaidBalance(account.paidLessonsBalance)
    }
  }, [account])

  const [assignedTeacherId, setAssignedTeacherId] = useState(learner.assignedTeacherId || '')

  const handleSaveAssignedTeacher = async (teacherId) => {
    const selectedTeacher = teachers.find(t => t.id === teacherId);
    const teacherName = selectedTeacher ? selectedTeacher.fullName : '';
    try {
      const updated = updateStudentProfile(account.id, { 
        assignedTeacherId: teacherId,
        assignedTeacherName: teacherName
      }, learner.id);
      
      if (cloudSyncEnabled()) {
        await updateCloudProfile(updated)
      }
      setAssignedTeacherId(teacherId);
      alert(`Successfully assigned ${teacherName || 'None'} to ${learner.name}!`);
    } catch (err) {
      alert("Failed to assign teacher: " + err.message);
    }
  }

  const saveGoal = async () => {
    const goal = goalDraft.trim()
    if (goal.length < 3 || goal.length > 180) {
      setGoalError('Type a learning goal between 3 and 180 characters.')
      return
    }
    setGoalError('')
    setGoalSaved(false)
    try {
      await onGoalChange(account.id, learner.id, goal)
      setGoalSaved(true)
      window.setTimeout(() => setGoalSaved(false), 2200)
    } catch (saveError) {
      setGoalError(saveError.message)
    }
  }

  return (
    <div className="portal-view admin-student-profile-view">
      <div className="admin-profile-backbar"><button onClick={onBack}><ChevronLeft size={17} /> Back to students</button><span><ShieldCheck size={15} /> Administrator profile view</span></div>
      {error && <div className="portal-error" role="alert">{error}</div>}
      <section className="admin-student-profile-hero">
        <ProfilePhoto accountId={`${account.id}-${learner.id}`} name={learner.name} className="admin-student-profile-photo" />
        <div><StatusBadge status={effectiveStatus} /><h1>{learner.name}</h1><p>{learner.year} · {learner.curriculum} English</p><div className="profile-tags"><span><Star size={13} /> {learner.level || 'Building foundations'}</span><span><Flame size={13} /> {learner.streak || 0} day streak</span></div></div>
        <div className="admin-teacher-profile-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* WEBPAGE CHAT TRIGGER */}
          <button
            type="button"
            onClick={() => onOpenChat?.(chatKeyForAccount(account), account.parentName)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: '#bce94e',
              color: '#090510',
              fontWeight: '850',
              border: 'none',
              borderRadius: '8px',
              padding: '6px 12px',
              fontSize: '0.956rem',
              cursor: 'pointer'
            }}
          >
            <MessageSquareText size={15} /> 💬 Chat on Website
          </button>
          {!isIncomplete && effectiveStatus === 'active' && <button className="suspend" onClick={() => onStatusChange(account.id, learner.id, 'suspended')} disabled={processing}><Ban size={16} /> Suspend profile</button>}
          {!isIncomplete && effectiveStatus === 'suspended' && <button className="approve" onClick={() => onStatusChange(account.id, learner.id, 'active')} disabled={processing}><UserCheck size={16} /> Restore profile</button>}
          <button className="reject" onClick={() => onRemove({ account, learner })} disabled={processing}><Trash2 size={16} /> Remove registration</button>
        </div>
      </section>
      {isIncomplete && <div className="student-profile-suspension"><GraduationCap size={20} /><div><strong>This registration is incomplete</strong><span>Open the student account and add the learner name, school year, curriculum and learning goal.</span></div></div>}
      <div className="admin-student-profile-grid">
        <RecoveryEmailCard
          account={account}
          adminFor={account}
          onSaved={(stored) => {
            /* Write it into the dashboard's own copy of this family too,
               or the next visit to this page shows an empty box and the
               save looks like it never happened. */
            try { updateLocalAccount(account.id, { recoveryEmail: stored }) } catch { /* local copy may be read-only */ }
          }}
        />
        <section className="portal-card admin-parent-name-card">
          <span className="portal-kicker">Family account</span>
          <h2>Edit parent or guardian name</h2>
          <p>Change the name shown in Students, bookings, messages and email notifications. This does not change the parent’s login.</p>
          <label className="recovery-email-card__field"><span>Parent / guardian name</span><input value={parentNameDraft} maxLength="100" onChange={(event) => { setParentNameDraft(event.target.value); setParentNameError(''); setParentNameSaved(false) }} /></label>
          {parentNameError && <div className="portal-error" role="alert">{parentNameError}</div>}
          {parentNameSaved && <span className="saved-label"><Check size={14} /> Parent name saved to Supabase.</span>}
          <button type="button" className="portal-primary-button" onClick={saveParentName}>Save parent name</button>
        </section>
        <section className="portal-card"><span className="portal-kicker">Family account</span><h2>Parent and login details</h2><dl className="admin-teacher-detail-list"><div><dt>Parent / guardian</dt><dd>{account.parentName || 'Not provided'}</dd></div><div><dt>Account login</dt><dd>{account.loginId || account.email || 'Not provided'}</dd></div><div><dt>Recovery email</dt><dd>{account.recoveryEmail || (recoveryStateFor(account).loginIsReal ? `${account.loginId || account.email} (login)` : 'None - this family cannot reset their password')}</dd></div><div><dt>Account status</dt><dd>{account.status || 'active'}</dd></div><div><dt>Students in family</dt><dd>{learners.length}</dd></div></dl></section>
        <section className="portal-card admin-enrollment-card"><div><span className="portal-kicker">Trial & enrollment</span><h2>Student class stage</h2><p>Mark whether this learner is still on a trial class or already enrolled. This helps admin and teacher payout review.</p></div>{enrollmentSaved && <span className="saved-label"><Check size={14} /> Saved</span>}<div className="admin-enrollment-card__options"><button type="button" className={enrollmentStatus === 'trial' ? 'active' : ''} onClick={() => updateEnrollmentStatus('trial')} disabled={enrollmentSaving || isIncomplete}><Sparkles size={16} /> Trial class</button><button type="button" className={enrollmentStatus === 'enrolled' ? 'active' : ''} onClick={() => updateEnrollmentStatus('enrolled')} disabled={enrollmentSaving || isIncomplete}><UserCheck size={16} /> Enrolled student</button></div><small>{enrollmentSaving ? 'Saving status…' : `Current stage: ${enrollmentStatus === 'trial' ? 'Trial class' : 'Enrolled student'}`}</small></section>
        <section className="portal-card admin-goal-editor"><span className="portal-kicker">Admin-only learning profile</span><div className="admin-goal-editor__heading"><div><h2>Main Learning Goal</h2><p>Type the personalised goal parents will see in their dashboard and bookings.</p></div>{goalSaved && <span className="saved-label"><Check size={14} /> Saved live</span>}</div><textarea value={goalDraft} onChange={(event) => { setGoalDraft(event.target.value); setGoalError(''); setGoalSaved(false) }} maxLength="180" placeholder="e.g. Speak confidently in complete sentences and prepare for the school interview" disabled={isIncomplete || processing} />{goalError && <div className="portal-error" role="alert">{goalError}</div>}<div className="admin-goal-editor__actions"><small>{goalDraft.length}/180 characters · Only administrators can edit this field</small><button className="portal-primary-button" onClick={saveGoal} disabled={!onGoalChange || isIncomplete || processing || goalDraft.trim() === (learner.goal || '').trim()}><Check size={15} /> {processing ? 'Saving…' : 'Save goal live'}</button></div><dl className="admin-teacher-detail-list"><div><dt>Lesson rhythm</dt><dd>{learner.frequency || 'Not provided'}</dd></div><div><dt>Progress</dt><dd>{learner.progress || 0}%</dd></div><div><dt>Game stars</dt><dd>{learner.gameStars || 0}</dd></div></dl></section>
        <section className="portal-card"><span className="portal-kicker">Learning activity</span><h2>Lessons and achievements</h2><dl className="admin-teacher-detail-list"><div><dt>Total bookings</dt><dd>{learnerBookings.length}</dd></div><div><dt>Completed lessons</dt><dd>{learner.lessonsCompleted || completedLessons}</dd></div><div><dt>Upcoming lessons</dt><dd>{learnerBookings.filter((booking) => ['pending', 'confirmed', 'ongoing'].includes(booking.status)).length}</dd></div><div><dt>Achievements</dt><dd>{learner.achievements?.length || 0}</dd></div></dl></section>
        <section className="portal-card"><span className="portal-kicker">Profile access</span><h2>Administrator controls</h2><p className="teacher-bio">Use the controls above to suspend, restore, or permanently remove this individual student registration. Other learners in the same family separate.</p></section>
        <section className="portal-card"><span className="portal-kicker">Academic Management</span><h2>Assign Specific Teacher</h2><p style={{ fontSize: '0.972rem', color: '#b9adc7', marginBottom: '12px' }}>Assign a specific teacher. Once assigned, this student will ONLY be allowed to see and book lessons with this teacher.</p>
          <div style={{ display: 'flex', gap: '8px' }}>
            <select
              value={assignedTeacherId}
              onChange={(e) => handleSaveAssignedTeacher(e.target.value)}
              style={{
                flex: 1,
                background: 'rgba(0,0,0,0.2)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '8px 12px',
                color: '#fff',
                fontSize: '1rem',
                outline: 'none'
              }}
            >
              <option value="">-- No Specific Teacher Assigned --</option>
              {teachers.map(t => (
                <option key={t.id} value={t.id}>{t.fullName}</option>
              ))}
            </select>
          </div>
        </section>

        {/* ADMIN BOOKING CREDITS CONTROL */}
        <section className="portal-card">
          <span className="portal-kicker">Tuition & Billing</span>
          <h2>Paid Session Credits</h2>
          <p style={{ fontSize: '0.972rem', color: '#b9adc7', marginBottom: '12px' }}>
            Control the number of paid slots this parent is allowed to book. Booking a lesson decrements this balance automatically.
          </p>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input 
              type="number" 
              value={paidBalance}
              onChange={(e) => { setPaidBalance(e.target.value); setBalanceSaved(false); }}
              style={{
                flex: 1,
                background: 'rgba(0,0,0,0.2)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                padding: '8px 12px',
                color: '#fff',
                fontSize: '1rem',
                outline: 'none'
              }}
            />
            <button
              onClick={handleSaveBalance}
              disabled={savingBalance}
              className="portal-primary-button"
              style={{ margin: 0, padding: '8px 16px', fontSize: '0.972rem' }}
            >
              {savingBalance ? 'Saving...' : 'Save Credits'}
            </button>
          </div>
          {balanceSaved && <span className="saved-label" style={{ display: 'block', marginTop: '6px', color: '#bce94e', fontSize: '0.972rem' }}><Check size={14} /> Credits saved successfully!</span>}
        </section>
      </div>
      <section className="portal-card classroom-launch-list"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Student activity</span><h2>Recent lessons</h2></div></div>{learnerBookings.length ? learnerBookings.slice(0, 5).map((booking) => <BookingCard key={booking.id} booking={booking} showTeacher />) : <EmptyState icon={CalendarDays} title="No lessons yet" text="Student bookings will appear here." />}</section>
    </div>
  )
}

/**
 * One support conversation, docked in the corner.
 *
 * WHY IT IS ITS OWN COMPONENT
 * ---------------------------
 * The admin dashboard had two different "message this person" behaviours
 * and neither matched the rest of the site:
 *
 *  - a name in the Students or Teachers table opened a DIRECT message, a
 *    system parents and teachers have no inbox for, so the reply could
 *    never be read;
 *  - the Message button on a student or teacher profile created a support
 *    conversation, then threw the whole page over to the support inbox -
 *    which opened whichever conversation happened to be first, because
 *    `initialConversationId` was passed to SupportInbox and SupportInbox
 *    never accepted the prop.
 *
 * Admin to parent and admin to teacher is the support conversation: both
 * sides already have a window onto it. Lifting the thread out of the inbox
 * means a name click anywhere in the admin dashboard opens that person's
 * real conversation, in the same docked panel, without leaving the page.
 */
export function SupportThreadDock({ conversationId, conversationIds = '', onClose, onChanged, fallbackName = '' }) {
  const [thread, setThread] = useState(null)
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState(null)
  const [translations, setTranslations] = useState({})
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const messagesRef = useRef(null)
  const supportAttachmentInputRef = useRef(null)

  const loadThread = useCallback(async () => {
    if (!conversationId) return
    try {
      /* One person, one thread on screen: every conversation row their
         email accumulated is fetched and the messages are merged by id,
         oldest first, so a parent who wrote from three devices still reads
         as a single continuous conversation. Replies go to conversationId,
         the newest row of the group. */
      const ids = conversationIds ? conversationIds.split(',') : [conversationId]
      const threads = await Promise.all(ids.map((id) => fetchAdminSupportThread(id)))
      const base = threads[0] || { status: 'open', messages: [] }
      const byMessageId = new Map()
      threads.forEach((thread) => (thread?.messages || []).forEach((message) => byMessageId.set(message.id, message)))
      const messages = [...byMessageId.values()].sort(
        (a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0),
      )
      setThread({ ...base, messages })
      setError('')
    } catch (loadError) {
      setError(loadError.message)
    }
  }, [conversationId, conversationIds])

  useEffect(() => {
    let active = true
    const refresh = async () => { if (active) await loadThread() }
    refresh()
    const interval = window.setInterval(refresh, 5000)
    return () => { active = false; window.clearInterval(interval) }
  }, [loadThread])

  useEffect(() => {
    const element = messagesRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [thread?.messages?.length])

  /* Incoming Chinese is translated for the administrator only; what the
     parent wrote is always shown first, untouched. */
  useEffect(() => {
    if (!thread?.messages?.length) return undefined
    let active = true
    thread.messages.filter((message) => message.sender === 'parent' && !translations[message.id]).forEach(async (message) => {
      const translated = await translateSupportText(message.body, 'en')
      if (active && translated && translated.trim().toLowerCase() !== message.body.trim().toLowerCase()) {
        setTranslations((current) => ({ ...current, [message.id]: translated }))
      }
    })
    return () => { active = false }
  }, [thread?.messages, translations])

  const reply = async (event) => {
    event.preventDefault()
    if (!conversationId || (!draft.trim() && !attachment)) return
    setSending(true)
    setError('')
    const messageText = draft.trim()
    try {
      if (attachment) await uploadAdminSupportAttachment(conversationId, attachment, messageText)
      else await sendAdminSupportMessage(conversationId, messageText)
      setDraft('')
      setAttachment(null)
      if (supportAttachmentInputRef.current) supportAttachmentInputRef.current.value = ''
      await loadThread()
      onChanged?.()

      /*
       * Tell the parent or teacher, in ONE language. /api/notify/support
       * deploys with every push and uses the language on the conversation;
       * the old `support-notification` Edge Function sent English with a
       * Chinese paragraph underneath to everybody.
       */
      if (cloudSyncEnabled() && supabase) {
        try {
          await notifySupportReply(conversationId, messageText || 'Shared a support file attachment.')
        } catch (notiError) {
          console.warn('Support email notification failed to send:', notiError)
        }
      }
    } catch (sendError) {
      setError(sendError.message)
    } finally {
      setSending(false)
    }
  }

  const chooseSupportAttachment = (event) => {
    const file = event.target.files?.[0] || null
    if (file && file.size > (3 * 1024 * 1024)) {
      setError('Keep support attachments under 3 MB.')
      event.target.value = ''
      return
    }
    setAttachment(file)
    setError('')
  }

  const toggleStatus = async () => {
    if (!thread) return
    setSending(true)
    try {
      await setSupportConversationStatus(thread.id, thread.status === 'closed' ? 'open' : 'closed')
      await loadThread()
      onChanged?.()
    } catch (statusError) {
      setError(statusError.message)
    } finally {
      setSending(false)
    }
  }

  if (!conversationId) return null

  /* The panel only draws once there is a thread: the wrapper carries the
     docked `position: fixed` styling, so an empty one is a blank white box
     floating in the corner. While it loads, a small card says so. */
  if (!thread) {
    return (
      <div className="support-admin-thread support-admin-thread--docked support-admin-thread--loading">
        <header><div><span>{initials(fallbackName || '—')}</span><div><strong>{fallbackName || 'Opening conversation'}</strong><small>Loading the conversation…</small></div></div><button type="button" className="support-admin-dismiss" onClick={onClose} aria-label="Close this chat"><X size={18} /></button></header>
        <div className="support-admin-messages">{error ? <div className="portal-error" role="alert">{error}</div> : <div className="support-inbox-empty">Loading…</div>}</div>
      </div>
    )
  }

  return (
    <div className="support-admin-thread support-admin-thread--docked">
      <header><div><span>{initials(thread.parentName)}</span><div><strong>{thread.parentName}</strong><small>{thread.email} · {/^zh/.test(thread.language) ? 'Chinese' : thread.language || 'English'}</small></div></div><button onClick={toggleStatus} disabled={sending}>{thread.status === 'closed' ? 'Reopen' : 'Close conversation'}</button><button type="button" className="support-admin-dismiss" onClick={onClose} aria-label="Close this chat"><X size={18} /></button></header>
      <div className="support-admin-messages" ref={messagesRef}>{thread.messages?.map((message) => <div className={`support-admin-message support-admin-message--${message.sender}`} key={message.id}><small>{message.sender === 'admin' ? 'TutorPro Admin' : thread.parentName}</small><p>{message.body}</p>{translations[message.id] && <p className="support-admin-translation"><Languages size={12} /> {translations[message.id]}</p>}{message.attachment && <button className="support-admin-attachment" onClick={() => downloadSupportAttachment(message.attachment).catch((downloadError) => setError(downloadError.message))}><Paperclip size={13} /><span>{message.attachment.name}</span><Download size={13} /></button>}<time>{new Date(message.createdAt).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>)}</div>
      {error && <div className="portal-error" role="alert">{error}</div>}
      <form onSubmit={reply}>{attachment && <div className="support-admin-selected-file"><Paperclip size={13} /><span>{attachment.name}</span><button type="button" onClick={() => { setAttachment(null); if (supportAttachmentInputRef.current) supportAttachmentInputRef.current.value = '' }}><X size={13} /></button></div>}<label className="support-admin-file-button" title="Upload attachment"><FileUp size={18} /><input ref={supportAttachmentInputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf,text/plain,.jpg,.jpeg,.png,.webp,.pdf,.txt" onChange={chooseSupportAttachment} /></label><textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); reply(event) } }} placeholder={/^zh/.test(thread.language) ? '用中文或英文回复家长…' : 'Reply to the parent…'} maxLength="1000" /><button type="submit" disabled={sending || (!draft.trim() && !attachment)}><Send size={17} /> {sending ? 'Sending…' : 'Send reply'}</button></form>
    </div>
  )
}

export function SupportInbox({ onUnreadChange, initialConversationId = '' }) {
  const [conversations, setConversations] = useState([])
  const [selectedId, setSelectedId] = useState(initialConversationId)
  /* The inbox opens the first conversation for you on load, which is right
     the first time and wrong afterwards: closing the panel re-selected that
     same conversation on the next refresh, so the close button looked
     broken. This records that the admin chose to close it. */
  const [threadDismissed, setThreadDismissed] = useState(false)
  const [query, setQuery] = useState('')
  /* Bot fuzzers filled the inbox with random-token names (owner,
     2026-11-02). Suspected spam stays out of the list by default but is
     never deleted - one toggle brings it back for checking. */
  const [showSpam, setShowSpam] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadConversations = useCallback(async () => {
    try {
      const rows = await fetchAdminSupportConversations()
      /* One slot per email address, however many conversation rows that
         person accumulated across sessions, devices and reopens. The dock
         merges their history and answers on the newest row. */
      const grouped = groupSupportConversationsByEmail(rows)
      setConversations(grouped)
      onUnreadChange?.(grouped.reduce((total, item) => total + Number(item.unread_total || 0), 0))
      setError('')
      /* `initialConversationId` is a conversation opened from elsewhere in
         the admin dashboard. The prop was already being passed before
         SupportInbox accepted it, so the inbox used to ignore it and show
         whichever conversation happened to be first. It may name an older
         row of a group, so match against every id the group carries. */
      if (!selectedId && !threadDismissed) {
        const target = grouped.find((group) => group.ids.includes(initialConversationId))
        const openFirst = target?.id || grouped[0]?.id
        if (openFirst) setSelectedId(openFirst)
      }
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }, [initialConversationId, onUnreadChange, selectedId, threadDismissed])

  useEffect(() => {
    let active = true
    const refresh = async () => { if (active) await loadConversations() }
    refresh()
    const interval = window.setInterval(refresh, 5000)
    return () => { active = false; window.clearInterval(interval) }
  }, [loadConversations])

  const selectConversation = (conversationId) => {
    setThreadDismissed(false)
    setSelectedId(conversationId)
  }

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = conversations.filter((item) => !normalizedQuery
    || item.parent_name?.toLowerCase().includes(normalizedQuery)
    || item.email?.toLowerCase().includes(normalizedQuery)
    || item.last_message?.toLowerCase().includes(normalizedQuery))
  const looksLikeBotName = (value = '') => {
    const trimmed = String(value).trim()
    return !/\s/.test(trimmed) && /[^aeiouAEIOU\s'’.-]{6,}/.test(trimmed)
  }
  const spamCount = filtered.filter((item) => looksLikeBotName(item.parent_name)).length
  const visible = showSpam ? filtered : filtered.filter((item) => !looksLikeBotName(item.parent_name))
  const selected = conversations.find((item) => item.id === selectedId)

  return (
    /*
     * The docked panel is rendered OUTSIDE .portal-view on purpose.
     *
     * .portal-view carries `transform: matrix(1,0,0,1,0,0)` and
     * `filter: blur(0px)` from the motion layer. They are identity values
     * and change nothing visually, but ANY transform or filter other than
     * `none` makes an element the containing block for its
     * `position: fixed` descendants. Nested inside, the panel measured
     * itself against .portal-view instead of the screen: on a 390px phone
     * it came out 366px wide and hung 148px below the bottom of the
     * viewport.
     */
    <>
    <div className="portal-view support-inbox-view">
      <div className="portal-page-heading"><div><span className="portal-kicker">Parents & Teachers Care</span><h1>Parents/Teachers support inbox</h1><p>Reply to parents and teachers directly from TutorPro Online English.</p></div><span className="support-inbox-live"><i /> Live inbox</span></div>
      {error && <div className="portal-error" role="alert">{error}</div>}
      <section className="support-inbox">
        <aside className="support-conversation-list">
          <label><MessageSquareText size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search parent or email…" /></label>
          {spamCount > 0 && <button type="button" className="support-spam-toggle" onClick={() => setShowSpam((v) => !v)}>{showSpam ? `Hide suspected spam (${spamCount})` : `Show suspected spam (${spamCount})`}</button>}
          <div>{loading ? <div className="support-inbox-empty">Loading conversations…</div> : visible.length ? visible.map((conversation) => <button className={selectedId === conversation.id ? 'active' : ''} onClick={() => selectConversation(conversation.id)} key={conversation.id}><span>{initials(conversation.parent_name)}</span><div><strong>{conversation.parent_name}</strong><small>{conversation.last_message || conversation.email}</small><time>{new Date(conversation.updated_at).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</time></div>{Number(conversation.unread_total) > 0 && <i>{conversation.unread_total}</i>}</button>) : <div className="support-inbox-empty"><MessageSquareText size={25} /><strong>No parent messages yet</strong><span>New website conversations will appear here.</span></div>}</div>
        </aside>

      </section>
    </div>
    {selectedId && !threadDismissed ? (
      <SupportThreadDock
        key={selectedId}
        conversationId={selectedId}
        conversationIds={(selected?.ids || []).join(',')}
        fallbackName={selected?.parent_name || ''}
        onChanged={loadConversations}
        onClose={() => { setThreadDismissed(true); setSelectedId('') }}
      />
    ) : null}
    </>
  )
}


function AddTeacherDialog({ onClose, onCreated }) {
  // Generated once, outside render, so the suggestion is stable and the
  // react-hooks/purity rule stays happy.
  const [form, setForm] = useState(() => ({ fullName: '', email: '', password: suggestTemporaryPassword(), specialization: 'Both Curricula', experience: '', education: '', languages: 'English', bio: '' }))
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  /* Invitation is the default because it means the administrator never
     handles the teacher's password. The temporary-password route stays as a
     fallback for a teacher with no working email. */
  const [method, setMethod] = useState('invite')
  const [invited, setInvited] = useState('')
  // Shown after a temporary-password account is made, so the administrator
  // can copy the exact details to send the teacher.
  const [createdLogin, setCreatedLogin] = useState(null)
  const [copied, setCopied] = useState(false)

  const sendInvite = async (event) => {
    event.preventDefault()
    setError('')
    if (form.fullName.trim().length < 2) { setError('Enter the teacher\u2019s full name.'); return }
    if (!isValidEmail(form.email)) { setError('Enter a valid email address.'); return }
    setSubmitting(true)
    try {
      await inviteTeacherByEmail({
        email: form.email,
        fullName: form.fullName,
        specialization: form.specialization,
      })
      setInvited(form.email.trim().toLowerCase())
    } catch (inviteError) {
      setError(inviteError.message)
    } finally {
      setSubmitting(false)
    }
  }

  useEffect(() => {
    const closeOnEscape = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setError('')
  }

  const submit = async (event) => {
    event.preventDefault()
    const check = validateTeacherDetails(form)
    if (!check.valid) { setError(check.error); return }
    setSubmitting(true)
    try {
      /* The DATABASE login is created first, and its id is reused for the
         local copy. Writing the local copy first is what used to leave a
         teacher who could be seen, approved and booked here, but who could
         not log in from their own phone because no such account existed. */
      const created = await createTeacherWithPassword(form)
      const teacher = await createTeacherByAdmin(form, { cloudId: created.id, cloudProfile: true })
      setCreatedLogin({ email: teacher.email, password: form.password, fullName: teacher.fullName })
    } catch (createError) {
      setError(describeTeacherCreateError(createError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog add-teacher-dialog" role="dialog" aria-modal="true" aria-labelledby="add-teacher-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <div className="portal-dialog__heading"><span><UserCheck size={23} /></span><div><small>Administrator action</small><h2 id="add-teacher-title">Add a teacher</h2><p>{method === 'manual' && !invited
          ? 'Their login is created in the shared database, so they can sign in from their own phone straight away.'
          : 'Invite them by email and they set their own password. You never see or handle it.'}</p></div></div>
        {error && <div className="portal-error" role="alert">{error}</div>}

        {createdLogin ? (
          <div className="invite-sent" role="status">
            <p className="invite-sent__lead"><CheckCircle2 size={18} /> <strong>{createdLogin.fullName} can now log in</strong></p>
            <p>
              This login exists in the shared database, so it works on their own phone, tablet or computer —
              not only on this device.
            </p>
            <div className="new-login-details">
              <div><span>Website</span><strong>www.tutorpro.site</strong></div>
              <div><span>Email</span><strong>{createdLogin.email}</strong></div>
              <div><span>Temporary password</span><strong>{createdLogin.password}</strong></div>
            </div>
            <button
              type="button"
              className="portal-secondary-button"
              onClick={() => {
                navigator.clipboard?.writeText(`TutorPro teacher login\nWebsite: https://www.tutorpro.site\nEmail: ${createdLogin.email}\nTemporary password: ${createdLogin.password}\n\nPlease change your password after your first sign-in.`)
                  .then(() => setCopied(true))
                  .catch(() => setCopied(false))
              }}
            >
              {copied ? 'Copied' : 'Copy the details to send them'}
            </button>
            <p className="invite-sent__note">
              Send these to the teacher and ask them to change the password once they are in. You know this
              password, so it should not stay in use.
            </p>
            <div className="portal-dialog__actions">
              <button type="button" className="portal-primary-button" onClick={() => onCreated(null)}>Done <ArrowRight size={16} /></button>
            </div>
          </div>
        ) : invited ? (
          <div className="invite-sent" role="status">
            <p className="invite-sent__lead"><MailCheck size={18} /> <strong>Invitation sent to {invited}</strong></p>
            <p>Ask them to open the email and follow the instructions. The code is valid for about {INVITE_CODE_MINUTES} minutes.</p>
            <ol className="invite-sent__steps">
              <li>They go to <strong>Teacher portal</strong> on the website.</li>
              <li>They choose <strong>I have an invitation code</strong>.</li>
              <li>They enter the code and pick their own password.</li>
            </ol>
            <p className="invite-sent__note">
              They will appear in your teacher list as <strong>pending</strong> once they confirm. You still need to
              approve them before they can be booked, so an invitation on its own grants no access.
            </p>
            <div className="portal-dialog__actions">
              <button type="button" className="portal-secondary-button" onClick={() => { setInvited(''); setForm((current) => ({ ...current, fullName: '', email: '' })) }}>Invite another</button>
              <button type="button" className="portal-primary-button" onClick={() => onCreated(null)}>Done <ArrowRight size={16} /></button>
            </div>
          </div>
        ) : (
          <>
            <div className="invite-method" role="group" aria-label="How to add this teacher">
              <button type="button" className={method === 'invite' ? 'is-active' : ''} onClick={() => { setMethod('invite'); setError('') }}>
                Invite by email
              </button>
              <button type="button" className={method === 'manual' ? 'is-active' : ''} onClick={() => { setMethod('manual'); setError('') }}>
                Set a temporary password
              </button>
            </div>

            {method === 'invite' ? (
              <form className="admin-teacher-form" onSubmit={sendInvite}>
                <div className="admin-teacher-form__row">
                  <label><span>Full name</span><input autoFocus name="fullName" value={form.fullName} onChange={update} placeholder="Teacher name" /></label>
                  <label><span>Email address</span><input type="email" name="email" value={form.email} onChange={update} placeholder="teacher@example.com" /></label>
                </div>
                <label><span>Specialization</span><select name="specialization" value={form.specialization} onChange={update}>{TEACHER_SPECIALIZATIONS.map((option) => <option key={option}>{option}</option>)}</select></label>
                <p className="invite-explainer">
                  We email them a one-time code. They enter it on the Teacher portal and choose their own password,
                  so nobody else ever knows it. They can fill in their experience, education and biography themselves
                  once they are in.
                </p>
                <div className="portal-dialog__actions">
                  <button type="button" className="portal-secondary-button" onClick={onClose}>Cancel</button>
                  <button type="submit" className="portal-primary-button" disabled={submitting}>{submitting ? 'Sending invitation…' : 'Send invitation'} <ArrowRight size={16} /></button>
                </div>
              </form>
            ) : (
              <form className="admin-teacher-form" onSubmit={submit}>
                <p className="invite-explainer invite-explainer--warn">
                  Use this only when the teacher has no working email. You will have to pass the password to them
                  yourself, and you will know it — so ask them to change it as soon as they sign in.
                </p>
                <p className="invite-explainer">
                  The login is created in the shared database straight away, with no confirmation email, so the
                  teacher can sign in from their own phone immediately.
                </p>
                <div className="admin-teacher-form__row"><label><span>Full name</span><input autoFocus name="fullName" value={form.fullName} onChange={update} placeholder="Teacher name" /></label><label><span>Email address</span><input type="email" name="email" value={form.email} onChange={update} placeholder="teacher@example.com" /></label></div>
                <div className="admin-teacher-form__row"><label><span>Temporary password</span><input type="text" name="password" value={form.password} onChange={update} placeholder="8+ characters and a number" /><small>Suggested for you. The teacher should change it after signing in.</small></label><label><span>Specialization</span><select name="specialization" value={form.specialization} onChange={update}>{TEACHER_SPECIALIZATIONS.map((option) => <option key={option}>{option}</option>)}</select></label></div>
                <div className="admin-teacher-form__row admin-teacher-form__row--three"><label><span>Experience</span><input type="number" min="0" name="experience" value={form.experience} onChange={update} placeholder="Years" /></label><label><span>Education</span><input name="education" value={form.education} onChange={update} placeholder="Degree" /></label><label><span>Languages</span><input name="languages" value={form.languages} onChange={update} placeholder="English…" /></label></div>
                <label><span>Short biography</span><textarea name="bio" value={form.bio} onChange={update} placeholder="Teaching background and approach…" /></label>
                <div className="portal-dialog__actions"><button type="button" className="portal-secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="portal-primary-button" disabled={submitting}>{submitting ? 'Creating teacher…' : 'Create approved teacher'} <ArrowRight size={16} /></button></div>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  )
}

/**
 * Give an existing teacher a login that works on their own device.
 *
 * Teachers added before logins were created in the database exist only in
 * this browser. This creates the real account, moves the local record onto
 * the new id, and repoints their lessons — otherwise the teacher would sign
 * in on their phone to an empty timetable.
 */
function TeacherLoginFixDialog({ teacher, onClose, onFixed }) {
  const [password, setPassword] = useState(suggestTemporaryPassword)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const [copied, setCopied] = useState(false)

  const create = async (event) => {
    event.preventDefault()
    setError('')
    const check = validateTeacherDetails({ fullName: teacher.fullName, email: teacher.email || teacher.loginId, password })
    if (!check.valid) { setError(check.error); return }
    setBusy(true)
    try {
      const created = await createTeacherWithPassword({
        fullName: teacher.fullName,
        email: teacher.email || teacher.loginId,
        password,
        specialization: teacher.teacher?.specialization,
        experience: teacher.teacher?.experience,
        education: teacher.teacher?.education,
        languages: teacher.teacher?.languages,
        bio: teacher.teacher?.bio,
        status: teacher.status === 'pending' ? 'pending' : 'approved',
      })
      const relinked = relinkTeacherAccount(teacher.id, created.id)
      // Their lessons are keyed on the old id, so move them across and push
      // each one to the shared database.
      const moved = reassignTeacherBookings(teacher.id, created.id)
      if (cloudSyncEnabled()) {
        await Promise.allSettled(moved.map((booking) => syncBookingNow(booking)))
        await updateCloudProfile(relinked).catch(() => {})
      }
      setDone({ email: created.email, password, moved: moved.length })
    } catch (fixError) {
      setError(describeTeacherCreateError(fixError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog add-teacher-dialog" role="dialog" aria-modal="true" aria-labelledby="fix-login-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <div className="portal-dialog__heading"><span><KeyRound size={23} /></span><div><small>Administrator action</small><h2 id="fix-login-title">Create a login for {teacher.fullName}</h2><p>This teacher exists only in this browser, so they cannot sign in anywhere else yet.</p></div></div>
        {error && <div className="portal-error" role="alert">{error}</div>}
        {done ? (
          <div className="invite-sent" role="status">
            <p className="invite-sent__lead"><CheckCircle2 size={18} /> <strong>{teacher.fullName} can now log in on any device</strong></p>
            <div className="new-login-details">
              <div><span>Website</span><strong>www.tutorpro.site</strong></div>
              <div><span>Email</span><strong>{done.email}</strong></div>
              <div><span>Temporary password</span><strong>{done.password}</strong></div>
            </div>
            <p className="invite-sent__note">
              {done.moved > 0
                ? `${done.moved} existing lesson${done.moved === 1 ? '' : 's'} moved to their new login, so their timetable is intact.`
                : 'They had no lessons booked yet, so there was nothing to move.'}
              {' '}Ask them to change the password after signing in.
            </p>
            <button
              type="button"
              className="portal-secondary-button"
              onClick={() => {
                navigator.clipboard?.writeText(`TutorPro teacher login\nWebsite: https://www.tutorpro.site\nEmail: ${done.email}\nTemporary password: ${done.password}\n\nPlease change your password after your first sign-in.`)
                  .then(() => setCopied(true))
                  .catch(() => setCopied(false))
              }}
            >
              {copied ? 'Copied' : 'Copy the details to send them'}
            </button>
            <div className="portal-dialog__actions">
              <button type="button" className="portal-primary-button" onClick={onFixed}>Done <ArrowRight size={16} /></button>
            </div>
          </div>
        ) : (
          <form className="admin-teacher-form" onSubmit={create}>
            <div className="new-login-details">
              <div><span>Name</span><strong>{teacher.fullName}</strong></div>
              <div><span>Email</span><strong>{teacher.email || teacher.loginId || 'No email on file'}</strong></div>
            </div>
            <label><span>Temporary password</span><input autoFocus type="text" value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} placeholder="8+ characters and a number" /><small>Suggested for you. You will be able to copy it to send to the teacher.</small></label>
            <p className="invite-explainer">
              Their lessons, availability and feedback move across with them, so nothing is lost.
            </p>
            <div className="portal-dialog__actions">
              <button type="button" className="portal-secondary-button" onClick={onClose} disabled={busy}>Cancel</button>
              <button type="submit" className="portal-primary-button" disabled={busy}>{busy ? 'Creating login…' : 'Create their login'} <ArrowRight size={16} /></button>
            </div>
          </form>
        )}
      </section>
    </div>
  )
}

function RemoveTeacherDialog({ teacher, onClose, onConfirm }) {
  const [confirmation, setConfirmation] = useState('')
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const teacherName = teacher.fullName || 'New Teacher'
  const matches = confirmation.trim().toLowerCase() === teacherName.trim().toLowerCase()

  const remove = async () => {
    if (!matches) return
    setRemoving(true)
    setError('')
    try {
      await onConfirm(teacher)
    } catch (removeError) {
      setError(removeError.message)
      setRemoving(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog remove-student-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-teacher-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <span className="remove-student-dialog__icon"><Trash2 size={28} /></span>
        <span className="portal-kicker">Permanent administrator action</span>
        <h2 id="remove-teacher-title">Delete {teacherName}’s teacher profile?</h2>
        <p>This removes the teacher from TutorPro Online English and revokes dashboard access. This action cannot be undone.</p>
        <ul><li><Trash2 size={14} /> Teacher profile, photo and introduction video</li><li><Trash2 size={14} /> Assigned bookings and private classrooms</li><li><Trash2 size={14} /> Teacher dashboard access</li></ul>
        {error && <div className="portal-error" role="alert">{error}</div>}
        <label><span>Type <strong>{teacherName}</strong> to confirm</span><input autoFocus value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder={teacherName} /></label>
        <div className="portal-dialog__actions"><button className="portal-secondary-button" onClick={onClose} disabled={removing}>Keep teacher</button><button className="danger-confirm-button" onClick={remove} disabled={!matches || removing}><Trash2 size={16} /> {removing ? 'Deleting…' : 'Delete teacher profile'}</button></div>
      </section>
    </div>
  )
}

function RemoveStudentDialog({ profile, onClose, onConfirm }) {
  const [confirmation, setConfirmation] = useState('')
  const [removing, setRemoving] = useState(false)
  const [error, setError] = useState('')
  const isFinalStudent = (profile.account.children?.length || 1) <= 1
  const matches = confirmation.trim().toLowerCase() === profile.learner.name.trim().toLowerCase()

  const remove = async () => {
    if (!matches) return
    setRemoving(true)
    setError('')
    try {
      await onConfirm(profile, isFinalStudent)
    } catch (removeError) {
      setError(removeError.message)
      setRemoving(false)
    }
  }

  return (
    <div className="portal-dialog-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="portal-dialog remove-student-dialog" role="dialog" aria-modal="true" aria-labelledby="remove-student-title">
        <button className="portal-dialog__close" onClick={onClose} aria-label="Close"><X size={19} /></button>
        <span className="remove-student-dialog__icon"><Trash2 size={28} /></span>
        <span className="portal-kicker">Permanent administrator action</span>
        <h2 id="remove-student-title">Remove {profile.learner.name}’s registration?</h2>
        <p>{isFinalStudent ? 'This is the final student in the family account, so the entire family login will also be removed.' : 'The family account and its other student profiles will remain active.'}</p>
        <ul><li><Trash2 size={14} /> Student profile and display photo</li><li><Trash2 size={14} /> Student booking and classroom history</li><li><Trash2 size={14} /> Student learning activity data</li></ul>
        {error && <div className="portal-error" role="alert">{error}</div>}
        <label><span>Type <strong>{profile.learner.name}</strong> to confirm</span><input autoFocus value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder={profile.learner.name} /></label>
        <div className="portal-dialog__actions"><button className="portal-secondary-button" onClick={onClose} disabled={removing}>Keep registration</button><button className="danger-confirm-button" onClick={remove} disabled={!matches || removing}><Trash2 size={16} /> {removing ? 'Removing…' : isFinalStudent ? 'Remove family registration' : 'Remove student profile'}</button></div>
      </section>
    </div>
  )
}

export function AdminTeacherBookingGroups({ bookings, teachers, onStatusChange, onOpenTeacher, onEnterClassroom, onManageBooking, onRemoveBooking }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [teacherFilter, setTeacherFilter] = useState('all')
  const teacherById = new Map(teachers.map((teacher) => [teacher.id, teacher]))
  const bookingTeacherIds = [...new Set(bookings.map((booking) => booking.teacherId).filter(Boolean))]
  const teacherOptions = bookingTeacherIds.map((teacherId) => teacherById.get(teacherId) || {
    id: teacherId,
    fullName: bookings.find((booking) => booking.teacherId === teacherId)?.teacherName || 'Former teacher',
    status: 'removed',
    teacher: {},
  })
  const teacherScopedBookings = teacherFilter === 'all' ? bookings : bookings.filter((booking) => booking.teacherId === teacherFilter)
  const visibleBookings = statusFilter === 'all' ? teacherScopedBookings : teacherScopedBookings.filter((booking) => booking.status === statusFilter)
  const groupedBookings = visibleBookings.reduce((groups, booking) => {
    const teacherId = booking.teacherId || 'unassigned'
    const current = groups.get(teacherId) || []
    current.push(booking)
    groups.set(teacherId, current)
    return groups
  }, new Map())
  const statusCount = (status) => status === 'all' ? teacherScopedBookings.length : teacherScopedBookings.filter((booking) => booking.status === status).length

  return (
    <>
      <section className="portal-card admin-booking-filter-card">
        <div className="admin-booking-filterbar"><label><span>Teacher profile</span><select value={teacherFilter} onChange={(event) => setTeacherFilter(event.target.value)}><option value="all">All teachers ({bookings.length})</option>{teacherOptions.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.fullName} ({bookings.filter((booking) => booking.teacherId === teacher.id).length})</option>)}</select></label><div><span>Booking status</span><div className="booking-status-filters" role="group" aria-label="Filter bookings by status">{BOOKING_STATUS_OPTIONS.map((option) => <button type="button" key={option.id} className={`booking-status-filter booking-status-filter--${option.id} ${statusFilter === option.id ? 'active' : ''}`} onClick={() => setStatusFilter(option.id)}><span>{option.label}</span><strong>{statusCount(option.id)}</strong></button>)}</div></div></div>
      </section>
      <div className="admin-teacher-booking-groups">
        {Array.from(groupedBookings.entries()).map(([teacherId, teacherBookings]) => {
          const teacher = teacherById.get(teacherId)
          const teacherName = teacher?.fullName || teacherBookings[0]?.teacherName || 'Unassigned teacher'
          const profile = teacher?.teacher || {}
          const allTeacherBookings = bookings.filter((booking) => booking.teacherId === teacherId)
          return <section className="portal-card admin-teacher-booking-group" key={teacherId}><header><ProfilePhoto accountId={teacherId} name={teacherName} className="admin-booking-teacher-photo" /><div className="admin-teacher-booking-profile"><div><StatusBadge status={teacher?.status || 'removed'} /><span>Teacher booking profile</span></div><h2>{teacherName}</h2><p>{profile.specialization || 'Teacher profile unavailable'} · {Number(profile.experience) || 0} years experience</p></div><dl><div><dt>Shown</dt><dd>{teacherBookings.length}</dd></div><div><dt>Total</dt><dd>{allTeacherBookings.length}</dd></div><div><dt>Completed</dt><dd>{allTeacherBookings.filter((booking) => booking.status === 'completed').length}</dd></div></dl>{teacher && onOpenTeacher && <button type="button" className="admin-open-teacher-profile" onClick={() => onOpenTeacher(teacher.id)}><Eye size={15} /> Open profile</button>}</header><div className="admin-teacher-booking-list">{teacherBookings.map((booking) => <BookingCard key={booking.id} booking={booking} showStudent onEnterClassroom={onEnterClassroom} onManageBooking={onManageBooking} actions={<><label className="booking-status-control"><span>Status</span><select className="booking-status-select" value={booking.status} onChange={(event) => onStatusChange(booking.id, event.target.value)}>{BOOKING_STATUS_OPTIONS.filter((option) => option.id !== 'all').map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>{onRemoveBooking && <button type="button" className="booking-delete-control" onClick={() => { if (window.confirm('Delete this class permanently? It will be removed from every calendar and list.')) onRemoveBooking(booking) }}><Trash2 size={13} /> Delete</button>}</>} />)}</div></section>
        })}
        {!visibleBookings.length && <section className="portal-card"><EmptyState icon={CalendarCheck2} title={`No ${statusFilter === 'all' ? '' : `${statusFilter} `}bookings found`} text="Choose another teacher or booking status to see matching lessons." /></section>}
      </div>
    </>
  )
}


/**
 * How many people can an announcement actually reach?
 *
 * A campaign is only delivered to accounts that hold a real email address.
 * Families who registered with a phone number or a WeChat ID have none, so an
 * announcement silently reaches nobody. This is computed from the same accounts
 * the dashboard already has, and shown BEFORE sending.
 */
function announcementReach() {
  const hasEmail = (account) => {
    const candidates = [account?.email, account?.loginId]
    return candidates.some((value) => typeof value === 'string' && value.includes('@'))
  }
  const families = getAccounts().filter((account) => {
    const role = String(account.role || 'student').toLowerCase()
    return (role === 'student' || role === 'parent') && account.status !== 'removed'
  })
  const teachers = getAccounts('teacher').filter((account) => account.status !== 'removed')
  const reachableFamilies = families.filter(hasEmail)
  const reachableTeachers = teachers.filter(hasEmail)
  return {
    families: families.length,
    reachableFamilies: reachableFamilies.length,
    unreachableFamilies: families.filter((account) => !hasEmail(account)),
    teachers: teachers.length,
    reachableTeachers: reachableTeachers.length,
    unreachableTeachers: teachers.filter((account) => !hasEmail(account)),
  }
}

/**
 * Attach a human countdown to each posted announcement.
 *
 * Done outside the component on purpose: reading the clock during render is
 * an impure call and an error under this repo's react-hooks/purity rule, so
 * the label is baked in whenever the list is (re)built.
 */
function withCountdown(items) {
  const now = Date.now()
  return items.map((item) => ({ ...item, countdownLabel: announcementCountdownLabel(item, now) }))
}

export function AdminAnnouncementsPanel() {
  const [target, setTarget] = useState('ALL')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [selectedTemplateId, setSelectedTemplateId] = useState('')
  const [campaignLog, setCampaignLog] = useState(readCampaignLog)
  const reach = useMemo(() => announcementReach(), [])
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [autoTranslate, setAutoTranslate] = useState(true)
  const stats = campaignStats(campaignLog)
  // Currently-posted dashboard announcements, so the admin can take one down
  // early instead of waiting for it to expire.
  // Each entry carries its own countdown label, computed in announcements.js
  // so the clock is never read during render (react-hooks/purity).
  const [posted, setPosted] = useState(() => withCountdown(getAnnouncements()))

  const refreshPosted = () => setPosted(withCountdown(getAnnouncements()))

  // Pull the shared list on open, so the admin sees what is really posted
  // rather than whatever happens to be cached in this browser.
  useEffect(() => {
    let cancelled = false
    loadCloudAnnouncements()
      .then(() => { if (!cancelled) setPosted(withCountdown(getAnnouncements())) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  const takeDownAnnouncement = async (id) => {
    const { synced } = await removeCloudAnnouncement(id)
    refreshPosted()
    setMessage(synced
      ? 'Announcement removed from every parent and teacher dashboard.'
      : 'Removed on this device. The shared database could not be reached, so it will disappear elsewhere when it expires.')
  }

  const takeDownAll = async () => {
    const { synced } = await clearCloudAnnouncements()
    refreshPosted()
    setMessage(synced
      ? 'All announcements removed from every dashboard.'
      : 'Removed on this device. The shared database could not be reached, so they will disappear elsewhere when they expire.')
  }

  const applyMarketingTemplate = (templateId) => {
    setSelectedTemplateId(templateId)
    const template = MARKETING_TEMPLATES.find((item) => item.id === templateId)
    if (!template) return
    setTarget(template.audience)
    setSubject(template.subject)
    setBody(template.body)
    setError('')
    setMessage('')
  }

  const handleSendAnnouncement = async (e) => {
    e.preventDefault()
    if (!subject.trim() || !body.trim()) {
      setError('Please fill out both the subject and the announcement body!')
      return
    }
    setSending(true)
    setError('')
    setMessage('')
    try {
      const cleanSubject = subject.trim()
      const cleanBody = body.trim()

      // Work out which languages the audience actually needs, based on the
      // country saved from each account's registration IP.
      let translations = {}
      let languageNote = ''
      if (autoTranslate) {
        const audience = getAccounts().filter((item) => {
          const role = String(item.role || '').toUpperCase()
          if (role === 'ADMIN') return false
          if (target === 'TEACHER') return role === 'TEACHER'
          if (target === 'STUDENT') return role === 'STUDENT'
          return true
        })
        const needed = [...new Set(audience.map((item) => languageForCountry(item.registrationCountry)))]
          .filter((code) => code && code !== 'en')
        if (needed.length) {
          setMessage(`Translating into ${needed.length} language${needed.length > 1 ? 's' : ''}…`)
          translations = await translateAnnouncementBatch(cleanSubject, cleanBody, needed)
          const done = Object.keys(translations)
          if (done.length) languageNote = ` Translated into ${done.map((code) => LANGUAGE_LABELS[code] || code).join(', ')}.`
        }
      }

      const { supabase } = await import('./supabaseClient.js')
      const { data, error: invokeError } = await supabase.functions.invoke('mass-announcement', {
        body: {
          subject: cleanSubject,
          body: cleanBody,
          targetRole: target,
          // The email function can send each person their own language when
          // it supports it; the English original always remains included.
          autoTranslate,
          translations,
        },
      })
      if (invokeError || data?.error) throw new Error(invokeError?.message || data?.error || 'Failed to send bulk announcement')
      const recipients = Number(data?.recipients) || 0
      // Zero recipients previously still reported a cheerful success, so an
      // announcement that reached nobody looked like it had been delivered.
      // Surface it plainly instead: almost always it means no family account
      // has a usable email address yet.
      if (!recipients) {
        throw new Error(
          'Nobody received this announcement — no matching account has a usable email address. '
          + 'Check that your families registered with an email (not a phone number or WeChat ID), '
          + 'then try again. It has NOT been sent.',
        )
      }

      // Also publish it inside the dashboard, where it translates live from
      // the reader's current IP language. saveAnnouncement writes the local
      // cache; publishCloudAnnouncement is what actually carries it to the
      // families' own devices and replaces what it supersedes there too.
      const record = saveAnnouncement({ subject: cleanSubject, body: cleanBody, target, translations })
      const { synced, error: syncError } = await publishCloudAnnouncement(record)
      refreshPosted()

      // A dashboard post that never left this browser must not be reported as
      // if it reached anybody: that is the failure this whole change fixes.
      const dashboardNote = synced
        ? ' It is also posted on their dashboards.'
        : ` ⚠️ The dashboard banner could NOT be shared: ${syncError} The email was still delivered.`

      setMessage(`🎉 Successfully sent campaign to ${recipients} active registered emails!${languageNote}${dashboardNote}`)
      setCampaignLog(saveCampaignLog({ target, subject: cleanSubject, templateId: selectedTemplateId, recipients, status: 'sent' }))
      setSubject('')
      setBody('')
      setSelectedTemplateId('')
    } catch (err) {
      setError(err.message || 'Announcement broadcast failed')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="portal-view marketing-view">
      <div className="portal-page-heading"><div><span className="portal-kicker">Marketing automation</span><h1>Email campaigns & announcements</h1><p>Use ready-made campaign templates for booking reminders, payments, homework, referrals, feedback and reactivation.</p></div></div>
      <div className="portal-stat-grid marketing-stat-grid"><article><span className="stat-icon stat-icon--blue"><Bell size={21} /></span><div><small>Total campaigns</small><strong>{stats.total}</strong><em>Logged locally</em></div></article><article><span className="stat-icon stat-icon--green"><GraduationCap size={21} /></span><div><small>Parent/student</small><strong>{stats.student}</strong><em>Student audience</em></div></article><article><span className="stat-icon stat-icon--orange"><UserCheck size={21} /></span><div><small>Teacher</small><strong>{stats.teacher}</strong><em>Teacher audience</em></div></article><article><span className="stat-icon stat-icon--gold"><Users size={21} /></span><div><small>All users</small><strong>{stats.all}</strong><em>Whole community</em></div></article></div>
      <section className={`portal-card announcement-reach announcement-reach--${reach.reachableFamilies ? 'ok' : 'warn'}`}>
        <div className="portal-card__heading portal-card__heading--small">
          <div><span className="portal-kicker">Before you send</span><h2>Who can actually receive an email</h2></div>
        </div>
        <div className="announcement-reach__grid">
          <div>
            <strong>{reach.reachableFamilies} of {reach.families}</strong>
            <span>Families reachable by email</span>
          </div>
          <div>
            <strong>{reach.reachableTeachers} of {reach.teachers}</strong>
            <span>Teachers reachable by email</span>
          </div>
        </div>
        {reach.reachableFamilies === 0 && reach.families > 0 && (
          <p className="announcement-reach__warn">
            No family account has an email address, so an email announcement would reach nobody.
            Those families registered with a phone number or a WeChat ID. The dashboard
            announcement still reaches them when they log in.
          </p>
        )}
        {reach.families === 0 && (
          <p className="announcement-reach__warn">
            No family accounts yet. Announcements will start working once parents register.
          </p>
        )}
        {reach.unreachableFamilies.length > 0 && reach.reachableFamilies > 0 && (
          <p className="announcement-reach__note">
            {reach.unreachableFamilies.length} famil{reach.unreachableFamilies.length === 1 ? 'y has' : 'ies have'} no
            email address and will only see this on their dashboard:{' '}
            {reach.unreachableFamilies.slice(0, 5).map((account) => displayName(account)).join(', ')}
            {reach.unreachableFamilies.length > 5 ? ` +${reach.unreachableFamilies.length - 5} more` : ''}.
          </p>
        )}
      </section>

      <section className="portal-card posted-announcements">
        <div className="portal-card__heading portal-card__heading--small">
          <div>
            <span className="portal-kicker">Showing on dashboards now</span>
            <h2>Posted announcements</h2>
            <p>Sending a new announcement replaces the previous one, and any announcement disappears on its own after {ANNOUNCEMENT_LIFETIME_DAYS} days. Take one down sooner here.</p>
          </div>
          {posted.length > 0 && (
            <button type="button" className="portal-text-button" onClick={takeDownAll}>
              <Trash2 size={15} /> Remove all
            </button>
          )}
        </div>
        {posted.length ? (
          <ul className="posted-announcements__list">
            {posted.map((item) => {
              return (
                <li key={item.id}>
                  <div>
                    <strong>{item.subject}</strong>
                    <small>
                      {item.target === 'ALL' ? 'Everyone' : item.target === 'TEACHER' ? 'Teachers' : 'Parents'}
                      {' · '}
                      {item.countdownLabel}
                    </small>
                  </div>
                  <button type="button" onClick={() => takeDownAnnouncement(item.id)} aria-label={`Remove ${item.subject}`}>
                    <Trash2 size={15} /> Remove
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="posted-announcements__empty">No announcements are showing on dashboards right now.</p>
        )}
        <p className="posted-announcements__note">
          Announcements are shared through your database, so posting or removing one here updates every parent
          and teacher dashboard. Anyone with the dashboard already open sees the change without refreshing.
        </p>
      </section>

      <section className="portal-card marketing-template-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Campaign templates</span><h2>Choose a ready-made automation message</h2></div></div><div className="marketing-template-grid">{MARKETING_TEMPLATES.map((template) => <button key={template.id} type="button" className={selectedTemplateId === template.id ? 'active' : ''} onClick={() => applyMarketingTemplate(template.id)}><strong>{template.name}</strong><span>{template.audience}</span></button>)}</div></section>
      <section className="portal-card marketing-compose-card">
        <form onSubmit={handleSendAnnouncement}>
          <label><span>Target audience</span><select value={target} onChange={(e) => setTarget(e.target.value)}><option value="ALL">All Registered Emails (Teachers & Parents)</option><option value="TEACHER">Teachers Only</option><option value="STUDENT">Students/Parents Only</option></select></label>
          <label><span>Email subject</span><input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. TutorPro Online English Holiday Schedule Update" /></label>
          <label><span>Campaign body</span><textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your campaign details here..." /></label>
          <label className="announcement-translate-toggle"><input type="checkbox" checked={autoTranslate} onChange={(e) => setAutoTranslate(e.target.checked)} /><span><Globe2 size={15} /> <b>Auto-translate for each recipient</b><small>Write in English. Each parent and teacher also gets it in their own language, based on the country detected from their IP address. The English original is always included underneath.</small></span></label>
          {error && <div className="portal-error" role="alert">{error}</div>}
          {message && <div className="portal-success" role="status"><CheckCircle2 size={17} /><div><strong>Campaign sent</strong><span>{message}</span></div></div>}
          <button className="portal-primary-button" type="submit" disabled={sending}>{sending ? <RotateCcw className="animate-spin w-4 h-4" /> : <Bell size={15} />} {sending ? 'Broadcasting emails...' : 'Send campaign email'}</button>
        </form>
      </section>
      <section className="portal-card marketing-log-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Recent campaigns</span><h2>Campaign history</h2></div></div>{campaignLog.length ? <div className="marketing-log-list">{campaignLog.slice(0, 10).map((entry) => <article key={entry.id}><span>{entry.status === 'sent' ? '✅' : '✉️'}</span><div><strong>{entry.subject}</strong><small>{entry.target} · {entry.recipients || 0} recipients · {new Date(entry.createdAt).toLocaleString('en')}</small></div></article>)}</div> : <EmptyState icon={Bell} title="No campaigns sent yet" text="Choose a template and send your first announcement." />}</section>
    </div>
  )
}

export class AdminRenderErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '40px', background: '#090510', border: '2px solid #ff4d4d', borderRadius: '12px', color: '#fff', margin: '20px', fontFamily: 'monospace' }}>
          <h2 style={{ fontSize: '1.562rem', color: '#ff4d4d', fontWeight: 'bold', marginBottom: '10px' }}>⚠️ Admin Portal Render Exception</h2>
          <p style={{ color: '#b9adc7', fontSize: '1.075rem', marginBottom: '15px' }}>
            A rendering error occurred inside the Admin Dashboard workspace. Stack trace:
          </p>
          <pre style={{ background: 'rgba(0,0,0,0.5)', padding: '16px', borderRadius: '8px', fontSize: '1.037rem', color: '#ff4d4d', overflowX: 'auto', border: '1px solid rgba(255,255,255,0.1)', whiteSpace: 'pre-wrap' }}>
            {this.state.error?.stack || this.state.error?.message}
          </pre>
          <button onClick={() => this.setState({ error: null })} style={{ background: '#bce94e', color: '#090510', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>Try Again</button>
        </div>
      )
    }
    return this.props.children
  }
}

export function AdminDashboard({ account, onHome, onLogout }) {
  const [active, setActive] = useHashSection('admin', 'overview', true, ADMIN_SECTIONS)
  const [version, setVersion] = useState(0)
  const [managedAccount, setManagedAccount] = useState(null)
  /* --- are the email templates up to date? -------------------------
     Email wording lives inside a Supabase function, not in this website,
     so pushing a fix here does NOT change what goes out. The only way to
     find out used to be to book a lesson and read the email. This asks
     the function which version is deployed. Nothing is sent. */
  // 'ALL', a two-letter country code, or 'UNKNOWN'.
  const [studentCountryFilter, setStudentCountryFilter] = useState('ALL')
  const [studentSearch, setStudentSearch] = useState('')
  /* Clicking a family or teacher name opens a conversation with them. The
     admin had no direct chat at all: the only way to reach a parent was the
     support inbox, which is for threads THEY started. */
  const [directChatUser, setDirectChatUser] = useState(null)
  const [emailCheck, setEmailCheck] = useState(null)
  const [checkingEmail, setCheckingEmail] = useState(false)
  // Throwaway accounts left behind by automated checks. `null` = never looked.
  const [testAccounts, setTestAccounts] = useState(null)
  const [testAccountsBusy, setTestAccountsBusy] = useState('')
  const [testAccountsError, setTestAccountsError] = useState('')
  const [testAccountsRemoved, setTestAccountsRemoved] = useState(null)
  const [managedLearnerId, setManagedLearnerId] = useState('')
  const [showAddTeacher, setShowAddTeacher] = useState(false)
  /* The owner's ask: from Admin > Teachers, open any teacher's weekly
     calendar without leaving the table - a read-only ScheduleCalendar
     fed by their saved availability and their bookings. */
  const [calendarTeacherId, setCalendarTeacherId] = useState('')
  const [calendarTeacherWeek, setCalendarTeacherWeek] = useState(0)
  // Teachers who exist only in this browser and so cannot sign in elsewhere.
  const [teacherToFix, setTeacherToFix] = useState(null)
  /* Bulk twin of TeacherLoginFixDialog. Profiles created on one browser before
     logins lived in the shared database stay invisible to every other device
     until a cloud login exists - the owner hit exactly this: eleven teachers
     on the laptop, three on the desktop, because eight had never been pushed.
     One button now runs the per-teacher fix for all of them in sequence. */
  const [bulkLoginFix, setBulkLoginFix] = useState(null)
  const [adminBooking, setAdminBooking] = useState(false)
  const [bookingStudentId, setBookingStudentId] = useState('')
  const [classroomBooking, setClassroomBooking] = useState(null)
  const [managedBooking, setManagedBooking] = useState(null)
  const [studentToRemove, setStudentToRemove] = useState(null)
  const [restoringTrashId, setRestoringTrashId] = useState('')
  const [trashError, setTrashError] = useState('')
  const [teacherToRemove, setTeacherToRemove] = useState(null)
  const [cloudStatus, setCloudStatus] = useState(cloudSyncEnabled() ? 'connecting' : 'local')
  const [cloudError, setCloudError] = useState('')
  const [adminActionError, setAdminActionError] = useState('')
  const [processingAccountId, setProcessingAccountId] = useState('')
  const [supportUnread, setSupportUnread] = useState(0)
  const [initialSupportId, setInitialSupportId] = useState('')
  /*
   * The conversation opened by clicking somebody's name. It is the SUPPORT
   * conversation, not a direct message: a direct message to a parent or a
   * teacher lands in a table neither of them has a window onto, so the
   * reply could never be read. Both sides can see this one.
   */
  const [supportChatPerson, setSupportChatPerson] = useState(null)
  const [adminBookingView, setAdminBookingView] = useState('list') // list, calendar
  const [selectedCalendarTeacherId, setSelectedCalendarTeacherId] = useState('')
  const [adminCalendarWeek, setAdminCalendarWeek] = useState(0)
  const [adminReserveSlot, setAdminReserveSlot] = useState(null)
  const [adminReserveDuration, setAdminReserveDuration] = useState('25')
  const [adminReserveFocus, setAdminReserveFocus] = useState('Speaking with confidence')
  const [adminReserveNote, setAdminReserveNote] = useState('Reserved by administrator')
  // Trial or regular, decided by the administrator and shown to the teacher.
  const [adminReserveKind, setAdminReserveKind] = useState('regular')
  const [adminReserveMessage, setAdminReserveMessage] = useState('')
  const [adminReserveError, setAdminReserveError] = useState('')
  const [adminReserving, setAdminReserving] = useState(false)
  /* --- opening time slots on a teacher's behalf ---------------------
     Teachers set their own availability, but an administrator is often the
     one who knows a teacher is free — agreed over a call, or while covering
     for someone. The draft is kept as { teacherId, slots } rather than a
     bare array so switching teacher falls back to that teacher's own saved
     slots without an effect resetting state. */
  const [availabilityMode, setAvailabilityMode] = useState(false)
  const [availabilityDraft, setAvailabilityDraft] = useState(null)
  const [availabilitySaving, setAvailabilitySaving] = useState(false)
  const [availabilityMessage, setAvailabilityMessage] = useState('')
  const [availabilityError, setAvailabilityError] = useState('')

  const teachers = getAccounts('teacher')
  // Added before logins were written to the shared database, so they exist
  // in this browser alone and cannot sign in anywhere else.
  const teachersMissingLogin = teachersWithoutLogin(teachers)
  const fixAllTeacherLogins = async () => {
    if (bulkLoginFix?.busy) return
    setBulkLoginFix({ busy: true, results: [] })
    const results = []
    for (const teacher of teachersMissingLogin) {
      const password = suggestTemporaryPassword()
      try {
        const created = await createTeacherWithPassword({
          fullName: teacher.fullName,
          email: teacher.email || teacher.loginId,
          password,
          specialization: teacher.teacher?.specialization,
          experience: teacher.teacher?.experience,
          education: teacher.teacher?.education,
          languages: teacher.teacher?.languages,
          bio: teacher.teacher?.bio,
          status: teacher.status === 'pending' ? 'pending' : 'approved',
        })
        const relinked = relinkTeacherAccount(teacher.id, created.id)
        // Their lessons are keyed on the old id, so move them across and push
        // each one to the shared database - same contract as the single fix.
        const moved = reassignTeacherBookings(teacher.id, created.id)
        if (cloudSyncEnabled()) {
          await Promise.allSettled(moved.map((booking) => syncBookingNow(booking)))
          await updateCloudProfile(relinked).catch(() => {})
        }
        results.push({ name: teacher.fullName, email: created.email, password, moved: moved.length })
      } catch (fixError) {
        results.push({ name: teacher.fullName, error: describeTeacherCreateError(fixError) })
      }
    }
    setBulkLoginFix({ busy: false, results })
    refresh()
  }
  const students = getAccounts('student')
  /* The compiled registration register the owner asked for: every family,
     its registration date, month totals, and a CSV that leaves the site. */
  const registrationReport = compileStudentRegistrations(students)
  const downloadRegistrationsCsv = () => {
    const blob = new Blob([registrationsToCsv(registrationReport)], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tutorpro-student-registrations-${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const studentProfiles = students.flatMap((student) => {
    const learners = student.children?.length ? student.children : student.child ? [student.child] : []
    if (learners.length) return learners.map((learner) => ({ account: student, learner }))
    return [{
      account: student,
      learner: {
        id: `incomplete-${student.id}`,
        name: 'Incomplete student profile',
        year: 'Not provided',
        curriculum: 'Not provided',
        goal: 'Profile setup required',
        accessStatus: 'incomplete',
        incomplete: true,
      },
    }]
  })
  const countryGroups = students.reduce((groups, student) => {
    const key = studentCountryKey(student)
    const group = groups.get(key) || { code: key, families: 0, learners: 0 }
    group.families += 1
    group.learners += (student.children?.length || (student.child ? 1 : 0))
    groups.set(key, group)
    return groups
  }, new Map())
  const studentCountries = [...countryGroups.values()].sort((first, second) => second.learners - first.learners || first.code.localeCompare(second.code))
  /*
   * Students arranged by the country they registered from.
   *
   * The list used to be one flat run of every family in the order they
   * signed up, so checking "who do I have in Korea" meant reading every
   * row. The country pills above the table are now the filter, and with no
   * filter chosen the table is broken into a block per country, biggest
   * first. The country still shows on each row, because that column is what
   * a screen reader and a CSV export read.
   */
  const studentQuery = studentSearch.trim().toLowerCase()
  const visibleStudentProfiles = studentProfiles.filter(({ account: student, learner }) => {
    if (studentCountryFilter !== 'ALL' && studentCountryKey(student) !== studentCountryFilter) return false
    if (!studentQuery) return true
    // Search what an administrator actually remembers: a name, or an address.
    return [student.parentName, student.email, student.loginId, learner.name, learner.year, learner.curriculum]
      .filter(Boolean)
      .some((field) => String(field).toLowerCase().includes(studentQuery))
  })
  const suspendedLearnerCount = studentProfiles.filter(({ learner }) => learner.accessStatus === 'suspended').length
  const studentCountrySections = (() => {
    const rowsByCountry = new Map()
    visibleStudentProfiles.forEach((profile) => {
      const key = studentCountryKey(profile.account)
      if (!rowsByCountry.has(key)) rowsByCountry.set(key, [])
      rowsByCountry.get(key).push(profile)
    })
    // studentCountries is already ordered by how many learners each has.
    return studentCountries
      .filter((country) => rowsByCountry.has(country.code))
      .map((country) => ({ ...country, rows: rowsByCountry.get(country.code) }))
  })()
  const bookings = getBookings()
  const bookingStats = getBookingStats()
  const pendingTeachers = teachers.filter((teacher) => teacher.status === 'pending').length
  const bookingProfile = studentProfiles.find((profile) => profile.learner.id === bookingStudentId) || studentProfiles[0] || null
  const bookingStudent = bookingProfile?.account || null
  const bookingLearner = bookingProfile?.learner || null
  const selectedCalendarTeacher = teachers.find((teacher) => teacher.id === selectedCalendarTeacherId) || teachers[0] || null
  const savedTeacherSlots = selectedCalendarTeacher?.teacher?.availabilitySlots || []
  // A draft belonging to another teacher must never leak onto this one.
  const draftBelongsHere = Boolean(selectedCalendarTeacher && availabilityDraft?.teacherId === selectedCalendarTeacher.id)
  const adminAvailabilitySlots = draftBelongsHere ? availabilityDraft.slots : savedTeacherSlots
  const availabilityDirty = draftBelongsHere
    && (adminAvailabilitySlots.length !== savedTeacherSlots.length
      || [...adminAvailabilitySlots].sort().join('|') !== [...savedTeacherSlots].sort().join('|'))

  const paintTeacherAvailability = (slotKey, shouldAdd) => {
    if (!selectedCalendarTeacher) return
    setAvailabilityDraft((current) => {
      const base = current?.teacherId === selectedCalendarTeacher.id ? current.slots : (selectedCalendarTeacher.teacher?.availabilitySlots || [])
      const next = new Set(base)
      if (shouldAdd) next.add(slotKey)
      else next.delete(slotKey)
      return { teacherId: selectedCalendarTeacher.id, slots: [...next] }
    })
    setAvailabilityMessage('')
    setAvailabilityError('')
  }

  const clearTeacherAvailability = () => {
    if (!selectedCalendarTeacher) return
    setAvailabilityDraft({ teacherId: selectedCalendarTeacher.id, slots: [] })
    setAvailabilityMessage('')
    setAvailabilityError('')
  }

  const discardTeacherAvailability = () => {
    setAvailabilityDraft(null)
    setAvailabilityMessage('')
    setAvailabilityError('')
  }

  const saveTeacherAvailability = async () => {
    if (!selectedCalendarTeacher) { setAvailabilityError('Choose a teacher first.'); return }
    setAvailabilitySaving(true)
    setAvailabilityError('')
    setAvailabilityMessage('')
    const previous = savedTeacherSlots
    const next = adminAvailabilitySlots
    try {
      /* The teacher reads their availability from the shared database, so a
         save that only lands on this device would show the administrator
         open slots the teacher never sees — and parents could not book them
         either. updateTeacherProfile already starts that write, so we wait
         on it rather than sending the same row a second time. If it does
         not land, put the old slots back rather than leave the admin's
         calendar disagreeing with everybody else's. */
      updateTeacherProfile(selectedCalendarTeacher.id, { availabilitySlots: next })
      const reachedDatabase = await waitForCloudProfileSync(selectedCalendarTeacher.id)
      if (!reachedDatabase) {
        updateTeacherProfile(selectedCalendarTeacher.id, { availabilitySlots: previous })
        throw new Error('the shared database did not accept the change. Check your connection and try again.')
      }
      setAvailabilityDraft(null)
      setAvailabilityMessage(`${next.length} open slot${next.length === 1 ? '' : 's'} saved for ${selectedCalendarTeacher.fullName}. Families can book these times now, and the teacher sees them on their own device.`)
      setVersion((value) => value + 1)
    } catch (saveError) {
      setAvailabilityError(`The open slots could not be saved: ${saveError.message}`)
    } finally {
      setAvailabilitySaving(false)
    }
  }
  const selectedTeacherBookings = selectedCalendarTeacher ? bookings.filter((booking) => booking.teacherId === selectedCalendarTeacher.id) : []
  const paymentTransactions = students.flatMap((student) => {
    const transactions = Array.isArray(student.paymentTransactions) ? student.paymentTransactions : student.latestPayment ? [student.latestPayment] : []
    return transactions.map((transaction) => ({ ...transaction, student }))
  })
  const uniquePaidOrders = new Set()
  const verifiedRevenue = paymentTransactions.reduce((sum, transaction) => {
    const key = transaction.orderId || transaction.captureId || `${transaction.student.id}-${transaction.paidAt || transaction.createdAt || Math.random()}`
    if (uniquePaidOrders.has(key)) return sum
    uniquePaidOrders.add(key)
    return sum + Number(transaction.amount || 0)
  }, 0)
  const studentsWithCredits = students.filter((student) => (student.paidLessonsBalance || 0) > 0)
  const studentsWithoutCredits = students.filter((student) => (student.paidLessonsBalance || 0) <= 0)
  const missingFeedbackBookings = bookings.filter((booking) => booking.status === 'completed' && !booking.teacherFeedback?.summary?.trim())
  const trialBookingsNeedingReview = bookings.filter((booking) => booking.isTrialClass && booking.status === 'completed' && !booking.trialEnrolled)
  const referralRows = [...students, ...teachers].map((profile) => ({ profile, stats: getReferralStats(profile, [...students, ...teachers]) }))
  const referralSuccessful = referralRows.reduce((sum, row) => sum + row.stats.successfulReferrals, 0)
  const referralPending = referralRows.reduce((sum, row) => sum + row.stats.pendingReferrals, 0)
  const teacherPayoutRows = teachers.map((teacher) => {
    const teacherBookings = bookings.filter((booking) => teacher.id === booking.teacherId)
    const rate = Number(teacher.teacher?.pesoRate || 350)
    const regularCompleted = teacherBookings.filter((booking) => !booking.isTrialClass && ['completed', 'absent'].includes(booking.status))
    const regularSlots = regularCompleted.reduce((total, booking) => total + ((Number(booking.duration) || 25) / 25), 0)
    const trialCompleted = teacherBookings.filter((booking) => booking.isTrialClass && ['completed', 'absent'].includes(booking.status))
    const trialEnrolled = trialCompleted.filter((booking) => booking.trialEnrolled).length
    const trialNotEnrolled = trialCompleted.filter((booking) => !booking.trialEnrolled).length
    const payout = (regularSlots * rate) + (trialEnrolled * 100) + (trialNotEnrolled * 40)
    return { teacher, payout, regularSlots, trialEnrolled, trialNotEnrolled }
  }).sort((a, b) => b.payout - a.payout)
  const estimatedTeacherPayout = teacherPayoutRows.reduce((sum, row) => sum + row.payout, 0)
  const adminActionItems = [
    { id: 'zero-credits', label: 'Students with 0 credits', count: studentsWithoutCredits.length, action: () => setActive('students'), tone: 'orange' },
    { id: 'missing-feedback', label: 'Completed classes missing feedback', count: missingFeedbackBookings.length, action: () => setActive('bookings'), tone: 'pink' },
    { id: 'trial-review', label: 'Trials not marked enrolled', count: trialBookingsNeedingReview.length, action: () => setActive('bookings'), tone: 'gold' },
    { id: 'pending-bookings', label: 'Pending bookings', count: bookingStats.pending, action: () => setActive('bookings'), tone: 'blue' },
  ]

  const exportAdminCommandCenterCsv = () => {
    const lines = [
      ['Metric', 'Value'],
      ['Verified revenue USD', verifiedRevenue.toFixed(2)],
      ['Estimated teacher payout PHP', estimatedTeacherPayout.toFixed(2)],
      ['Students with credits', studentsWithCredits.length],
      ['Students with zero credits', studentsWithoutCredits.length],
      ['Successful referrals', referralSuccessful],
      ['Pending referrals', referralPending],
      ['Missing feedback bookings', missingFeedbackBookings.length],
      ['Trial bookings needing review', trialBookingsNeedingReview.length],
    ]
    const csv = lines.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `tutorpro-admin-command-center-${today()}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  useEffect(() => {
    if (teachers.length && !selectedCalendarTeacherId) {
      setSelectedCalendarTeacherId(teachers[0].id)
    }
  }, [teachers, selectedCalendarTeacherId])

  useEffect(() => {
    setAdminReserveSlot(null)
    setAdminReserveError('')
    setAdminReserveMessage('')
  }, [selectedCalendarTeacherId, bookingStudentId, adminReserveDuration, adminCalendarWeek])

  useEffect(() => {
    const synchronize = () => setVersion((value) => value + 1)
    window.addEventListener('storage', synchronize)
    window.addEventListener('tutorpro:data-change', synchronize)
    window.addEventListener('focus', synchronize)
    const interval = window.setInterval(synchronize, 3000)
    return () => {
      window.removeEventListener('storage', synchronize)
      window.removeEventListener('tutorpro:data-change', synchronize)
      window.removeEventListener('focus', synchronize)
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (!cloudSyncEnabled()) return undefined
    let active = true
    const synchronizeCloud = async () => {
      try {
        const authorized = await verifyCloudAdmin()
        if (!authorized) throw new Error('This Supabase user is not listed in admin_members.')
        /*
         * `complete: true` is REQUIRED here. This is the only caller that
         * reconciles, and reconciling deletes any local booking missing from
         * the list it is given. Handed the capped page that the student and
         * teacher dashboards use, it would erase every booking beyond the
         * limit from the admin's device.
         */
        const [profiles, sharedBookings] = await Promise.all([fetchCloudProfiles(), fetchCloudBookings({ complete: true })])
        if (!active) return
        mergeCloudAccounts(profiles, { reconcile: true })
        mergeCloudBookings(sharedBookings, { reconcile: true })
        setCloudStatus('connected')
        setCloudError('')
        setVersion((value) => value + 1)
      } catch (syncError) {
        if (active) {
          setCloudStatus('error')
          setCloudError(syncError.message)
        }
      }
    }
    /* EGRESS: see cloudSyncPolicy.js. Realtime keeps the admin view live; the
       timer is only a backstop and no longer runs in a hidden tab. */
    const scheduledSync = createCloudSyncScheduler(synchronizeCloud)
    synchronizeCloud()
    const unsubscribeProfiles = subscribeToCloudProfiles(scheduledSync)
    const unsubscribeBookings = subscribeToCloudBookings(scheduledSync)
    const interval = window.setInterval(scheduledSync, CLOUD_SYNC_INTERVAL_MS)
    return () => {
      active = false
      scheduledSync.dispose()
      unsubscribeProfiles()
      unsubscribeBookings()
      window.clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    if (!cloudSyncEnabled()) return undefined
    let active = true
    const refreshSupportCount = async () => {
      try {
        const conversations = await fetchAdminSupportConversations()
        if (active) setSupportUnread(conversations.reduce((total, item) => total + Number(item.unread_count || 0), 0))
      } catch {
        // The support SQL may not be installed yet; the inbox shows setup guidance when opened.
      }
    }
    refreshSupportCount()
    const interval = window.setInterval(refreshSupportCount, 8000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [])

  const refresh = () => setVersion((value) => value + 1)
  const setStatus = async (accountId, status) => {
    setAdminActionError('')
    setProcessingAccountId(accountId)
    const previousStatus = getAccountById(accountId)?.status
    try {
      const updated = updateAccount(accountId, { status })
      if (cloudSyncEnabled()) await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the status update in time.')
      if (updated.role === 'teacher') {
        getBookings({ teacherId: accountId }).forEach((booking) => updateBooking(booking.id, { teacherName: updated.fullName || booking.teacherName || 'Teacher' }))
      }
      const profiles = cloudSyncEnabled() ? await withTimeout(fetchCloudProfiles(), 8000, 'Supabase profile refresh timed out.') : []
      if (profiles.length) mergeCloudAccounts(profiles, { reconcile: true })
      const refreshed = getAccountById(accountId)
      if (refreshed) setManagedAccount((current) => current?.id === accountId ? refreshed : current)
      refresh()
    } catch (statusError) {
      const reverted = previousStatus ? updateLocalAccount(accountId, { status: previousStatus }) : getAccountById(accountId)
      if (reverted) setManagedAccount((current) => current?.id === accountId ? reverted : current)
      setAdminActionError(`${statusError.message} The status was not changed. Confirm this administrator exists in Supabase admin_members.`)
    } finally {
      setProcessingAccountId('')
    }
  }

  /*
   * The administrator sets a teacher's photo.
   *
   * There was no way to do this at all: the only avatar upload in the
   * whole product was on a teacher's own profile page, so a photo could
   * only be fixed by asking that teacher to sit down at a computer. With
   * two of three teachers showing a grey letter to every visiting parent,
   * that is not a workable answer.
   *
   * It writes through /api/teachers/photo with the service-role key, so
   * it cannot be quietly refused by row-level security the way a browser
   * PATCH could.
   */
  const [photoUploadId, setPhotoUploadId] = useState('')

  const uploadTeacherPhoto = async (event, teacher) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !teacher?.id) return
    setAdminActionError('')
    setPhotoUploadId(teacher.id)
    try {
      const dataUrl = await photoFileToDataUrl(file)
      await shareTeacherPhoto(teacher.id, dataUrl)
      updateAccount(teacher.id, { profilePhotoUrl: dataUrl, teacher: { ...(teacher.teacher || {}), photo: dataUrl } })
      /* refresh() bumps `version`, which is the ProfilePhoto refreshKey on
         every row, so the new face appears without a page reload. */
      refresh()
    } catch (uploadError) {
      setAdminActionError(`${teacher.fullName}'s photo could not be saved: ${uploadError.message}`)
    } finally {
      setPhotoUploadId('')
    }
  }

  /*
   * Families and teachers without a mailbox still chat: their dashboard
   * widget keys the thread to a synthetic local address built from the
   * account id (see SupportChatWidget), so the admin side must open that
   * same key. Passing a bare phone login failed email validation here and
   * orphaned the thread from the one the student actually sees.
   */
  const chatKeyFor = chatKeyForAccount

  const launchSupportChat = async (email, fullName) => {
    setAdminActionError('')
    try {
      if (cloudSyncEnabled()) {
        const { supabase } = await import('./supabaseClient.js')
        if (supabase) {
          // Fetch existing support conversations
          const { data: convs, error: fetchErr } = await supabase.from('support_conversations').select('*')
          if (fetchErr) throw fetchErr
          
          let found = convs?.find(c => c.parent_email?.toLowerCase() === email?.toLowerCase() || c.parent_name?.toLowerCase() === fullName?.toLowerCase());
          if (!found) {
            const { data, error: createErr } = await supabase.rpc('create_support_conversation', {
              parent_name: fullName,
              parent_email: email,
              visitor_language: 'en',
              /* Shown to the parent as the opening line of their support
               thread, so it has to read like something a person would
               write - not "Admin initiated chat with <name>." */
            first_message: 'Conversation opened by TutorPro Admin.',
            });
            if (createErr) throw createErr;
            setInitialSupportId(data.conversationId);
            setSupportChatPerson({ id: data.conversationId, name: fullName });
          } else {
            setInitialSupportId(found.id);
            setSupportChatPerson({ id: found.id, name: found.parent_name || fullName });
          }
        }
      } else {
        // Local mode chat fallback
        const localConvs = JSON.parse(localStorage.getItem('tutorpro_local_support_threads_v1') || '[]')
        let found = localConvs.find(c => c.email?.toLowerCase() === email?.toLowerCase())
        if (!found) {
          const newConv = {
            id: 'local-conv-' + crypto.randomUUID(),
            parentName: fullName,
            email: email,
            messages: [{ id: crypto.randomUUID(), sender: 'admin', body: 'Conversation opened by TutorPro Admin.', createdAt: new Date().toISOString() }],
            status: 'open',
            createdAt: new Date().toISOString()
          }
          localConvs.push(newConv)
          localStorage.setItem('tutorpro_local_support_threads_v1', JSON.stringify(localConvs))
          setInitialSupportId(newConv.id)
          setSupportChatPerson({ id: newConv.id, name: fullName })
        } else {
          setInitialSupportId(found.id)
          setSupportChatPerson({ id: found.id, name: found.parentName || fullName })
        }
      }
      
      /*
       * It used to do this here:
       *     setActive('support'); setManagedAccount(null); setManagedLearnerId('')
       * - the whole page jumped to the support inbox and shut the profile
       * you were reading. Worse, the inbox then opened whichever
       * conversation was first in the list, because `initialConversationId`
       * was passed to a component that did not accept the prop.
       *
       * The conversation now opens where you are, in the docked panel.
       */
    } catch (e) {
      setAdminActionError(`Could not initiate chat: ${e.message}`);
    }
  }

  const openManagedTeacher = (teacherId) => {
    setAdminActionError('')
    let teacher = getAccountById(teacherId)
    if (!teacher) {
      const fallbackTeacher = teachers.find(t => t.id === teacherId)
      if (fallbackTeacher) teacher = fallbackTeacher
    }
    if (!teacher) {
      const bookingForName = bookings.find(b => b.teacherId === teacherId)
      teacher = {
        id: teacherId,
        role: 'teacher',
        status: 'approved',
        fullName: bookingForName?.teacherName || 'TutorPro Online English Teacher',
        teacher: {
          specialization: 'Both Curricula',
          bio: 'Teacher profile setup is loaded from sync. Configure their local rates below.',
          education: 'Verified ESL Instructor',
          experience: 5,
          languages: 'English',
          pesoRate: 350
        }
      }
    }
    
    // Self-healing: Force role to lowercase 'teacher' to correct any old browser storage caches!
    if (teacher) {
      teacher.role = 'teacher'
      if (!teacher.teacher) {
        teacher.teacher = {
          specialization: 'Both Curricula',
          bio: 'Teacher profile setup is loaded from sync. Configure their local rates below.',
          education: 'Verified ESL Instructor',
          experience: 5,
          languages: 'English',
          pesoRate: 350
        }
      }
    }

    if (!teacher || teacher.role?.toLowerCase() !== 'teacher') {
      setAdminActionError('Teacher profile could not be loaded from this browser. Refresh the registrations list and try again.')
      return
    }
    setManagedLearnerId('')
    setManagedAccount(teacher)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch { window.scrollTo(0, 0) }

    if (cloudSyncEnabled()) {
      withTimeout(fetchCloudProfiles(), 8000, 'Cloud refresh timed out.')
        .then((profiles) => {
          if (profiles.length) mergeCloudAccounts(profiles, { reconcile: true })
          const refreshed = getAccountById(teacherId)
          if (refreshed?.role?.toLowerCase() === 'teacher') setManagedAccount(refreshed)
        })
        .catch(() => {
          // The already-open local profile remains available to the administrator.
        })
    }
  }

  const runEmailTemplateCheck = async () => {
    setCheckingEmail(true)
    setEmailCheck(null)
    try {
      const result = await pingBookingEmailTemplate()
      setEmailCheck(result)
    } catch (checkError) {
      setEmailCheck({ upToDate: false, reason: checkError.message })
    } finally {
      setCheckingEmail(false)
    }
  }

  /*
   * Test accounts.
   *
   * Automated checks have to sign up through the real form to prove
   * registration works, and every one of those sign-ups lands in the live
   * Students list. Deleting them properly means deleting the Supabase AUTH
   * user, which only the service-role key can do, so the work happens in
   * /api/admin/test-accounts.js. The matching rules live in
   * src/testAccounts.js and are applied again on the server before anything
   * is removed, so this button cannot delete a real family even if the
   * request were tampered with.
   */
  const findTestAccountsToRemove = async () => {
    setTestAccountsBusy('list')
    setTestAccountsError('')
    setTestAccountsRemoved(null)
    try {
      const result = await listTestAccounts()
      setTestAccounts(result.accounts || [])
    } catch (error) {
      setTestAccountsError(error.message)
      setTestAccounts(null)
    } finally {
      setTestAccountsBusy('')
    }
  }

  const removeTestAccounts = async () => {
    if (!testAccounts?.length) return
    setTestAccountsBusy('delete')
    setTestAccountsError('')
    try {
      const result = await deleteTestAccounts(testAccounts.map((item) => item.id))
      setTestAccountsRemoved(result)
      setTestAccounts([])
      /* The Students list is built from the cloud profiles, so pull them
         again. `reconcile: true` is what drops the rows that have just gone,
         exactly as the background sync does. */
      const profiles = await fetchCloudProfiles()
      mergeCloudAccounts(profiles, { reconcile: true })
      setVersion((value) => value + 1)
    } catch (error) {
      setTestAccountsError(error.message)
    } finally {
      setTestAccountsBusy('')
    }
  }

  const openManagedStudent = (studentId, learnerId) => {
    setAdminActionError('')
    let student = getAccountById(studentId)
    if (!student) {
      const fallbackStudent = students.find(s => s.id === studentId)
      if (fallbackStudent) student = fallbackStudent
    }
    if (!student) {
      const bookingForName = bookings.find(b => b.studentId === studentId)
      student = {
        id: studentId,
        role: 'student',
        status: 'active',
        parentName: bookingForName?.learnerName || 'TutorPro Parent',
        fullName: bookingForName?.learnerName || 'TutorPro Student',
        children: [{
          id: learnerId || crypto.randomUUID(),
          name: bookingForName?.learnerName || 'Student',
          goal: 'Speaking with confidence',
          frequency: '1–2 weekly',
          accessStatus: 'active',
          progress: 18,
          streak: 0,
          lessonsCompleted: 0,
          achievements: []
        }]
      }
      student.child = student.children[0]
    }
    
    // Self-healing: Force role to lowercase 'student' to correct any old browser storage caches!
    if (student) {
      student.role = 'student'
      if (!student.children || !student.children.length) {
        student.children = [{
          id: learnerId || crypto.randomUUID(),
          name: student.fullName || 'Student',
          goal: 'Speaking with confidence',
          frequency: '1–2 weekly',
          accessStatus: 'active',
          progress: 18,
          streak: 0,
          lessonsCompleted: 0,
          achievements: []
        }]
        student.child = student.children[0]
      }
    }

    if (!student || student.role?.toLowerCase() !== 'student') {
      setAdminActionError('Student profile could not be loaded from this browser. Refresh the registrations list and try again.')
      return
    }
    setManagedLearnerId(learnerId || student.child?.id || '')
    setManagedAccount(student)
    try { window.scrollTo({ top: 0, behavior: 'smooth' }) } catch { window.scrollTo(0, 0) }

    if (cloudSyncEnabled()) {
      withTimeout(fetchCloudProfiles(), 8000, 'Cloud refresh timed out.')
        .then((profiles) => {
          if (profiles.length) mergeCloudAccounts(profiles, { reconcile: true })
          const refreshed = getAccountById(studentId)
          if (refreshed?.role?.toLowerCase() === 'student') setManagedAccount(refreshed)
        })
        .catch(() => {
          // The already-open local profile remains available to the administrator.
        })
    }
  }
  const setLearnerGoal = async (accountId, learnerId, goal) => {
    const normalizedGoal = goal.trim()
    if (normalizedGoal.length < 3 || normalizedGoal.length > 180) throw new Error('Type a learning goal between 3 and 180 characters.')
    setAdminActionError('')
    setProcessingAccountId(accountId)
    const previous = getAccountById(accountId)
    try {
      const updated = updateStudentProfile(accountId, { goal: normalizedGoal, goalManagedByAdmin: true }, learnerId)
      if (cloudSyncEnabled()) await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the learning goal in time.')
      setManagedAccount((current) => current?.id === accountId ? updated : current)
      refresh()
      return updated
    } catch (goalUpdateError) {
      const reverted = previous ? updateLocalAccount(accountId, { children: previous.children, child: previous.child }) : null
      if (reverted) setManagedAccount((current) => current?.id === accountId ? reverted : current)
      const message = `${goalUpdateError.message} The learning goal was not changed.`
      setAdminActionError(message)
      throw new Error(message, { cause: goalUpdateError })
    } finally {
      setProcessingAccountId('')
    }
  }

  const setLearnerStatus = async (accountId, learnerId, accessStatus) => {
    setAdminActionError('')
    setProcessingAccountId(accountId)
    const previous = getAccountById(accountId)
    try {
      const updated = updateLearnerAccess(accountId, learnerId, accessStatus)
      if (cloudSyncEnabled()) await withTimeout(updateCloudProfile(updated), 8000, 'Supabase did not confirm the student status in time.')
      setManagedAccount((current) => current?.id === accountId ? updated : current)
      refresh()
    } catch (statusError) {
      const reverted = previous ? updateLocalAccount(accountId, { children: previous.children, child: previous.child }) : null
      if (reverted) setManagedAccount((current) => current?.id === accountId ? reverted : current)
      setAdminActionError(`${statusError.message} The student status was not changed in Supabase.`)
    } finally {
      setProcessingAccountId('')
    }
  }
  const restoreDeletedFamily = async (accountId) => {
    setRestoringTrashId(accountId)
    setTrashError('')
    try {
      const { account } = restoreFamily(accountId)
      if (cloudSyncEnabled()) await restoreCloudProfile(account).catch(() => {})
      refresh()
    } catch (restoreError) {
      setTrashError(restoreError?.message || 'The family could not be restored.')
    } finally {
      setRestoringTrashId('')
    }
  }

  const removeStudentRegistration = async (profile, isFinalStudent) => {
    const isPrimary = profile.account.child?.id === profile.learner.id
    /* Undo for accidental deletions (owner, 2026-11-07): snapshot the whole
       family - account, learners, bookings - before anything is removed. */
    if (isFinalStudent) {
      try { captureFamily(profile.account.id) } catch { /* undo stays unavailable, deletion still proceeds */ }
    }
    removeStudentBookingData(profile.account.id, isFinalStudent ? undefined : profile.learner.id, isPrimary)
    if (isFinalStudent) {
      await Promise.allSettled((profile.account.children || [profile.learner]).map((learner) => deleteProfileMediaOwner(`${profile.account.id}-${learner.id}`)))
      await deleteProfileMediaOwner(profile.account.id).catch(() => 0)
      removeStudentAccount(profile.account.id)
    } else {
      await deleteProfileMediaOwner(`${profile.account.id}-${profile.learner.id}`).catch(() => 0)
      removeStudentLearner(profile.account.id, profile.learner.id)
    }
    const refreshedFamily = getAccountById(profile.account.id)
    if (!refreshedFamily) {
      setManagedAccount(null)
      setManagedLearnerId('')
      setActive('students')
    } else if (managedAccount?.id === profile.account.id) {
      setManagedAccount(refreshedFamily)
      setManagedLearnerId(refreshedFamily.children?.[0]?.id || '')
    }
    setStudentToRemove(null)
    refresh()
  }
  const removeTeacherRegistration = async (teacher) => {
    setAdminActionError('')
    setProcessingAccountId(teacher.id)
    try {
      await withTimeout(removeTeacherAccount(teacher.id), 10000, 'Teacher deletion was not confirmed in time.')
      removeTeacherBookingData(teacher.id)
      await deleteProfileMediaOwner(teacher.id).catch(() => 0)
      if (managedAccount?.id === teacher.id) setManagedAccount(null)
      setTeacherToRemove(null)
      setActive('teachers')
      refresh()
    } catch (removeError) {
      setAdminActionError(`${removeError.message} The teacher profile was not deleted.`)
      throw removeError
    } finally {
      setProcessingAccountId('')
    }
  }

  const reserveAdminTeacherSlot = async () => {
    setAdminReserveError('')
    setAdminReserveMessage('')
    if (!selectedCalendarTeacher) {
      setAdminReserveError('Select a teacher first.')
      return
    }
    if (!bookingStudent || !bookingLearner || bookingLearner.incomplete) {
      setAdminReserveError('Select a complete student profile to reserve this slot.')
      return
    }
    if (!adminReserveSlot?.date || !adminReserveSlot?.time) {
      setAdminReserveError('Click an available slot on the teacher schedule first.')
      return
    }
    setAdminReserving(true)
    try {
      let booking = createBooking({
        teacherId: selectedCalendarTeacher.id,
        teacherName: selectedCalendarTeacher.fullName,
        studentId: bookingStudent.id,
        learnerId: bookingLearner.id,
        learnerName: bookingLearner.name,
        learnerProfile: bookingLearner,
        date: adminReserveSlot.date,
        time: adminReserveSlot.time,
        duration: Number(adminReserveDuration),
        focus: adminReserveFocus,
        note: adminReserveNote,
        classKind: adminReserveKind,
      })
      booking = updateBooking(booking.id, { status: 'confirmed', reservedByAdmin: true })
      if (cloudSyncEnabled()) await withTimeout(syncBookingNow(booking), 10000, 'The reserved booking did not sync in time.')
      void notifyBookingParticipants(booking, 'confirmed')
      setManagedBooking(booking)
      setAdminReserveSlot(null)
      setAdminReserveMessage(`${adminReserveKind === 'trial' ? 'Free trial' : 'Regular class'} reserved for ${bookingLearner.name} on ${formatLessonDate(booking.date, booking.time, true)} at ${formatTime(booking.time, booking.date)}. ${selectedCalendarTeacher.fullName} sees it marked as ${adminReserveKind === 'trial' ? 'a trial' : 'a regular class'}.`)
      refresh()
    } catch (reserveError) {
      setAdminReserveError(reserveError.message)
    } finally {
      setAdminReserving(false)
    }
  }

  const setBookingStatus = (bookingId, status) => {
    const previous = bookings.find((booking) => booking.id === bookingId)
    const updatedBooking = updateBooking(bookingId, { status })
    if (status === 'completed' && previous?.status !== 'completed') {
      const student = getAccountById(updatedBooking.studentId)
      const teacher = getAccountById(updatedBooking.teacherId)
      const lessonLearner = student?.children?.find((item) => item.id === updatedBooking.learnerId) || student?.child
      if (lessonLearner) {
        updateStudentProfile(student.id, {
          lessonsCompleted: (lessonLearner.lessonsCompleted || 0) + 1,
          progress: Math.min(100, (lessonLearner.progress || 0) + 8),
          streak: (lessonLearner.streak || 0) + 1,
          achievements: [...new Set([...(lessonLearner.achievements || []), 'Lesson learner'])],
        }, lessonLearner.id)
      }
      if (teacher?.teacher) {
        updateTeacherProfile(teacher.id, { lessonsCompleted: (teacher.teacher.lessonsCompleted || 0) + 1 })
      }
    }
    if (['confirmed', 'cancelled', 'declined'].includes(status)) {
      syncBookingNow(updatedBooking)
        .then(() => notifyBookingParticipants(updatedBooking, status === 'confirmed' ? 'confirmed' : 'cancelled'))
        .catch(() => {})
    } else if (['ongoing', 'absent', 'completed', 'pending'].includes(status)) {
      // Same omission as the teacher dashboard: 'completed' was never synced,
      // so a class marked finished here stayed unfinished everywhere else.
      syncBookingNow(updatedBooking).catch(() => {})
    }
    refresh()
  }

  /* Owner, 2026-11-04: admins can remove a booked class from the calendar
     for good - local store plus the shared cloud table. */
  const deleteCalendarClass = async (booking) => {
    const removed = await deleteBooking(booking.id)
    refresh()
    if (!removed) throw new Error('That class was already removed from the calendar.')
    return booking
  }

  const unbookCalendarClass = async (booking) => {
    const updated = updateBooking(booking.id, { status: 'cancelled', cancelledBy: 'admin', cancelledAt: new Date().toISOString() })
    refresh()
    if (cloudSyncEnabled()) await withTimeout(syncBookingNow(updated), 10000, 'The shared booking database did not confirm the cancellation in time.')
    void notifyBookingParticipants(updated, 'cancelled')
    return updated
  }

  const nav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'teachers', label: 'Teachers', icon: UserCheck, badge: pendingTeachers },
    { id: 'students', label: 'Students', icon: GraduationCap },
    { id: 'support', label: 'Parents/Teachers support', icon: MessageSquareText, badge: supportUnread },
    { id: 'reviews', label: 'Parent reviews', icon: Star },
    { id: 'website', label: 'Website controls', icon: Globe2 },
    { id: 'referrals', label: 'Referral growth', icon: Award },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'bookings', label: 'All bookings', icon: CalendarCheck2, badge: bookingStats.pending },
    { id: 'courseware', label: 'Courseware', icon: BookOpen },
    { id: 'letdocs', label: 'Licensure Examination for Teachers', icon: FileText },
    { id: 'payments', label: 'Payments', icon: Coins },
    { id: 'funnel', label: 'Growth funnel', icon: TrendingUp },
    { id: 'followups', label: 'Follow-ups', icon: MessageSquareText },
    { id: 'sharelinks', label: 'Share links', icon: Award },
    { id: 'analytics', label: 'Analytics', icon: TrendingUp },
    { id: 'homework', label: 'Homework', icon: BookOpen },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'backup', label: 'Backup & usage', icon: HardDrive },
    { id: 'profile', label: 'Admin account', icon: ShieldCheck },
  ]

  const exitManagedDashboard = () => {
    setManagedAccount(null)
    setManagedLearnerId('')
    refresh()
  }

  if (CLASSROOM_ENABLED && !classroomRegionNotice() && classroomBooking && OnlineClassroom) return <Suspense fallback={<ClassroomBootFallback />}><OnlineClassroom booking={classroomBooking} account={account} onExit={() => setClassroomBooking(null)} /></Suspense>

  const managedRole = managedAccount?.role?.toLowerCase()

  if (managedRole === 'teacher') {
    return (
      <AdminRenderErrorBoundary>
        <PortalShell account={account} role="admin" active="teachers" onActive={(section) => { exitManagedDashboard(); setActive(section) }} onHome={onHome} onLogout={onLogout} navItems={nav}>
          <RoleErrorBoundary onBack={exitManagedDashboard}>
            <AdminTeacherProfile teacher={managedAccount} onBack={exitManagedDashboard} onStatusChange={setStatus} onRemove={setTeacherToRemove} processing={processingAccountId === managedAccount.id} error={adminActionError} onOpenChat={launchSupportChat} />
          </RoleErrorBoundary>
          {teacherToRemove && <RemoveTeacherDialog teacher={teacherToRemove} onClose={() => setTeacherToRemove(null)} onConfirm={removeTeacherRegistration} />}
          {/* A profile page is its own return, so the docked conversation
              has to be rendered here too - otherwise the Message button on
              a profile set the state and nothing appeared. */}
          {supportChatPerson && (
            <SupportThreadDock
              key={supportChatPerson.id}
              conversationId={supportChatPerson.id}
              fallbackName={supportChatPerson.name}
              onClose={() => setSupportChatPerson(null)}
            />
          )}
        </PortalShell>
      </AdminRenderErrorBoundary>
    )
  }

  if (managedRole === 'student') {
    return (
      <AdminRenderErrorBoundary>
        <PortalShell account={account} role="admin" active="students" onActive={(section) => { exitManagedDashboard(); setActive(section) }} onHome={onHome} onLogout={onLogout} navItems={nav}>
          <RoleErrorBoundary onBack={exitManagedDashboard}>
            <AdminStudentProfile key={`${managedAccount.id}-${managedLearnerId}`} account={managedAccount} learnerId={managedLearnerId} onBack={exitManagedDashboard} onStatusChange={setLearnerStatus} onGoalChange={setLearnerGoal} onRemove={setStudentToRemove} processing={processingAccountId === managedAccount.id} error={adminActionError} teachers={teachers} onOpenChat={launchSupportChat} onAccountChange={(updated) => { setManagedAccount(updated); refresh() }} />
          </RoleErrorBoundary>
          {studentToRemove && <RemoveStudentDialog profile={studentToRemove} onClose={() => setStudentToRemove(null)} onConfirm={removeStudentRegistration} />}
          {/* A profile page is its own return, so the docked conversation
              has to be rendered here too - otherwise the Message button on
              a profile set the state and nothing appeared. */}
          {supportChatPerson && (
            <SupportThreadDock
              key={supportChatPerson.id}
              conversationId={supportChatPerson.id}
              fallbackName={supportChatPerson.name}
              onClose={() => setSupportChatPerson(null)}
            />
          )}
        </PortalShell>
      </AdminRenderErrorBoundary>
    )
  }

  /* One row of the students table. Lifted out of the JSX so the table can
     be grouped by country without duplicating any of it. */
  const renderStudentRow = ({ account: student, learner: rowLearner }) => <div className="admin-table__row" key={rowLearner.id}><div className="table-person"><ProfilePhoto accountId={`${student.id}-${rowLearner.id}`} name={rowLearner.name || student.parentName} refreshKey={version} className={`table-avatar-photo table-avatar--${avatarTone(student.parentName)}`} /><div><strong><button type="button" className="chat-name-button" onClick={() => launchSupportChat(chatKeyFor(student), student.parentName)} title={`Message ${student.parentName}`}>{student.parentName}</button></strong><small title={student.loginId || student.email}>{student.loginId || student.email}</small><small>Registered {registrationDateLabel(student.createdAt) || 'on an unknown date'}</small></div></div><div><strong>{rowLearner.name}</strong><small>{rowLearner.year}</small></div><div><strong>{rowLearner.curriculum}</strong><small>{rowLearner.goal}</small></div><div><StatusBadge status={rowLearner.accessStatus} />{!recoveryStateFor(student).reachableAt && <span className="login-missing-chip" title={`${student.parentName} signed up with ${student.loginId || 'a phone number'}, which is not a mailbox. Open their profile to add a recovery email, or they cannot reset their own password.`}><AlertTriangle size={12} /> No reset email</span>}</div><div className="table-actions"><button type="button" className="table-access-button" onClick={() => openManagedStudent(student.id, rowLearner.id)} disabled={processingAccountId === student.id} title="Access student dashboard"><Eye size={15} /> {processingAccountId === student.id ? 'Opening…' : 'Open'}</button>{!rowLearner.incomplete && (rowLearner.accessStatus === 'active' ? <button className="table-action table-action--suspend" onClick={() => setLearnerStatus(student.id, rowLearner.id, 'suspended')} title={`Suspend ${rowLearner.name}'s profile`}><Ban size={16} /></button> : <button className="table-action table-action--approve" onClick={() => setLearnerStatus(student.id, rowLearner.id, 'active')} title={`Restore ${rowLearner.name}'s profile`}><UserCheck size={16} /></button>)}<button className="table-action table-action--delete" onClick={() => setStudentToRemove({ account: student, learner: rowLearner })} title={`Remove ${rowLearner.name}'s registration`}><Trash2 size={16} /></button></div></div>

  return (
    <PortalShell account={account} role="admin" active={active} onActive={setActive} onHome={onHome} onLogout={onLogout} navItems={nav}>
      <SyncHealthBanner account={account} />
      {adminActionError && <div className="portal-error admin-action-error" role="alert">{adminActionError}</div>}
      {active === 'overview' && (
        <div className="portal-view">
          <section className="admin-welcome"><div><span className="portal-kicker">TutorPro Online English command centre</span><span className={`admin-live-sync admin-live-sync--${cloudStatus}`}><i /> {cloudStatus === 'connected' ? 'Supabase live sync' : cloudStatus === 'connecting' ? 'Connecting shared database' : cloudStatus === 'error' ? 'Cloud sync needs attention' : 'This-browser sync'}</span><h1>Everything important, under control.</h1><p>New student and teacher registrations appear automatically with complete profile controls.</p></div><span className="admin-welcome__shield"><ShieldCheck size={34} /></span></section>
          {cloudError && <div className="portal-error admin-cloud-error" role="alert">{cloudError} Check the Supabase setup and administrator membership.</div>}

          <section className="portal-card admin-email-check">
            <div className="portal-card__heading portal-card__heading--small">
              <div>
                <span className="portal-kicker">Email language</span>
                <h2>Are booking emails in the right language?</h2>
                <p>Email wording is stored in Supabase, not on this website, so it does not update when the site does. This checks which version is live. Nothing is sent.</p>
              </div>
              <button className="portal-primary-button" type="button" onClick={runEmailTemplateCheck} disabled={checkingEmail}>
                {checkingEmail ? 'Checking…' : 'Run check'} <MailCheck size={16} />
              </button>
            </div>
            {emailCheck && (
              <div className={`admin-email-check__result ${emailCheck.upToDate ? 'is-ok' : 'is-bad'}`} role="status">
                {emailCheck.upToDate ? (
                  <>
                    <strong>✅ Up to date — every email goes out in one language</strong>
                    <p>Each parent and teacher receives the email in their own language, chosen from their IP address. {emailCheck.languages?.length || 0} languages are available.</p>
                  </>
                ) : (
                  <>
                    <strong>⚠️ Still sending the old English + Chinese email</strong>
                    <p>{emailCheck.reason || 'The deployed email template is the old bilingual one.'} This is why a booking email arrived with Chinese in it. Fixing it takes about three minutes and has to be done once, by hand:</p>
                    <ol>
                      <li>Open <a href="https://supabase.com/dashboard/project/losmkvvwzijipqrlelyt/functions" target="_blank" rel="noopener noreferrer">Supabase → Edge Functions</a> and click <b>booking-notification</b>.</li>
                      <li>Delete everything in the editor and paste the whole of <code>supabase/functions/booking-notification/index.ts</code> from your project.</li>
                      <li>Press <b>Deploy</b>, wait for it to finish, then press <b>Run check</b> here again.</li>
                    </ol>
                    <small>Full instructions with screenshots of each step are in <code>docs/email-language-fix.md</code>.</small>
                  </>
                )}
              </div>
            )}
          </section>
          <section className="portal-card admin-test-accounts">
            <div className="portal-card__heading portal-card__heading--small">
              <div>
                <span className="portal-kicker">Housekeeping</span>
                <h2>Test accounts in your Students list</h2>
                <p>Checking that registration works means signing up through the real form, and those sign-ups land here with your real families. This finds them and removes them completely, including the login. Nothing is deleted until you press the second button.</p>
              </div>
              <button className="portal-primary-button" type="button" onClick={findTestAccountsToRemove} disabled={Boolean(testAccountsBusy)}>
                {testAccountsBusy === 'list' ? 'Looking…' : 'Find test accounts'} <Search size={16} />
              </button>
            </div>
            {testAccountsError && <div className="portal-error" role="alert">{testAccountsError}</div>}
            {testAccountsRemoved && (
              <div className="admin-test-accounts__result is-ok" role="status">
                <strong>Removed {testAccountsRemoved.deleted?.length || 0} test {(testAccountsRemoved.deleted?.length === 1) ? 'account' : 'accounts'}.</strong>
                {Boolean(testAccountsRemoved.failed?.length) && <p>{testAccountsRemoved.failed.length} could not be removed: {testAccountsRemoved.failed.map((item) => `${item.email} (${item.why})`).join(', ')}</p>}
                {Boolean(testAccountsRemoved.refused?.length) && <p>{testAccountsRemoved.refused.length} were skipped because they did not match the test-account rules — that is the safety check doing its job.</p>}
              </div>
            )}
            {testAccounts && !testAccounts.length && !testAccountsRemoved && (
              <div className="admin-test-accounts__result is-ok" role="status">
                <strong>Nothing to clean up. Every account in your list looks like a real family.</strong>
              </div>
            )}
            {Boolean(testAccounts?.length) && (
              <div className="admin-test-accounts__result is-bad">
                <strong>{testAccounts.length} test {testAccounts.length === 1 ? 'account' : 'accounts'} found. Read the list, then delete.</strong>
                <ul className="admin-test-accounts__list">
                  {testAccounts.map((item) => (
                    <li key={item.id}>
                      <b>{item.parentName}</b>
                      <span>{item.email}</span>
                      <small>{item.reason}</small>
                    </li>
                  ))}
                </ul>
                <p>Administrators and teachers can never appear on this list, and the server checks every account again before removing it.</p>
                <button className="portal-primary-button portal-primary-button--danger" type="button" onClick={removeTestAccounts} disabled={Boolean(testAccountsBusy)}>
                  {testAccountsBusy === 'delete' ? 'Deleting…' : `Delete these ${testAccounts.length}`} <Trash2 size={16} />
                </button>
              </div>
            )}
          </section>

          <div className="portal-stat-grid">
            <article><span className="stat-icon stat-icon--blue"><GraduationCap size={21} /></span><div><small>Student profiles</small><strong>{studentProfiles.length}</strong><em>{students.length} family accounts</em></div></article>
            <article><span className="stat-icon stat-icon--orange"><Users size={21} /></span><div><small>Teacher profiles</small><strong>{teachers.length}</strong><em>{pendingTeachers} pending review</em></div></article>
            <article><span className="stat-icon stat-icon--gold"><CalendarDays size={21} /></span><div><small>Total bookings</small><strong>{bookingStats.total}</strong><em>{bookingStats.pending} pending</em></div></article>
            <article><span className="stat-icon stat-icon--green"><CheckCircle2 size={21} /></span><div><small>Lessons completed</small><strong>{bookingStats.completed}</strong><em>Across TutorPro Online English</em></div></article>
          </div>

          <section className="admin-command-center">
            <div className="admin-command-center__header">
              <div><span className="portal-kicker">Command center</span><h2>Growth, revenue and action priorities</h2><p>High-priority operational signals for payments, referrals, teacher payouts, feedback and student credits.</p></div>
              <button className="portal-secondary-button" onClick={exportAdminCommandCenterCsv}><Download size={16} /> Export report</button>
            </div>
            <div className="admin-command-center__metrics">
              <article><span>Revenue</span><strong>${verifiedRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong><small>Verified PayPal payments</small></article>
              <article><span>Teacher payout</span><strong>₱{estimatedTeacherPayout.toLocaleString()}</strong><small>Estimated completed/absent classes</small></article>
              <article><span>Paid students</span><strong>{studentsWithCredits.length}</strong><small>{studentsWithoutCredits.length} need credits</small></article>
              <article><span>Referrals</span><strong>{referralSuccessful}</strong><small>{referralPending} pending first package</small></article>
            </div>
            <div className="admin-command-center__body">
              <div className="admin-action-stack">
                {adminActionItems.map((item) => <button key={item.id} className={`admin-action-stack__item admin-action-stack__item--${item.tone}`} onClick={item.action}><strong>{item.count}</strong><span>{item.label}</span><ChevronRight size={16} /></button>)}
              </div>
              <div className="admin-payout-mini-list">
                <div><span className="portal-kicker">Teacher payout preview</span><h3>Top estimated payouts</h3></div>
                {teacherPayoutRows.slice(0, 4).map((row) => <article key={row.teacher.id}><span>{initials(row.teacher.fullName)}</span><div><strong>{row.teacher.fullName}</strong><small>{row.regularSlots} regular slots · {row.trialEnrolled} enrolled trials · {row.trialNotEnrolled} trials</small></div><b>₱{row.payout.toLocaleString()}</b></article>)}
                {!teacherPayoutRows.length && <small>No teacher payout data yet.</small>}
              </div>
            </div>
          </section>

          <div className="admin-overview-grid">
            <section className="portal-card admin-action-card"><div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Needs attention</span><h2>Teacher approvals</h2></div><button className="portal-text-button" onClick={() => setActive('teachers')}>Manage all <ChevronRight size={15} /></button></div>{teachers.filter((teacher) => teacher.status === 'pending').slice(0, 4).map((teacher) => <div className="approval-row" key={teacher.id}><ProfilePhoto accountId={teacher.id} name={teacher.fullName} refreshKey={version} className="table-avatar-photo" /><div><strong>{teacher.fullName}</strong><small>{teacher.teacher.specialization} · {teacher.teacher.experience} years</small></div><button type="button" onClick={() => setStatus(teacher.id, 'approved')} disabled={processingAccountId === teacher.id}><Check size={15} /> {processingAccountId === teacher.id ? 'Saving…' : 'Approve'}</button></div>)}{!pendingTeachers && <EmptyState icon={UserCheck} title="No profiles waiting" text="New teacher applications will appear here." />}</section>
            <section className="portal-card admin-health-card"><span className="portal-kicker">Platform health</span><h2>Booking flow</h2><div className="health-donut" style={{ '--health': bookingStats.total ? `${Math.round((bookingStats.completed / bookingStats.total) * 100)}%` : '0%' }}><span><strong>{bookingStats.total ? Math.round((bookingStats.completed / bookingStats.total) * 100) : 0}%</strong><small>completed</small></span></div><dl><div><dt><i className="dot dot--orange" />Pending</dt><dd>{bookingStats.pending}</dd></div><div><dt><i className="dot dot--blue" />Confirmed</dt><dd>{bookingStats.confirmed}</dd></div><div><dt><i className="dot dot--green" />Completed</dt><dd>{bookingStats.completed}</dd></div></dl></section>
          </div>
        </div>
      )}

      {active === 'teachers' && (
        <div className="portal-view"><div className="portal-page-heading"><div><span className="portal-kicker">Team management</span><h1>Teachers</h1><p>Add teachers, review credentials and control access to their dashboard.</p></div><button className="portal-primary-button" onClick={() => setShowAddTeacher(true)}><Plus size={17} /> Add teacher</button></div>{teachersMissingLogin.length > 0 && <div className="portal-error login-missing-banner" role="alert"><KeyRound size={18} /><div><strong>{teachersMissingLogin.length} teacher{teachersMissingLogin.length === 1 ? '' : 's'} cannot log in from their own device</strong><span>{teachersMissingLogin.map((item) => item.fullName).join(', ')} {teachersMissingLogin.length === 1 ? 'exists' : 'exist'} only in this browser, because they were added before logins were saved to the shared database. Press the key button beside them, or create every shared login at once — their lessons move across with them.</span><div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '10px', flexWrap: 'wrap' }}><button type="button" className="portal-primary-button" onClick={fixAllTeacherLogins} disabled={bulkLoginFix?.busy}>{bulkLoginFix?.busy ? `Creating ${teachersMissingLogin.length} shared logins…` : `Create shared logins for all ${teachersMissingLogin.length}`}</button><small>Runs here, uploads each profile to the shared database, and every device then sees the same roster.</small></div></div></div>}
      {bulkLoginFix && !bulkLoginFix.busy && bulkLoginFix.results.length > 0 && (
        <section className="portal-card" style={{ marginTop: '14px' }}>
          <div className="portal-card__heading portal-card__heading--small"><div><span className="portal-kicker">Shared login results</span><h2>Hand each teacher these credentials</h2><p>These profiles now live in the shared database. Your other devices pick them up on their next refresh.</p></div><button type="button" className="portal-text-button" onClick={() => setBulkLoginFix(null)}>Dismiss</button></div>
          {bulkLoginFix.results.map((item) => (item.error
            ? <div className="portal-error" role="alert" key={item.name} style={{ margin: '6px 0' }}><strong>{item.name}:</strong> {item.error}</div>
            : <div key={item.name} style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', padding: '8px 0', borderBottom: '1px solid rgba(0,0,0,0.06)' }}><strong>{item.name}</strong><span>{item.email}</span><code style={{ background: 'rgba(0,0,0,0.06)', padding: '2px 8px', borderRadius: '6px' }}>{item.password}</code><small>{item.moved} booking{item.moved === 1 ? '' : 's'} moved across</small></div>))}
        </section>
      )}<section className="portal-card admin-table-card"><div className="admin-table admin-table--teachers"><div className="admin-table__head"><span>Teacher</span><span>Profile</span><span>Credentials</span><span>Status</span><span>Controls</span></div>{teachers.map((teacher) => <div className="admin-table__row" key={teacher.id}><div className="table-person"><label className={`table-avatar-upload${photoUploadId === teacher.id ? ' is-busy' : ''}`} title={`Upload a photo for ${teacher.fullName}`}><ProfilePhoto accountId={teacher.id} name={teacher.fullName} refreshKey={version} className="table-avatar-photo" /><span><Camera size={13} /></span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadTeacherPhoto(event, teacher)} /></label><div><strong><button type="button" className="chat-name-button" onClick={() => launchSupportChat(chatKeyFor(teacher), teacher.fullName)} title={`Message ${teacher.fullName}`}>{teacher.fullName}</button></strong><small>{teacher.loginId || teacher.email}</small></div></div><div><strong>{teacher.teacher.specialization}</strong><small>{teacher.teacher.experience} years · {teacher.teacher.languages}{teacher.teacher.shift === 'night' ? ' · Night shift' : teacher.teacher.shift === 'day' ? ' · Day shift' : ''}</small></div><div><strong>{teacher.teacher.credentials?.length || 0} files</strong><small>{teacher.teacher.credentials?.join(', ') || teacher.teacher.education}</small></div><div><StatusBadge status={teacher.status} />{!hasSharedLogin(teacher) && <span className="login-missing-chip" title={describeTeacherLogin(teacher)}><KeyRound size={12} /> No phone login</span>}</div><div className="table-actions"><button type="button" className={`table-action table-action--calendar${calendarTeacherId === teacher.id ? ' is-open' : ''}`} onClick={() => { setCalendarTeacherId(calendarTeacherId === teacher.id ? '' : teacher.id); setCalendarTeacherWeek(0) }} title={`View ${teacher.fullName}'s weekly calendar`} aria-expanded={calendarTeacherId === teacher.id}><CalendarDays size={16} /></button>{!hasSharedLogin(teacher) && <button type="button" className="table-action table-action--fix-login" onClick={() => setTeacherToFix(teacher)} title={`Create a database login for ${teacher.fullName} so they can sign in on their own device`}><KeyRound size={16} /></button>}<button type="button" className="table-access-button" onClick={() => openManagedTeacher(teacher.id)} disabled={processingAccountId === teacher.id} title="Access teacher dashboard"><Eye size={15} /> {processingAccountId === teacher.id ? 'Opening…' : 'Open'}</button>{teacher.status !== 'approved' && <button type="button" className="table-action table-action--approve" onClick={() => setStatus(teacher.id, 'approved')} disabled={processingAccountId === teacher.id} title="Approve and synchronize teacher"><UserCheck size={16} /></button>}{teacher.status !== 'rejected' && !teacher.systemProfile && <button type="button" className="table-action table-action--reject" onClick={() => setStatus(teacher.id, 'rejected')} disabled={processingAccountId === teacher.id} title="Reject teacher"><XCircle size={16} /></button>}{teacher.status === 'approved' && <button type="button" className="table-action table-action--suspend" onClick={() => setStatus(teacher.id, 'suspended')} disabled={processingAccountId === teacher.id} title="Suspend teacher"><Ban size={16} /></button>}{!teacher.systemProfile && <button type="button" className="table-action table-action--delete" onClick={() => setTeacherToRemove(teacher)} disabled={processingAccountId === teacher.id} title={`Delete ${teacher.fullName}'s teacher profile`}><Trash2 size={16} /></button>}</div>{calendarTeacherId === teacher.id && (
              <div className="admin-teacher-calendar">
                <div className="admin-teacher-calendar__head">
                  <div>
                    <span className="portal-kicker">Weekly calendar</span>
                    <strong>{teacher.fullName}&rsquo;s availability</strong>
                    <small>{teacher.teacher?.shift === 'night' ? 'Night shift · 21:00 – 03:00 Manila time' : teacher.teacher?.shift === 'day' ? 'Day shift · 08:00 – 18:00 Manila time' : 'No shift preset chosen yet'}</small>
                  </div>
                  <span className="admin-teacher-calendar__sum">{(teacher.teacher?.availabilitySlots || []).length} slots · {((teacher.teacher?.availabilitySlots || []).length / 2).toFixed(1)} hours/week</span>
                </div>
                {(teacher.teacher?.availabilitySlots || []).length > 0 ? (
                  <ScheduleCalendar
                    weekOffset={calendarTeacherWeek}
                    onWeekOffset={setCalendarTeacherWeek}
                    availabilitySlots={teacher.teacher?.availabilitySlots || []}
                    bookings={getBookings({ teacherId: teacher.id })}
                  />
                ) : (
                  <p className="admin-teacher-calendar__empty">This teacher has not saved any recurring availability yet. It appears here the moment they press Save availability in their own dashboard.</p>
                )}
                <small>Read-only view - times are shown in your own time zone. The teacher edits this calendar from their dashboard; booked lessons appear as locked blocks.</small>
              </div>
            )}</div>)}</div></section></div>
      )}

      {active === 'students' && (
        <div className="portal-view"><div className="portal-page-heading"><div><span className="portal-kicker">Learner community</span><h1>Students</h1><p>Manage every learner’s profile, access status and dashboard.</p></div></div>
          {listFamilyTrash().length > 0 && (
            <section className="portal-card family-trash-card">
              <div className="family-trash-head"><Trash2 size={17} /><div><strong>Recently deleted families</strong><small>Kept 30 days on this device. Restoring brings back the login, the learners and their booked classes - the parent's original password keeps working.</small></div></div>
              {listFamilyTrash().map((entry) => (
                <div className="family-trash-row" key={entry.id}>
                  <div><strong>{entry.account.parentName || entry.account.fullName || entry.account.email}</strong><small>{entry.account.email} · deleted {new Date(entry.deletedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })} · {(entry.account.children || []).length} learner{(entry.account.children || []).length === 1 ? '' : 's'} · {(entry.bookings || []).length} booking{(entry.bookings || []).length === 1 ? '' : 's'}</small></div>
                  <div className="family-trash-row__actions">
                    <button type="button" className="portal-primary-button" onClick={() => restoreDeletedFamily(entry.id)} disabled={restoringTrashId === entry.id}>{restoringTrashId === entry.id ? 'Restoring…' : 'Restore'}</button>
                    <button type="button" className="button" onClick={() => { discardFamily(entry.id); refresh() }}>Discard</button>
                  </div>
                </div>
              ))}
              {trashError && <div className="portal-error" role="alert">{trashError}</div>}
            </section>
          )}
          <section className="students-overview">
          <div className="students-stats">
            <article className="students-stat"><span className="students-stat__icon students-stat__icon--blue"><GraduationCap size={18} /></span><div><strong>{studentProfiles.length}</strong><small>Learner{studentProfiles.length === 1 ? '' : 's'}</small></div></article>
            <article className="students-stat"><span className="students-stat__icon students-stat__icon--violet"><Users size={18} /></span><div><strong>{students.length}</strong><small>{students.length === 1 ? 'Family' : 'Families'}</small></div></article>
            <article className="students-stat"><span className="students-stat__icon students-stat__icon--green"><Globe2 size={18} /></span><div><strong>{studentCountries.filter((country) => country.code !== 'UNKNOWN').length}</strong><small>Countries</small></div></article>
            <article className={`students-stat${suspendedLearnerCount ? ' students-stat--alert' : ''}`}><span className="students-stat__icon students-stat__icon--amber"><Ban size={18} /></span><div><strong>{suspendedLearnerCount}</strong><small>Suspended</small></div></article>
          </div>

          <div className="students-toolbar">
            <label className="students-search">
              <Search size={17} />
              <input type="search" value={studentSearch} onChange={(event) => setStudentSearch(event.target.value)} placeholder="Search a parent, student or email…" aria-label="Search students" />
              {Boolean(studentSearch) && <button type="button" onClick={() => setStudentSearch('')} aria-label="Clear search"><X size={15} /></button>}
            </label>
            <span className="students-toolbar__count">{visibleStudentProfiles.length} of {studentProfiles.length} shown</span>
          </div>

          {/* One row of countries that scrolls sideways rather than wrapping
              into a ragged block. Each is a filter. */}
          <div className="students-countries" role="group" aria-label="Filter students by country">
            <button type="button" className={`country-chip${studentCountryFilter === 'ALL' ? ' is-selected' : ''}`} aria-pressed={studentCountryFilter === 'ALL'} onClick={() => setStudentCountryFilter('ALL')}>
              <Globe2 size={15} /><span>All countries</span><b>{studentProfiles.length}</b>
            </button>
            {studentCountries.map((country) => <button type="button" key={country.code} className={`country-chip${country.code === 'UNKNOWN' ? ' country-chip--unknown' : ''}${studentCountryFilter === country.code ? ' is-selected' : ''}`} aria-pressed={studentCountryFilter === country.code} onClick={() => setStudentCountryFilter(studentCountryFilter === country.code ? 'ALL' : country.code)}>
              <CountryMark country={country.code} /><span>{country.code === 'UNKNOWN' ? 'Awaiting location' : countryLabel(country.code)}</span><b>{country.learners}</b>
            </button>)}
          </div>

          <p className="students-privacy"><ShieldCheck size={14} /> Countries are estimated from the visitor’s IP at sign-up. Only the country code is stored — never an IP address.</p>
        </section>

        <section className="portal-card student-registration-report">
          <div className="portal-card__heading portal-card__heading--small">
            <div><span className="portal-kicker">Compiled register</span><h2>Student registration dates</h2><p>Every family compiled by the date they registered - one section per day, month totals above, and a CSV for your records.</p></div>
            <button type="button" className="portal-secondary-button" onClick={downloadRegistrationsCsv}><Download size={15} /> Download CSV</button>
          </div>
          <div className="registration-months" style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', margin: '0 0 12px' }}>
            {registrationReport.months.map((month) => <span className="country-chip" key={month.label}><span>{month.label}</span><b>{month.count}</b></span>)}
          </div>
          <div className="admin-table admin-table--registrations">
            <div className="admin-table__head"><span>Family</span><span>Email</span><span>Registered</span></div>
            {registrationReport.days.map((day) => (
              <div className="admin-table__country" key={day.key}>
                <div className="admin-table__country-head"><strong>📅 {day.label}</strong><small>{day.rows.length} registration{day.rows.length === 1 ? '' : 's'} that day</small></div>
                {day.rows.map((row) => (
                  <div className="admin-table__row" key={row.id || row.email}>
                    <div><strong>{row.name}</strong></div>
                    <div><small>{row.email}</small></div>
                    <div><strong>{registrationDateLabel(row.registeredAt) || 'Unknown date'}</strong></div>
                  </div>
                ))}
              </div>
            ))}
            {!registrationReport.rows.length && <EmptyState icon={GraduationCap} title="No registrations yet" text="Family registration dates will compile here as soon as the first account is created." />}
          </div>
        </section>

        <section className="portal-card admin-table-card"><div className="admin-table admin-table--students"><div className="admin-table__head"><span>Family</span><span>Student</span><span>Learning path</span><span>Status</span><span>Controls</span></div>{studentCountrySections.length ? studentCountrySections.map((section) => <div className="admin-table__country" key={section.code}>
            <div className="admin-table__country-head"><CountryMark country={section.code} /><strong>{section.code === 'UNKNOWN' ? 'Awaiting location' : countryLabel(section.code)}</strong><small>{section.rows.length} learner{section.rows.length === 1 ? '' : 's'} · {section.families} {section.families === 1 ? 'family' : 'families'}</small></div>
            {section.rows.map(renderStudentRow)}
          </div>) : <EmptyState icon={GraduationCap} title={studentCountryFilter === 'ALL' ? 'No students yet' : `No students from ${studentCountryFilter === 'UNKNOWN' ? 'an unknown country' : countryLabel(studentCountryFilter)}`} text={studentCountryFilter === 'ALL' ? 'New parent registrations will appear here.' : 'Choose another country, or All countries, to see the rest.'} />}</div></section></div>
      )}

      {active === 'support' && <SupportInbox onUnreadChange={setSupportUnread} initialConversationId={initialSupportId} />}

      {active === 'referrals' && <AdminReferralDashboard />}

      {active === 'reviews' && <Suspense fallback={<PanelFallback label="Loading parent reviews…" />}><AdminReviewsPanel /></Suspense>}

      {active === 'website' && <Suspense fallback={<PanelFallback label="Loading website controls…" />}><AdminWebsitePanel /></Suspense>}

      {active === 'funnel' && <Suspense fallback={<PanelFallback label="Loading growth funnel…" />}><AdminFunnelPanel /></Suspense>}

      {active === 'followups' && <Suspense fallback={<PanelFallback label="Loading follow-ups…" />}><AdminFollowUpPanel /></Suspense>}

      {active === 'sharelinks' && <Suspense fallback={<PanelFallback label="Loading share links…" />}><AdminLinkBuilder /></Suspense>}

      {active === 'announcements' && <AdminAnnouncementsPanel />}

      {active === 'bookings' && (
        adminBooking ? (
          <div className="admin-booking-view">
            <div className="admin-booking-context"><button onClick={() => setAdminBooking(false)}><ChevronLeft size={17} /> All bookings</button><label><span>Book for student</span><select value={bookingLearner?.id || ''} onChange={(event) => setBookingStudentId(event.target.value)}>{studentProfiles.map(({ account: student, learner: optionLearner }) => <option key={optionLearner.id} value={optionLearner.id}>{optionLearner.name} · {student.parentName} · {optionLearner.accessStatus}</option>)}</select></label></div>
            {bookingStudent && bookingLearner ? <BookLessonPanel key={bookingLearner.id} account={bookingStudent} learner={bookingLearner} adminBooking onBooked={refresh} /> : <EmptyState icon={GraduationCap} title="Register a student first" text="An administrator needs a student profile before creating a booking." />}
          </div>
        ) : (
          <div className="portal-view">
            <div className="portal-page-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span className="portal-kicker">Platform calendar</span>
                <h1>All bookings</h1>
                <p>Filter by list, or view any teacher's live schedule calendar with interactive status details.</p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="portal-primary-button" onClick={() => setAdminBooking(true)} disabled={!students.length}>
                  <CalendarPlus size={17} /> Book for student
                </button>
              </div>
            </div>

            {/* View Switcher Toggle */}
            <div className="portal-card" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px', marginBottom: '16px' }}>
              {/* Inline SVG icons, not emoji: the 📋 and 📅 characters render
                  as empty boxes on any machine without those glyphs, and the
                  white-on-grey inactive label was barely readable. */}
              <div className="admin-booking-view-switch" role="group" aria-label="Choose how to view bookings">
                <button
                  type="button"
                  className={adminBookingView === 'list' ? 'active' : ''}
                  aria-pressed={adminBookingView === 'list'}
                  onClick={() => setAdminBookingView('list')}
                >
                  <ClipboardCheck size={15} /> List view
                </button>
                <button
                  type="button"
                  className={adminBookingView === 'calendar' ? 'active' : ''}
                  aria-pressed={adminBookingView === 'calendar'}
                  onClick={() => {
                    setAdminBookingView('calendar');
                    if (teachers.length && !selectedCalendarTeacherId) {
                      setSelectedCalendarTeacherId(teachers[0].id);
                    }
                  }}
                >
                  <CalendarDays size={15} /> Schedule calendar
                </button>
              </div>

              {adminBookingView === 'calendar' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="admin-teacher-picker__label">Select teacher</span>
                  <select
                    className="admin-teacher-picker"
                    aria-label="Choose which teacher's calendar to show"
                    value={selectedCalendarTeacherId}
                    onChange={(e) => setSelectedCalendarTeacherId(e.target.value)}
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>{t.fullName}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {adminBookingView === 'list' ? (
              <AdminTeacherBookingGroups bookings={bookings} teachers={teachers} onStatusChange={setBookingStatus} onOpenTeacher={openManagedTeacher} onEnterClassroom={setClassroomBooking} onManageBooking={setManagedBooking} onRemoveBooking={async (booking) => { const removed = await deleteBooking(booking.id); refresh(); if (!removed) window.alert('That class was already removed.') }} />
            ) : (
              <section className="portal-card booking-calendar-card teacher-booking-calendar admin-reserve-calendar-card">
                {/* Two jobs on one calendar: put a student into a slot, or
                    open up new slots on the teacher's behalf. Teachers still
                    manage their own availability; this is for the times the
                    administrator is the one who knows they are free. */}
                <div className="calendar-mode-bar" role="group" aria-label="What to do on this teacher's calendar">
                  <div className="calendar-mode-switch">
                    <button
                      type="button"
                      className={availabilityMode ? '' : 'active'}
                      aria-pressed={!availabilityMode}
                      onClick={() => { setAvailabilityMode(false); setAvailabilityError('') }}
                    >
                      <CalendarCheck2 size={15} /> Reserve a class
                    </button>
                    <button
                      type="button"
                      className={availabilityMode ? 'active' : ''}
                      aria-pressed={availabilityMode}
                      onClick={() => { setAvailabilityMode(true); setAdminReserveSlot(null); setAdminReserveError(''); setAdminReserveMessage('') }}
                    >
                      <CalendarPlus size={15} /> Open time slots
                    </button>
                  </div>
                  {availabilityMode && (
                    <div className="calendar-mode-actions">
                      <span className="calendar-mode-count">
                        {adminAvailabilitySlots.length} slot{adminAvailabilitySlots.length === 1 ? '' : 's'} · {(adminAvailabilitySlots.length / 2).toFixed(1)} hours a week
                      </span>
                      {availabilityDirty && <span className="calendar-mode-unsaved">Not saved yet</span>}
                      {availabilityDirty && <button type="button" className="portal-secondary-button" onClick={discardTeacherAvailability} disabled={availabilitySaving}>Undo changes</button>}
                      <button type="button" className="portal-secondary-button" onClick={clearTeacherAvailability} disabled={availabilitySaving || !adminAvailabilitySlots.length}>Clear all</button>
                      <button type="button" className="portal-primary-button" onClick={saveTeacherAvailability} disabled={availabilitySaving || !availabilityDirty}>
                        <Save size={16} /> {availabilitySaving ? 'Saving…' : 'Save open slots'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="drag-instruction teacher-feedback-instruction" style={{ marginBottom: '15px' }}>
                  <span>{availabilityMode ? <CalendarPlus size={18} /> : <CalendarCheck2 size={18} />}</span>
                  <div>
                    {availabilityMode ? (
                      <>
                        <strong>Open time slots for {selectedCalendarTeacher?.fullName || 'selected teacher'}</strong>
                        <small>Click and drag across the calendar to mark when this teacher is free. Drag across green slots to remove them. Each cell is 30 minutes, booked lessons are locked, and the pattern repeats every week. Press <b>Save open slots</b> when you are done — parents can then book those times.</small>
                      </>
                    ) : (
                      <>
                        <strong>Reserve a slot for {selectedCalendarTeacher?.fullName || 'selected teacher'}</strong>
                        <small>Choose a student, click any available teacher slot, then reserve it as a confirmed class. Click a booked student name to view details or unbook the class.</small>
                      </>
                    )}
                  </div>
                </div>

                {availabilityMode && availabilityError && <div className="portal-error" role="alert">{availabilityError}</div>}
                {availabilityMode && availabilityMessage && <div className="portal-success" role="status"><CheckCircle2 size={17} /><div><strong>Open slots saved</strong><span>{availabilityMessage}</span></div></div>}

                {!availabilityMode && <div className="admin-reserve-panel">
                  <label><span>Student</span><select value={bookingLearner?.id || ''} onChange={(event) => setBookingStudentId(event.target.value)}>{studentProfiles.map(({ account: student, learner: optionLearner }) => <option key={optionLearner.id} value={optionLearner.id}>{optionLearner.name} · {student.parentName} · {optionLearner.accessStatus}</option>)}</select></label>
                  <label><span>Lesson focus</span><select value={adminReserveFocus} onChange={(event) => setAdminReserveFocus(event.target.value)}><option>Speaking with confidence</option><option>Reading comprehension</option><option>Writing and grammar</option><option>Schoolwork and exam support</option><option>Build an all-round foundation</option></select></label>
                  <label><span>Length</span><select value={adminReserveDuration} onChange={(event) => setAdminReserveDuration(event.target.value)}><option value="25">25 min</option><option value="50">50 min</option></select></label>
                  <label><span>Class type</span><select value={adminReserveKind} onChange={(event) => { setAdminReserveKind(event.target.value); setAdminReserveMessage('') }}><option value="regular">Regular class</option><option value="trial">Free trial</option></select></label>
                  <label><span>Admin note</span><input value={adminReserveNote} onChange={(event) => setAdminReserveNote(event.target.value)} placeholder="Reserved by administrator" /></label>
                  <div className="admin-reserve-panel__selected"><span>Selected slot</span><strong>{adminReserveSlot ? `${formatLessonDate(adminReserveSlot.date, adminReserveSlot.time, true)} at ${formatTime(adminReserveSlot.time, adminReserveSlot.date)}` : 'Click an available slot below'}</strong></div>
                  <button type="button" className="portal-primary-button" onClick={reserveAdminTeacherSlot} disabled={adminReserving || !adminReserveSlot || !bookingLearner || bookingLearner.incomplete}>{adminReserving ? 'Reserving…' : 'Reserve selected slot'} <CalendarCheck2 size={16} /></button>
                </div>}
                {!availabilityMode && adminReserveError && <div className="portal-error" role="alert">{adminReserveError}</div>}
                {!availabilityMode && adminReserveMessage && <div className="portal-success" role="status"><CheckCircle2 size={17} /><div><strong>Slot reserved</strong><span>{adminReserveMessage}</span></div></div>}

                <ScheduleCalendar 
                  weekOffset={adminCalendarWeek} 
                  onWeekOffset={setAdminCalendarWeek}
                  availabilitySlots={adminAvailabilitySlots}
                  bookings={selectedTeacherBookings}
                  editable={availabilityMode}
                  onPaint={availabilityMode ? paintTeacherAvailability : undefined}
                  duration={Number(adminReserveDuration)}
                  selectedLessons={!availabilityMode && adminReserveSlot ? [{ ...adminReserveSlot, duration: Number(adminReserveDuration) }] : []}
                  onSelect={availabilityMode ? undefined : (slot) => { setAdminReserveSlot({ date: slot.date, time: slot.time, duration: Number(adminReserveDuration) }); setAdminReserveError(''); setAdminReserveMessage('') }}
                  onBookingOpen={setManagedBooking} 
                  onBookingCancel={availabilityMode ? undefined : unbookCalendarClass} 
                  onBookingDelete={availabilityMode ? undefined : deleteCalendarClass}
                  showInactiveBookings={!availabilityMode}
                />
              </section>
            )}
          </div>
        )
      )}

      {active === 'payments' && <AdminPaymentsPanel />}

      {active === 'analytics' && <AdminAnalyticsPanel />}

      {active === 'backup' && <AdminBackupPanel />}

      {active === 'courseware' && <Suspense fallback={<PanelFallback label="Loading courseware…" />}><CoursewareManager account={account} mode="admin" /></Suspense>}
      {active === 'letdocs' && <Suspense fallback={<PanelFallback label="Loading LET files…" />}><LetDocsManager /></Suspense>}

      {active === 'homework' && <AdminHomeworkPanel />}

      {active === 'support' && (
        <div className="portal-view parent-support-view">
          <div className="portal-page-heading">
            <div>
              <span className="portal-kicker">TutorPro Helpdesk</span>
              <h1>Contact Administration</h1>
              <p>Chat with TutorPro Customer Service about bookings, payouts, rates, or general inquiries in real-time.</p>
            </div>
            <span className="support-inbox-live"><i /> Secure Chat</span>
          </div>
          <SupportChatWidget embedded />
        </div>
      )}

      {active === 'profile' && (
        <div className="portal-view"><section className="admin-profile-card"><span className="admin-profile-card__icon"><ShieldCheck size={34} /></span><span className="portal-kicker">Administrator account</span><h1>TutorPro Online English Control</h1><p>{account.email}</p><div><ShieldCheck size={18} /><span><strong>Full platform access</strong><small>Teacher approvals, student access and booking controls</small></span></div><button className="portal-secondary-button" onClick={onHome}><Home size={16} /> Return to website</button></section></div>
      )}
      {managedBooking && <BookingSlotDialog booking={managedBooking} account={account} onClose={() => setManagedBooking(null)} onChanged={(updated) => { setManagedBooking(updated); refresh() }} />}
      {showAddTeacher && <AddTeacherDialog onClose={() => setShowAddTeacher(false)} onCreated={() => { setShowAddTeacher(false); refresh() }} />}
      {teacherToFix && <TeacherLoginFixDialog teacher={teacherToFix} onClose={() => setTeacherToFix(null)} onFixed={() => { setTeacherToFix(null); refresh() }} />}
      {teacherToRemove && <RemoveTeacherDialog teacher={teacherToRemove} onClose={() => setTeacherToRemove(null)} onConfirm={removeTeacherRegistration} />}
      {studentToRemove && <RemoveStudentDialog profile={studentToRemove} onClose={() => setStudentToRemove(null)} onConfirm={removeStudentRegistration} />}
      {directChatUser && (
        <DirectChatModal
          currentUserId={account.id}
          currentUserRole="admin"
          targetUserId={directChatUser.id}
          targetUserName={directChatUser.name}
          onClose={() => setDirectChatUser(null)}
        />
      )}
      {/*
        * The conversation opened by clicking a name, docked in the corner.
        * Rendered here, outside every `.portal-view`: that element carries
        * an identity transform from the motion layer, and any transform
        * makes it the containing block for a `position: fixed` child.
        */}
      {supportChatPerson && active !== 'support' && (
        <SupportThreadDock
          key={supportChatPerson.id}
          conversationId={supportChatPerson.id}
          fallbackName={supportChatPerson.name}
          onClose={() => setSupportChatPerson(null)}
        />
      )}
    </PortalShell>
  )
}
