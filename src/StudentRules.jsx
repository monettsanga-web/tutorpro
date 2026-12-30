import { CalendarCheck2, CreditCard, Clock3, ShieldCheck, Sparkles, Users } from 'lucide-react'

/*
 * Class rules shown to families in the student dashboard.
 *
 * Every statement here is one the site already makes publicly (FAQ, refund
 * policy, contact page) or one the booking system enforces. When a policy
 * changes, change it here AND on the public FAQ, or the two will disagree.
 * Nothing here promises a sanction, a fee or a refund the site does not offer.
 */

const RULES = [
  {
    icon: CalendarCheck2,
    title: 'Booking and rescheduling',
    points: [
      'Book, move or cancel a lesson yourself from "Book a class" or "My lessons". You do not need to message anyone.',
      'Your teacher is told automatically whenever a lesson is booked, moved or cancelled.',
    ],
  },
  {
    icon: Clock3,
    title: 'Cancelling a lesson',
    points: [
      'Cancel at least 12 hours before the lesson starts and the lesson credit returns to your account in full.',
      'Cancelling less than 12 hours before the start means the lesson credit is used.',
    ],
  },
  {
    icon: Users,
    title: 'Joining on time',
    points: [
      'Please join a few minutes before the start time. Each join is recorded, so you can see the arrival time in your lesson history.',
    ],
  },
  {
    icon: CreditCard,
    title: 'Credits and refunds',
    points: [
      'Lessons are paid for with credits. Unused credits can be refunded within 14 days of purchase.',
      'The full refund terms are on the refund policy page on our website.',
    ],
  },
  {
    icon: Sparkles,
    title: 'Making the most of every lesson',
    points: [
      'Your child is taught by one consistent teacher, so progress builds from lesson to lesson.',
      'Use a quiet place with a working connection, so the lesson can start on time and run in full.',
    ],
  },
  {
    icon: ShieldCheck,
    title: 'Respect and safety',
    points: [
      'Treat teachers with respect. Disruptive behaviour is not tolerated in any lesson.',
    ],
  },
]

export function StudentRulesPanel() {
  return (
    <div className="portal-view">
      <div className="portal-page-heading">
        <div>
          <span className="portal-kicker">Before your first lesson</span>
          <h1>Class rules</h1>
          <p>
            These are the rules for booking, joining and cancelling lessons with TutorPro English. Keep this page handy;
            it is always available from the menu.
          </p>
        </div>
      </div>

      <div className="class-rules-grid">
        {RULES.map(({ icon: Icon, title, points }) => (
          <section key={title} className="portal-card class-rules-card">
            <div className="class-rules-card__head">
              <span className="class-rules-card__icon" aria-hidden="true"><Icon size={20} /></span>
              <h2>{title}</h2>
            </div>
            <ul>
              {points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </section>
        ))}
      </div>

      <p className="class-rules-note">
        Questions about these rules? Message us from <strong>Messages</strong> in your dashboard, or contact us through the
        details on our website.
      </p>
    </div>
  )
}
