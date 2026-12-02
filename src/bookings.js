import { getAccountById, repairStudentForBooking, updateTeacherProfile } from './auth.js'
import { resolveSubject } from './subjects.js'
import { deleteCloudBooking, syncCloudBooking } from './cloudBookings.js'
import { formatDateKey, lessonSlotKeys, timeToMinutes } from './schedule.js'

const BOOKINGS_KEY = 'tutorpro_bookings_v1'

function readBookings() {
  try {
    const bookings = JSON.parse(localStorage.getItem(BOOKINGS_KEY) || '[]')
    return Array.isArray(bookings) ? bookings : []
  } catch {
    return []
  }
}

function writeBookings(bookings) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
  if (typeof window !== 'undefined') window.queueMicrotask(() => window.dispatchEvent(new Event('tutorpro:data-change')))
}

function queueCloudBooking(booking) {
  syncCloudBooking(booking).catch(() => {
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('tutorpro:cloud-error'))
  })
}

export function getStableClassroomCredentials(booking) {
  const bookingId = String(booking?.id || '')
  const safeId = bookingId.replace(/[^a-z0-9]/gi, '')
  const suffix = `${safeId}00000000`.slice(0, 8).toUpperCase()
  const date = String(booking?.date || '').replace(/[^0-9]/g, '').slice(0, 8).padEnd(8, '0')
  return {
    classroomId: `TP-${date}-${suffix}`,
    classroomToken: `TPROOM-${bookingId.toLowerCase()}-${date}`,
  }
}

/**
 * Is the incoming copy of a single field newer than the one already here?
 *
 * Whole-record timestamps cannot answer this. Two devices touch the same
 * booking for unrelated reasons — a status change here, a comment there — so
 * the record's updatedAt says nothing about who last edited a PARTICULAR
 * field. Each of these sub-objects carries its own createdAt, which does.
 *
 * A field we have nothing for is always accepted. A field with no timestamp on
 * either side is only accepted when we have nothing, so a blind overwrite can
 * never silently destroy something a teacher wrote.
 */
function fieldIsNewer(incoming, existing) {
  if (!incoming) return false
  if (!existing) return true
  const incomingAt = new Date(incoming.createdAt || incoming.updatedAt || 0).getTime()
  const existingAt = new Date(existing.createdAt || existing.updatedAt || 0).getTime()
  if (!Number.isFinite(incomingAt) || !incomingAt) return false
  if (!Number.isFinite(existingAt) || !existingAt) return true
  return incomingAt > existingAt
}

export function mergeCloudBookings(cloudBookings, options = {}) {
  if (!Array.isArray(cloudBookings)) return getBookings()
  const cloudIds = new Set(cloudBookings.map((booking) => booking.id))
  const bookings = options.reconcile
    ? readBookings().filter((booking) => !booking.cloudBooking || cloudIds.has(booking.id))
    : readBookings()
  cloudBookings.forEach((cloudBooking) => {
    const index = bookings.findIndex((booking) => booking.id === cloudBooking.id)
    if (index < 0) bookings.push(cloudBooking)
    else {
      const localTime = new Date(bookings[index].updatedAt || bookings[index].createdAt || 0).getTime()
      const cloudTime = new Date(cloudBooking.updatedAt || cloudBooking.createdAt || 0).getTime()
      if (!Number.isFinite(localTime) || cloudTime >= localTime) {
        bookings[index] = { ...bookings[index], ...cloudBooking }
      } else {
        // The local copy is newer overall, but whole-record last-write-wins
        // would then discard fields this device has never seen. Teacher
        // feedback written on another device was being lost exactly this way:
        // any later local touch, even a status change, hid it permanently.
        // Merge those fields in individually when we have nothing for them.
        const rescue = {}
        // Compare each field on its OWN timestamp, not the record's.
        //
        // The earlier version only rescued a field this device had never seen.
        // That silently lost EDITS: a teacher correcting feedback on laptop A
        // produced a newer teacherFeedback.createdAt, but if laptop B had
        // touched the record later for any reason (a status change, a comment,
        // opening the classroom), laptop B kept its stale copy forever and the
        // correction never appeared anywhere else.
        const newerFeedback = fieldIsNewer(
          cloudBooking.teacherFeedback,
          bookings[index].teacherFeedback,
        )
        if (cloudBooking.teacherFeedback?.summary?.trim() && newerFeedback) {
          rescue.teacherFeedback = cloudBooking.teacherFeedback
        }
        if (cloudBooking.studentRating && fieldIsNewer(cloudBooking.studentRating, bookings[index].studentRating)) {
          rescue.studentRating = cloudBooking.studentRating
        }
        if (cloudBooking.sessionRecap && fieldIsNewer(cloudBooking.sessionRecap, bookings[index].sessionRecap)) {
          rescue.sessionRecap = cloudBooking.sessionRecap
        }
        // A lesson that finished cannot un-finish, so a completed status from
        // any device wins over a local 'confirmed'.
        if (cloudBooking.status === 'completed' && ['confirmed', 'ongoing'].includes(bookings[index].status)) {
          rescue.status = 'completed'
        }
        if (Object.keys(rescue).length) bookings[index] = { ...bookings[index], ...rescue }
      }
    }
  })
  writeBookings(bookings)
  return getBookings()
}

export async function syncBookingNow(booking) {
  return syncCloudBooking(booking)
}

export function getBookings(filters = {}) {
  return readBookings()
    .filter((booking) => !filters.studentId || booking.studentId === filters.studentId)
    .filter((booking) => !filters.teacherId || booking.teacherId === filters.teacherId)
    .filter((booking) => !filters.status || booking.status === filters.status)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
}

/** Put snapshotted bookings back after a family restore (undo, 2026-11-07).
 * Skips ids that already exist so a double restore cannot duplicate a
 * class, and re-syncs each restored row to the shared table. */
export function restoreBookings(list = []) {
  if (!Array.isArray(list) || !list.length) return 0
  const bookings = readBookings()
  const existing = new Set(bookings.map((booking) => booking.id))
  const added = list.filter((booking) => booking && booking.id && !existing.has(booking.id))
  if (!added.length) return 0
  writeBookings([...bookings, ...added])
  added.forEach((booking) => syncCloudBooking(booking).catch(() => {}))
  return added.length
}

export function createBooking(details) {
  const bookings = readBookings()
  const teacher = getAccountById(details.teacherId)
  if (!teacher || teacher.role !== 'teacher' || teacher.status !== 'approved') {
    throw new Error('This teacher is not currently available for bookings.')
  }
  let studentAccount = getAccountById(details.studentId)
  let learners = studentAccount?.children?.length ? studentAccount.children : studentAccount?.child ? [studentAccount.child] : []
  let learner = details.learnerId ? learners.find((item) => item.id === details.learnerId) : null
  if (!learner && details.learnerName) {
    learner = learners.find((item) => item.name?.trim().toLowerCase() === details.learnerName.trim().toLowerCase())
  }
  if (!learner && learners.length === 1) learner = learners[0]

  const needsRepair = studentAccount && (studentAccount.role !== 'student' || !learner || studentAccount.status === 'approved')
  if (needsRepair && details.learnerProfile) {
    const repaired = repairStudentForBooking(details.studentId, details.learnerProfile)
    studentAccount = repaired.account
    learner = repaired.learner
  }
  if (!studentAccount || studentAccount.role !== 'student' || studentAccount.status !== 'active' || !learner) {
    throw new Error(studentAccount?.status === 'suspended'
      ? 'This family account is suspended. Contact the administrator before booking.'
      : 'The student profile could not be verified. Log out, log in again, and retry the booking.')
  }
  if (learner.accessStatus === 'suspended') throw new Error(`${learner.name}’s student profile is suspended. Contact the TutorPro Online English administrator before booking.`)
  if (![25, 50].includes(Number(details.duration))) throw new Error('Choose a valid 25 or 50-minute lesson.')
  if (!details.focus?.trim()) throw new Error('Choose a lesson focus before booking.')
  const lessonDate = new Date(`${details.date}T${details.time}:00`)
  if (!details.date || !details.time || Number.isNaN(lessonDate.getTime()) || lessonDate <= new Date()) {
    throw new Error('Choose a future lesson date and time.')
  }

  const startMinutes = timeToMinutes(details.time)
  if (startMinutes % 30 !== 0 || startMinutes < 0 || startMinutes >= 1440) {
    throw new Error('Lessons must start on a 30-minute calendar slot.')
  }

  const requiredSlots = lessonSlotKeys(details.date, details.time, details.duration)
  const availableSlots = new Set(teacher.teacher?.availabilitySlots || [])
  if (!requiredSlots.every((slot) => availableSlots.has(slot))) {
    throw new Error('This time is outside the teacher’s available schedule.')
  }

  const requestedEnd = startMinutes + (Math.ceil(Number(details.duration) / 30) * 30)
  const conflict = bookings.some((booking) => {
    if (booking.date !== details.date || ['cancelled', 'declined', 'absent'].includes(booking.status)) return false
    const sameTeacher = booking.teacherId === details.teacherId
    const bookedLearnerId = booking.learnerId || studentAccount.child?.id
    const sameLearner = booking.studentId === details.studentId && bookedLearnerId === learner.id
    if (!sameTeacher && !sameLearner) return false
    const bookingStart = timeToMinutes(booking.time)
    const bookingEnd = bookingStart + (Math.ceil(Number(booking.duration) / 30) * 30)
    return startMinutes < bookingEnd && requestedEnd > bookingStart
  })
  if (conflict) throw new Error('That time conflicts with an existing teacher or student lesson. Please choose another available slot.')

  /*
   * Trial or regular?
   *
   * A parent booking for themselves gets the automatic rule: the first
   * class for a learner is the free trial, everything after it is a paid
   * regular class.
   *
   * An ADMINISTRATOR booking on their behalf can say outright, because they
   * are the only one who knows the arrangement — a family returning after a
   * year, a second child trying a class, a lesson agreed as paid from the
   * start. `classKind` is only ever set by the admin booking screens; an
   * absent value keeps the old behaviour exactly.
   */
  const studentHasActiveTrial = bookings.some((b) => 
    b.studentId === details.studentId && 
    b.learnerId === learner.id && 
    b.isTrialClass && 
    !['cancelled', 'declined'].includes(b.status)
  )
  const requestedKind = details.classKind === 'trial' || details.classKind === 'regular' ? details.classKind : ''
  const isTrialClass = requestedKind ? requestedKind === 'trial' : !studentHasActiveTrial

  const bookingId = crypto.randomUUID()
  const classroomCredentials = getStableClassroomCredentials({ id: bookingId, date: details.date })
  const booking = {
    id: bookingId,
    ...classroomCredentials,
    studentId: details.studentId,
    learnerId: learner.id,
    learnerName: learner.name,
    teacherId: details.teacherId,
    teacherName: details.teacherName || teacher.fullName,
    date: details.date,
    time: details.time,
    duration: Number(details.duration),
    // Subject is resolved rather than stored raw, so an old or unexpected
    // value can never produce a booking that displays as blank. Bookings made
    // before subjects existed have no field here and read as English.
    subject: resolveSubject(details.subject).id,
    focus: details.focus,
    note: details.note?.trim() || '',
    teacherNote: '',
    status: 'pending',
    isTrialClass: isTrialClass,
    // Recorded so a teacher and the funnel can tell an administrator's
    // deliberate choice from the automatic first-lesson rule.
    classKindSetBy: requestedKind ? 'admin' : 'automatic',
    trialEnrolled: false,
    createdAt: new Date().toISOString(),
  }
  bookings.push(booking)
  writeBookings(bookings)
  queueCloudBooking(booking)
  return booking
}

/**
 * Has this learner already had a free trial that still counts?
 *
 * Used to warn an administrator before they hand out a second one, which
 * is allowed — they own the business — but should never be an accident.
 */
/* Monthly repeat for the admin booking panel (owner request: "if i book a
 * student it will book all the days and time in that month").
 *
 * The administrator selects the weekday+time pattern ONCE on the week grid
 * (as today, max 12 slots), then ticks "repeat weekly through the month".
 * This expands each selected slot to every date in `month` ('YYYY-MM') that
 * shares its weekday and time. It never books blindly:
 *   - dates already in the past are skipped,
 *   - dates that already carry a booking for this teacher are skipped,
 *   - the result is capped (a daily 25-min pattern is ~31 lessons; the cap
 *     leaves room for two times on alternate days and nothing wilder),
 * and every skip is reported back with a reason so the admin sees exactly
 * what will and will not be booked BEFORE submitting. Availability and
 * overlap rules are still enforced per lesson by createBooking at submit
 * time - this function only proposes dates. */
export const MONTHLY_BOOKING_CAP = 40

export function expandLessonsAcrossMonth(selectedLessons, month, { existingBookings = [], now = new Date() } = {}) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(month || ''))
  if (!match) throw new Error('Choose the month to repeat through.')
  if (!Array.isArray(selectedLessons) || !selectedLessons.length) {
    return { lessons: [], skipped: [] }
  }
  const [year, monthIndex] = [Number(match[1]), Number(match[2]) - 1]
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const todayKey = formatDateKey(now)
  const booked = new Set(
    existingBookings
      .filter((booking) => !['cancelled', 'declined'].includes(booking.status))
      .map((booking) => `${booking.date}|${booking.time}`),
  )
  const wanted = selectedLessons.map((lesson) => ({
    weekday: new Date(`${lesson.date}T12:00:00`).getDay(),
    time: lesson.time,
    duration: Number(lesson.duration) || 25,
  }))
  const lessons = []
  const skipped = []
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, monthIndex, day)
    const dateKey = formatDateKey(date)
    for (const slot of wanted) {
      if (date.getDay() !== slot.weekday) continue
      if (dateKey < todayKey) { skipped.push({ date: dateKey, time: slot.time, reason: 'date has passed' }); continue }
      if (booked.has(`${dateKey}|${slot.time}`)) { skipped.push({ date: dateKey, time: slot.time, reason: 'already booked' }); continue }
      lessons.push({ date: dateKey, time: slot.time, duration: slot.duration })
    }
  }
  lessons.sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
  if (lessons.length > MONTHLY_BOOKING_CAP) {
    for (const extra of lessons.slice(MONTHLY_BOOKING_CAP)) {
      skipped.push({ date: extra.date, time: extra.time, reason: `over the ${MONTHLY_BOOKING_CAP}-lesson monthly cap` })
    }
    return { lessons: lessons.slice(0, MONTHLY_BOOKING_CAP), skipped }
  }
  return { lessons, skipped }
}

export function learnerHasUsedTrial(studentId, learnerId) {
  if (!studentId || !learnerId) return false
  return readBookings().some((booking) => booking.studentId === studentId
    && booking.learnerId === learnerId
    && booking.isTrialClass
    && !['cancelled', 'declined'].includes(booking.status))
}

export function updateBooking(bookingId, changes) {
  const bookings = readBookings()
  const index = bookings.findIndex((booking) => booking.id === bookingId)
  if (index < 0) throw new Error('Booking not found.')
  const validStatuses = ['pending', 'confirmed', 'ongoing', 'completed', 'absent', 'cancelled', 'declined']
  if (changes.status && !validStatuses.includes(changes.status)) throw new Error('Invalid booking status.')
  if (typeof changes.slotComment === 'string' && changes.slotComment.trim().length > 500) throw new Error('Keep the booking comment under 500 characters.')
  if (typeof changes.slotComment === 'string') changes = { ...changes, slotComment: changes.slotComment.trim() }
  const nextStatus = changes.status || bookings[index].status
  const classroomDetails = ['confirmed', 'ongoing', 'completed'].includes(nextStatus)
    ? getStableClassroomCredentials(bookings[index])
    : {}
  bookings[index] = { ...bookings[index], ...changes, ...classroomDetails, updatedAt: new Date().toISOString() }
  writeBookings(bookings)
  queueCloudBooking(bookings[index])
  return bookings[index]
}

export function cancelBooking(bookingId) {
  return updateBooking(bookingId, { status: 'cancelled' })
}

export function rateCompletedBooking(bookingId, studentId, rating, comment = '') {
  const booking = readBookings().find((item) => item.id === bookingId)
  if (!booking || booking.studentId !== studentId) throw new Error('This lesson does not belong to the student account.')
  if (booking.status !== 'completed') throw new Error('A lesson can be rated after it is completed.')
  if (booking.studentRating) throw new Error('This lesson has already been rated.')
  const score = Number(rating)
  if (!Number.isInteger(score) || score < 1 || score > 5) throw new Error('Choose a rating from one to five stars.')
  if (comment.trim().length > 500) throw new Error('Keep the rating comment under 500 characters.')

  const updated = updateBooking(bookingId, {
    studentRating: { score, comment: comment.trim(), createdAt: new Date().toISOString() },
  })
  const teacherRatings = readBookings()
    .filter((item) => item.teacherId === booking.teacherId && item.studentRating?.score)
    .map((item) => item.studentRating.score)
  if (teacherRatings.length) {
    const average = Math.round((teacherRatings.reduce((sum, value) => sum + value, 0) / teacherRatings.length) * 10) / 10
    updateTeacherProfile(booking.teacherId, { rating: average, ratingCount: teacherRatings.length })
  }
  return updated
}

export function saveTeacherFeedback(bookingId, teacherId, feedback) {
  const booking = readBookings().find((item) => item.id === bookingId)
  if (!booking || booking.teacherId !== teacherId) throw new Error('This lesson is not assigned to the teacher account.')
  if (!['confirmed', 'ongoing', 'completed'].includes(booking.status)) throw new Error('Confirm or start the lesson before adding post-class feedback.')
  if (!feedback.summary?.trim()) throw new Error('Add a short class summary before saving feedback.')
  if (feedback.summary.trim().length > 5000) throw new Error('Keep the class summary under 5,000 characters.')
  const practiceWords = [...new Set((Array.isArray(feedback.practiceWords) ? feedback.practiceWords : [])
    .map((word) => String(word).trim())
    .filter(Boolean))].slice(0, 12)
  const grammarFocus = [...new Set((Array.isArray(feedback.grammarFocus) ? feedback.grammarFocus : [])
    .map((focus) => String(focus).trim())
    .filter(Boolean))].slice(0, 12)
  if (practiceWords.some((word) => word.length > 40)) throw new Error('Keep each practice word or phrase under 40 characters.')
  const resourceLinks = (Array.isArray(feedback.resourceLinks) ? feedback.resourceLinks : [])
    .map((link, index) => ({
      title: String(link.title || '').trim().slice(0, 120),
      url: String(link.url || '').trim().slice(0, 2048),
      resourceType: ['link', 'video', 'worksheet', 'quiz', 'reading', 'audio', 'other'].includes(link.resourceType) ? link.resourceType : 'link',
      sortOrder: index,
    }))
    .filter((link) => link.title && link.url && /^https?:\/\//i.test(link.url))
    .slice(0, 10)
  return updateBooking(bookingId, {
    status: 'completed',
    teacherFeedback: {
      summary: feedback.summary.trim(),
      strength: feedback.strength?.trim() || '',
      nextStep: feedback.nextStep?.trim() || '',
      homework: feedback.homework?.trim() || '',
      /* The assistant-card fields: who the lesson was for and how it went,
         kept alongside the parent-facing notes so nothing the teacher
         records is lost. */
      studentName: feedback.studentName?.trim() || '',
      gender: feedback.gender === 'male' || feedback.gender === 'female' ? feedback.gender : '',
      proficiencyLevel: feedback.proficiencyLevel?.trim() || '',
      performanceRating: feedback.performanceRating?.trim() || '',
      lessonRedo: feedback.lessonRedo === 'yes' ? 'yes' : 'no',
      achievedCompetencies: feedback.achievedCompetencies?.trim() || '',
      failedCompetencies: feedback.failedCompetencies?.trim() || '',
      personalSuccess: feedback.personalSuccess?.trim() || '',
      personalImprovement: feedback.personalImprovement?.trim() || '',
      practiceWords,
      grammarFocus,
      resourceLinks,
      createdAt: new Date().toISOString(),
    },
  })
}

export function getBookingById(bookingId) {
  return readBookings().find((booking) => booking.id === bookingId) || null
}

export function getClassroomAccess(bookingId, account, now = new Date()) {
  let booking = getBookingById(bookingId)
  if (!booking) return { allowed: false, reason: 'Classroom booking not found.' }
  if (['confirmed', 'ongoing', 'completed'].includes(booking.status)) {
    const stableCredentials = getStableClassroomCredentials(booking)
    if (booking.classroomId !== stableCredentials.classroomId || booking.classroomToken !== stableCredentials.classroomToken) {
      booking = updateBooking(booking.id, stableCredentials)
    }
  }
  if (!account) return { allowed: false, reason: 'Log in to access this classroom.', booking }
  const authorized = account.role === 'admin'
    || (account.role === 'teacher' && booking.teacherId === account.id)
    || (account.role === 'student' && booking.studentId === account.id)
  if (!authorized) return { allowed: false, reason: 'This private classroom belongs to another booking.', booking }
  if (account.role === 'student' && account.status !== 'active') return { allowed: false, reason: 'This student account is not active.', booking }
  if (account.role === 'student') {
    const classroomLearner = account.children?.find((learner) => learner.id === booking.learnerId) || account.child
    if (classroomLearner?.accessStatus === 'suspended') return { allowed: false, reason: 'This student profile is suspended and cannot enter the classroom.', booking }
  }
  if (account.role === 'teacher' && account.status !== 'approved') return { allowed: false, reason: 'This teacher account is not approved for live classes.', booking }
  if (!['confirmed', 'ongoing', 'completed'].includes(booking.status)) {
    return { allowed: false, reason: 'The lesson must be confirmed or ongoing before the classroom opens.', booking }
  }

  // Lesson times are stored in Manila time (UTC+8). Parsing without the
  // offset used the viewer's device clock, so the classroom opened hours
  // early or late for every family outside the Philippines.
  const startsAt = new Date(`${booking.date}T${booking.time}:00+08:00`)
  if (Number.isNaN(startsAt.getTime())) return { allowed: false, reason: 'The classroom schedule is invalid.', booking }
  const earlyMinutes = account.role === 'teacher' ? 30 : 10
  const opensAt = new Date(startsAt.getTime() - (earlyMinutes * 60 * 1000))
  const closesAt = new Date(startsAt.getTime() + ((Number(booking.duration) + 60) * 60 * 1000))
  if (account.role !== 'admin' && now < opensAt) {
    return { allowed: false, reason: `This classroom opens ${earlyMinutes} minutes before the lesson.`, booking, startsAt, opensAt, closesAt }
  }
  if (account.role !== 'admin' && now > closesAt) {
    return { allowed: false, reason: 'This classroom session has closed.', booking, startsAt, opensAt, closesAt }
  }
  return { allowed: true, booking, startsAt, opensAt, closesAt }
}

export function removeStudentBookingData(accountId, learnerId, includeLegacyPrimary = false) {
  const bookings = readBookings()
  const remaining = bookings.filter((booking) => {
    if (booking.studentId !== accountId) return true
    if (!learnerId) return false
    if (!booking.learnerId) return !includeLegacyPrimary
    return booking.learnerId !== learnerId
  })
  const removedBookings = bookings.filter((booking) => !remaining.some((item) => item.id === booking.id))
  const removed = removedBookings.length
  if (removed) {
    writeBookings(remaining)
    removedBookings.forEach((booking) => deleteCloudBooking(booking.id).catch(() => {}))
  }
  return removed
}

/** Permanently remove one booking (owner, 2026-11-04: admins need to
 * remove booked classes from the calendar). Unlike a cancellation, which
 * keeps the record with status 'cancelled', this deletes it from the local
 * store and the shared cloud table. */
export async function deleteBooking(bookingId) {
  const bookings = readBookings()
  const remaining = bookings.filter((booking) => booking.id !== bookingId)
  if (remaining.length === bookings.length) return false
  writeBookings(remaining)
  try { await deleteCloudBooking(bookingId) } catch { /* the cloud copy may already be gone */ }
  return true
}

export function removeTeacherBookingData(accountId) {
  const bookings = readBookings()
  const removedBookings = bookings.filter((booking) => booking.teacherId === accountId)
  if (!removedBookings.length) return 0
  writeBookings(bookings.filter((booking) => booking.teacherId !== accountId))
  removedBookings.forEach((booking) => deleteCloudBooking(booking.id).catch(() => {}))
  return removedBookings.length
}

/**
 * Point every lesson at a teacher's new account id.
 *
 * Used when a browser-only teacher is given a real database login: their id
 * changes, and without this their existing lessons would stay attached to an
 * id that no longer belongs to anyone. Returns the bookings that moved so
 * the caller can push them to the shared database.
 */
export function reassignTeacherBookings(oldTeacherId, newTeacherId) {
  if (!oldTeacherId || !newTeacherId || oldTeacherId === newTeacherId) return []
  const bookings = readBookings()
  const moved = []
  const next = bookings.map((booking) => {
    if (booking.teacherId !== oldTeacherId) return booking
    const updated = { ...booking, teacherId: newTeacherId, updatedAt: new Date().toISOString() }
    moved.push(updated)
    return updated
  })
  if (moved.length) writeBookings(next)
  return moved
}

export function getBookingStats() {
  const bookings = readBookings()
  return {
    total: bookings.length,
    pending: bookings.filter((booking) => booking.status === 'pending').length,
    confirmed: bookings.filter((booking) => booking.status === 'confirmed').length,
    ongoing: bookings.filter((booking) => booking.status === 'ongoing').length,
    completed: bookings.filter((booking) => booking.status === 'completed').length,
    absent: bookings.filter((booking) => booking.status === 'absent').length,
    cancelled: bookings.filter((booking) => ['cancelled', 'declined'].includes(booking.status)).length,
  }
}
