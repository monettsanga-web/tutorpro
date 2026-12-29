/**
 * The visitor prompt — one string, injected into every generated page.
 *
 * WHY THIS EXISTS
 * ---------------
 * Owner, 2026-12: website visitors need a prompt to register and to contact
 * us to book a free trial class.
 *
 * Visitors arrive from Google on the program, age, city, blog and pricing
 * pages — not on the React homepage. Those pages are static HTML with no
 * JavaScript at all, so the prompt has to be plain markup: it must work with
 * scripting disabled, in an in-app browser, and for a crawler that never
 * executes anything. A bottom bar is the one place a visitor cannot miss it
 * and the one place it never interrupts reading, because it never covers the
 * text they came for (body padding moves the page up behind it).
 *
 * WHAT IT SAYS
 * ------------
 * The two things a hesitant parent has to understand, in that order: the
 * first class is free and needs no card, and there are two ways to get it —
 * register on the website, or contact us and we will book it with them. Both
 * routes are one tap away, and "All channels" leads to /contact.html, which
 * carries WeChat and KakaoTalk too; those two have no dependable web deep
 * link, so pretending otherwise here would produce a tap that silently fails.
 *
 * ONE SOURCE ON PURPOSE
 * ---------------------
 * Eleven generators build the static site. The copy, the links and the CSS
 * live here once, so the prompt cannot drift from page to page and a change
 * is one edit. Each generator's shell ends with `</footer>\n  </body>`;
 * the snippet goes between them. The <style> element travels with the markup
 * rather than being injected separately into <head>, so every generator needs
 * exactly one anchor — browsers apply body-level styles identically, and a
 * media query (which inline style attributes cannot express) is what makes
 * the bar usable on a phone.
 */

const WHATSAPP = 'https://wa.me/639625284849'
const MESSENGER = 'https://m.me/526047974195321'
const EMAIL = 'sejongenglish@yahoo.com'

export const VISITOR_PROMPT = `
    <style>
      /* Visitor prompt bar (owner, 2026-12). Self-contained: the static
         pages carry no JavaScript, so nothing here may depend on a script. */
      body { padding-bottom: 62px; }
      .tp-bar {
        position: fixed; left: 0; right: 0; bottom: 0; z-index: 60;
        display: flex; flex-wrap: wrap; align-items: center; justify-content: center;
        gap: 8px 18px; padding: 10px 18px;
        background: #321568; color: #fff;
        box-shadow: 0 -8px 28px rgba(15, 5, 16, 0.32);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        font-size: 14px; line-height: 1.45;
      }
      .tp-bar p { margin: 0; }
      .tp-bar strong { color: #bce94e; }
      .tp-bar__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0; }
      .tp-cta, .tp-link {
        display: inline-block; border-radius: 999px; padding: 8px 15px;
        text-decoration: none; font-weight: 700; white-space: nowrap;
      }
      .tp-cta { background: #bce94e; color: #1b0b3a; font-weight: 800; }
      .tp-cta:hover { background: #cdf563; }
      .tp-link { border: 1px solid rgba(255, 255, 255, 0.45); color: #fff; }
      .tp-link:hover { border-color: #bce94e; color: #bce94e; }
      @media (max-width: 720px) {
        body { padding-bottom: 116px; }
        .tp-bar { font-size: 13px; gap: 8px; padding: 9px 12px; }
        .tp-cta, .tp-link { padding: 7px 12px; }
      }
    </style>
    <aside class="tp-bar" aria-label="Book your free trial class">
      <p><strong>Free first trial class — no card needed.</strong> Register on the website, or contact us and we will book it with you.</p>
      <p class="tp-bar__actions">
        <a class="tp-cta" href="/?book=1">Register free</a>
        <a class="tp-link" href="${WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="tp-link" href="${MESSENGER}" target="_blank" rel="noopener">Messenger</a>
        <a class="tp-link" href="mailto:${EMAIL}">Email</a>
        <a class="tp-link" href="/contact.html">All channels</a>
      </p>
    </aside>`

export default VISITOR_PROMPT
