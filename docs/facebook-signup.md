# Facebook sign-in: the full walkthrough

**Good news first — no App Review needed.** Supabase asks Facebook only for
`email` and `public_profile` (name, email, profile photo). Both are *standard
access* permissions: every app has them without review. App Review is only for
extra permissions — birthday, friends list, posts — which we never request.
What you do instead is switch the app from **Development** to **Live** mode
(Phase 6). Earlier notes in this repo said "App Review"; that was imprecise,
and this guide corrects it.

You need: a personal Facebook account (the app belongs to the person who
creates it — use the account you log into Facebook with every day), and about
20 minutes. **No code change and no redeploy at any point** — the moment
Supabase reports Facebook as enabled, the "Continue with Facebook" button
appears on the site by itself, exactly as Google's did.

---

## Phase 1 — Create the app (5 minutes)

1. Go to <https://developers.facebook.com> and log in with your Facebook
   account.
2. **My Apps → Create App.**
3. Choose the use case **"Authenticate and request user data from people
   using Facebook Login"** (older screens call this *Consumer → Facebook
   Login*).
4. Fill in:
   - **App name:** `TutorPro English` — this is what parents see on the
     consent screen, so keep it exactly this.
   - **Category:** Education.
   - **Contact email:** your email.
5. **Create app.** Facebook Login is added automatically by this use case.
   (If your app dashboard doesn't list Facebook Login, use **Add Product →
   Facebook Login** instead — same thing.)

## Phase 2 — Tell Meta where the site lives (2 minutes)

1. In the app dashboard, open **Facebook Login → Settings** (or **Add
   Product → Facebook Login → Web** if it isn't set up yet).
2. When asked for the **Site URL**, enter:
   `https://www.tutorpro.site`
3. Save.

## Phase 3 — The one step that must be exact (2 minutes)

1. **Facebook Login → Settings → Valid OAuth Redirect URIs → Add:**
   ```
   https://losmkvvwzijipqrlelyt.supabase.co/auth/v1/callback
   ```
   Copy it character for character. This is the address Facebook returns the
   parent to after they log in; if it is missing or mistyped, every Facebook
   sign-in fails with *"URL Blocked: This redirect failed because the redirect
   URI is not whitelisted"*.
2. Turn on **Use Strict Mode for Redirect URIs** (recommended — our address
   matches exactly, so strict mode is safe).
3. **Save changes.**

## Phase 4 — Give Supabase the keys (3 minutes)

1. **Settings → Basic.** Note the **App ID** at the top, and click **Show**
   next to the **App Secret** to reveal it.
2. Open the Supabase dashboard → project `losmkvvwzijipqrlelyt` →
   **Authentication → Providers → Facebook** → turn it **on** → paste the
   **App ID** and **App Secret** → **Save**.

That is the whole integration. Hard-refresh the site (Ctrl/Cmd+Shift+R) and
the Facebook button is there next to Google's.

## Phase 5 — Test it while still in Development mode (5 minutes)

In Development mode only people with a role on the app can use it — and you
are automatically an **Administrator** of an app you created, so you can test
right now:

1. Open an **incognito/private window** (so you're not already logged into
   the site).
2. Go to <https://www.tutorpro.site> → **Sign Up** → **Continue with
   Facebook**.
3. Log in with your Facebook account. Facebook shows a consent screen:
   *"TutorPro English wants to access your name and email address"* →
   **Continue**.
4. You land back on the site, signed in, on **"Finish this student
   registration"** — the same screen a Google or email family sees. The
   family now exists in your admin list, with no password (they can set one
   later through the normal password-reset flow, because Facebook shared a
   real email address).

If you want someone else (a parent, a friend) to try it before you go Live,
add them under **Roles → Add → Tester**, or create a throwaway **Test User**
under **Roles → Test Users**.

## Phase 6 — Open it to the public: switch to Live (5 minutes)

1. **Settings → Basic** and fill in:
   - **Privacy Policy URL:** `https://www.tutorpro.site/privacy-policy.html`
     (Meta requires this before an app can go Live — we already have it.)
   - **Data Deletion Instructions URL:** the same privacy policy. It explains
     that closing an account deletes or anonymises personal data, which is
     what Meta asks this field to point at.
   - **Terms of Service URL:** `https://www.tutorpro.site/terms.html`
     (optional, but we have the page, so include it.)
   - **Icon:** optional polish — a 1024×1024 image of the TutorPro logo.
     Without it, Meta shows a generic icon on the consent screen.
2. Switch **App Mode** from **Development** to **Live** (the toggle at the
   top of the app dashboard, or in Settings → Basic). Meta may ask you to
   turn on **two-factor authentication** on your Facebook account first —
   that is normal; do it.
3. Test once more in an incognito window. Any parent can now sign in with
   Facebook.

---

## What parents see, and what we receive

- The consent screen names **TutorPro English** and asks for name and email
  address. Parents tap **Continue** — no password to invent, no email to
  type.
- We receive the name, email address and profile photo. The site creates the
  family record and asks for the child's details on "Finish this student
  registration", exactly like email registration.
- A parent who already registered with a password and then taps "Continue
  with Facebook" gets a clear message that the email already has an account
  — we never silently merge two records for one family.

## If something goes wrong

| Symptom | Cause | Fix |
| --- | --- | --- |
| *"URL Blocked … redirect URI is not whitelisted"* | Phase 3 entry missing or mistyped | Re-copy the Supabase callback URL into **Valid OAuth Redirect URIs** exactly |
| *"You are using an app in development mode"* (for someone else) | They have no role on the app | Add them as a **Tester** under Roles, or finish Phase 6 |
| The Facebook button isn't on the site | The page is cached, or the provider isn't enabled | Hard-refresh (Ctrl/Cmd+Shift+R); check Supabase → Providers → Facebook is on |
| Supabase says the provider is not enabled | Phase 4 not saved | Enable Facebook in Supabase and paste both keys again |

## Security

The **App Secret** is a password. Never share it, never screenshot it, never
put it in an email or chat. If it is ever exposed, reset it in Settings →
Basic and paste the new one into Supabase — the site keeps working, and the
old secret stops working immediately.
