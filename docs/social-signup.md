# Social sign-in: what is built, and what only the owner can do

Approved 2026-12 — Google first, Facebook once Meta approves the app.

The code is finished and deployed. It is invisible on purpose: the buttons
appear by themselves the moment a provider is enabled in Supabase, because the
site asks Supabase which providers are switched on (`/auth/v1/settings`) instead
of hardcoding a list. Nothing has to be redeployed when the keys go in.

---

## What the site does now

| Piece | File |
| --- | --- |
| "Continue with Google / Facebook" buttons, gated on what Supabase reports | `src/SocialSignIn.jsx` |
| Provider discovery, kill switch, pending marker, `social_signin_started` event | `src/socialAuth.js` |
| Starts the redirect (`signInWithOAuth`, returns to the homepage) | `src/socialAuth.js` |
| Writes the family's `profiles` row from a verified session | `api/auth/register.js`, `social-profile` mode |
| Calls that mode with the parent's own access token | `src/cloudProfiles.js` → `bootstrapSocialCloudProfile` |
| Turns the returning session into a signed-in account | `src/auth.js` → `completeSocialSignIn` |
| Boot leg, `parent_account_created` with `path: social-google`, failure alert | `src/App.jsx` |
| Guard: 42 checks, in `npm test` | `scripts/test-social-signup.mjs` |

Design constraints that shaped it:

- **No 13th serverless function.** The project deploys exactly 12, the Vercel
  Hobby limit; one more fails the deployment. Supabase hosts the OAuth callback,
  and the profile row is written by the *existing* register route in a new mode.
- **The browser is never trusted with an identity.** The route calls
  `supabase.auth.getUser(token)` on the caller's own access token and takes the
  user id, email and name from Supabase's answer. The body carries no id, no
  email and no role.
- **A social sign-in is always a family account** (`role: 'student'`). There is
  no path from a Google button to a teacher or administrator account; teacher
  applications still go through the form and the approval queue.
- **Email and password stay primary.** Google and Facebook are blocked in
  mainland China, so for a Chinese visitor the buttons are not rendered at all
  and the existing guidance (use QQ, 163, 126, Outlook or Yahoo — not Gmail) is
  untouched.
- **Nothing is invented.** Google shares a name and an email; it does not share
  a child. The family is created with no learner, which opens the dashboard's
  existing "Finish this student registration" view where the Add student dialog
  already lives. If a provider shares no name, no name is guessed from the email
  address.

---

## Step 1 — Google (about 30–45 minutes, works immediately)

1. <https://console.cloud.google.com> → **APIs & Services → OAuth consent
   screen**: User type **External**; app name `TutorPro English Philippines`;
   your support email; authorised domain `tutorpro.site`; scopes `openid`,
   `email`, `profile`. Publish the app (otherwise only test users you add can
   sign in).
2. **APIs & Services → Credentials → Create credentials → OAuth client ID**
   → Application type **Web application**.
   - Authorised JavaScript origins: `https://www.tutorpro.site`
   - Authorised redirect URI: `https://losmkvvwzijipqrlelyt.supabase.co/auth/v1/callback`
3. **Supabase** → project `losmkvvwzijipqrlelyt` → **Authentication →
   Providers → Google** → enable → paste the **Client ID** and **Client
   Secret** → save.

That is everything. The button appears on the next page load.

## Step 2 — Facebook (about 20 minutes, no App Review needed)

Full walkthrough: **[docs/facebook-signup.md](facebook-signup.md)**. The short
version:

1. <https://developers.facebook.com> → **My Apps → Create app** → use case
   **"Authenticate and request user data from people using Facebook Login"**;
   name it `TutorPro English`.
2. **Facebook Login → Settings → Valid OAuth Redirect URIs**: the same
   Supabase callback URL,
   `https://losmkvvwzijipqrlelyt.supabase.co/auth/v1/callback`.
3. **Supabase → Authentication → Providers → Facebook** → enable → paste the
   **App ID** and **App Secret**.
4. Test in **Development mode** (you are automatically an admin, so you can
   sign in with Facebook the same day), then switch the app to **Live** mode
   in Settings → Basic. Supabase asks only for `email` and `public_profile`,
   both standard-access permissions, so Meta does **not** require App Review
   for this — going Live is the whole step. The privacy policy URL Meta asks
   for is `https://www.tutorpro.site/privacy-policy.html`.

## Step 3 — both providers

**Supabase → Authentication → URL Configuration**

- Site URL: `https://www.tutorpro.site`
- Redirect URLs: add `https://www.tutorpro.site/**` (and
  `http://localhost:5173/**` if you want to test locally).

A redirect URL that is not on this list is rejected by Supabase, and the parent
sees "We could not open that sign-in page".

---

## Switching it off

Either disable the provider in Supabase (the button disappears on its own), or
set `VITE_SOCIAL_SIGNUP=off` in Vercel → Project → Settings → Environment
Variables and redeploy. Neither touches the email-and-password route.

## Things worth knowing

- **A family that registered with a password and then taps "Continue with
  Google"** gets a clear message: that email already has an account, log in with
  your password. Two records for one family would each be blind to the other's
  bookings, so this is reported rather than merged silently.
- **A social-only family has no password.** If they ever want one, the existing
  password-reset flow works, because the provider shared a real email address.
- **European visitors:** the redirect flow loads no Facebook SDK and sets no
  third-party cookie on any page until a parent clicks, so there is nothing new
  for a cookie banner and no change needed to the privacy policy beyond noting
  that Google/Facebook share a name and email address when a parent chooses that
  route.
- **Analytics:** `social_signin_started` (provider) fires on the click, and
  `parent_account_created` with `path: social-google` fires once, when the
  family is really created. Both appear in Vercel Web Analytics only while Web
  Analytics is enabled on the project.
