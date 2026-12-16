# Tommy's map: website setup

This folder is the map as its own website. It installs on your phone like an app, works offline, and has the hangout planner that friends can answer without an account.

- **Supabase** stores your map, your photos and the hangout replies. It is free, and your data is private to your sign-in.
- **GitHub Pages** hosts the site for free at `https://YOUR-NAME.github.io/life-map/`.

The GitHub repository has to be public on the free plan. That is fine: it only holds the code and never your data. The two values in `config.js` are designed to be public.

It takes about 20 minutes, and is easiest on a computer.

---

## 1. Back up your current map

1. Open your map in Claude.
2. Go to **Customise → Backup → Download backup**.
3. Keep the zip somewhere private. It has your people, notes and photos in it. **Don't put it in the GitHub repository.**

## 2. Set up Supabase

1. Sign up at [supabase.com](https://supabase.com) (free plan).
2. Create a **New project**:
   - Name: `tommy-map`
   - Region: **London**
   - Database password: let it generate one and save it in your password manager
3. When the project is ready, open **SQL Editor → New query**.
4. Paste in all of `setup.sql`, then press **Run**. It should say "Success". You can run it again safely.
5. Create your login: **Authentication → Users → Add user → Create new user**.
   - Enter your email and a password.
   - Tick **Auto Confirm User**.
6. Stop anyone else signing up: **Authentication → Sign In / Providers**, then turn off **Allow new users to sign up** and save.
7. Copy two values into `config.js`:
   - your **Project URL** (`https://xxxx.supabase.co`), from the **Connect** button or **Project Settings**
   - your **publishable key** (starts `sb_publishable_`), from **Project Settings → API Keys**

## 3. Put it on GitHub Pages

1. Sign up at [github.com](https://github.com) if you haven't already.
2. Make a **New repository**:
   - Name: `life-map`
   - Visibility: **Public**
   - Tick **Add a README**
3. Open the repository and choose **Add file → Upload files**.
4. Drag in everything from this folder, including the `vendor` folder. Then **Commit changes**.
5. Go to **Settings → Pages**:
   - Source: **Deploy from a branch**
   - Branch: **main**, folder **/ (root)**
   - Save
6. After a minute or two the site is live at `https://YOUR-NAME.github.io/life-map/`.

## 4. Move in

1. Open the site in Safari on your iPhone and sign in.
2. Go to **Customise → Restore a backup** and choose the zip from step 1.
3. Install it: tap **Share → Add to Home Screen**. It opens full-screen with its own icon.
4. From now on, use the website. The Claude version still works, but the two don't sync with each other.

## Hangouts

**People → Hangouts → Plan a hangout.**

1. Add a few days or times, plus places if you like, and tick who's invited.
2. You get a link to send in your group chat.
3. Friends can:
   - tick **Works / Maybe / Can't** for each option
   - see who else is coming
   - suggest another time or place
4. New replies show up in your reminders card.
5. **Pick** a time and place, then **Lock it in**. It goes on your calendar, tagged with those people, as something to look forward to.

## Good to know

- **Free plan limits.** Supabase pauses free projects after a week with no use. Opening the map every few days is enough to stop that. If it does pause, press **Resume project** in Supabase.
- **Keep your own backups.** The free plan has no automatic backups, so download one from Customise now and then.
- **Updating the site.** Upload the changed files to the repository again. If you connect GitHub to Claude, Claude can push updates for you.
