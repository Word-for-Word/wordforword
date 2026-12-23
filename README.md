# Word for Word website

The website for Word for Word, live at **[pennwordforword.org](https://pennwordforword.org)**.

You can make most everyday updates **without writing code or downloading
anything**. Do them in your web browser through the site's editor at
**[pennwordforword.org/admin](https://pennwordforword.org/admin)**.

---

## Contents

1. [Getting access to the editor](#1-getting-access-to-the-editor)
2. [Turning the announcement pop-up on or off](#2-turning-the-announcement-pop-up-on-or-off)
3. [Adding or editing an article](#3-adding-or-editing-an-article)
4. [How long changes take to show up](#4-how-long-changes-take-to-show-up)
5. [Troubleshooting](#5-troubleshooting)
6. [For developers](#6-for-developers)

---

## 1. Getting access to the editor

The editor signs you in with **GitHub**, a free website that stores this
site's files.

| Step | Who does it | What to do |
|---|---|---|
| 1 | You | Make a free account at [github.com/signup](https://github.com/signup) if you don't have one. |
| 2 | A current web lead or admin | Add your GitHub username to the **Word-for-Word** organization on GitHub, with **write** access to the `wordforword` repository. |
| 3 | You | Accept the email invite from GitHub. |
| 4 | You | Go to [pennwordforword.org/admin](https://pennwordforword.org/admin) and click **Login with GitHub**. |

> **Heads up:** anything you save in the editor goes **live on the real
> website** within a few minutes. Double-check before you click Publish.

---

## 2. Turning the announcement pop-up on or off

The announcement is the small pop-up box (a "toast") that appears on the
site. For example: *"Applications for the fall semester have
closed."*

### To change or show an announcement

1. Go to [pennwordforword.org/admin](https://pennwordforword.org/admin) and log in.
2. In the left sidebar, click **Site settings**.
3. Click **Announcement toast**.
4. Fill in the fields:

   | Field | What it does |
   |---|---|
   | **Show the announcement?** | Switch **on** to show the pop-up and **off** to hide it. |
   | **Message** | The text people see. Keep it to one short sentence. |
   | **Link text** *(optional)* | Words for a clickable link under the message, like *Apply here*. Leave it blank for no link. |
   | **Link address** *(optional)* | Where the link goes. It must start with `https://`. It only appears when **Link text** is filled in too. |

5. Click **Publish** (top right), then **Publish now**.
6. Wait about **2–3 minutes**, then check the live site
   ([see section 4](#4-how-long-changes-take-to-show-up)).

### To turn the announcement off

Follow the same steps, switch **Show the announcement?** to **off**, and
publish. You don't need to delete the message, so it's easy to bring back
later.

### Good to know

- Each visitor sees the pop-up **once per visit**. If they close it, it
  won't come back until they reopen the site in a new tab or window.
- When you **change the message**, everyone sees the new one, even people
  who closed the old one.
- The pop-up closes on its own after 30 seconds.

---

## 3. Adding or editing an article

1. Go to [pennwordforword.org/admin](https://pennwordforword.org/admin) and log in.
2. Click **Articles** in the left sidebar.
3. Click **New Articles** to add one, or click an existing article to edit it.
4. Fill in the fields. Each one has a short hint underneath explaining it.
5. Click **Publish** → **Publish now**.

The site builds the article page for you, along with its place in the
category lists.

---

## 4. How long changes take to show up

Publishing starts an automatic rebuild of the site, which usually takes
**2–3 minutes**.

- To watch progress, open the
  [Actions tab on GitHub](https://github.com/Word-for-Word/wordforword/actions).
  A **green check** means it's live, and a **red X** means something
  went wrong (see below).
- Your browser may still show the old version for a while. Do a
  **hard refresh**:
  - **Mac:** Cmd + Shift + R
  - **Windows:** Ctrl + Shift + R
- If you can't see the announcement pop-up, you may have already seen it in
  this tab. Open the site in a **private / incognito window** to check.

---

## 5. Troubleshooting

| Problem | Try this |
|---|---|
| "Login with GitHub" fails or shows an error | Make sure you accepted the GitHub organization invite (section 1). |
| I can log in but can't publish | Your GitHub account may have read-only access. Ask a web lead to give you **write** access. |
| I published but nothing changed | Wait 3 minutes, hard refresh, and check the [Actions tab](https://github.com/Word-for-Word/wordforword/actions) for a red X. |
| The Actions tab shows a red X | Contact the current web lead. The old version of the site stays up in the meantime, so nothing is broken for visitors. |

---

## 6. For developers

This part is for people editing the site's code directly.

**Before changing the site's look or code, read [docs/DESIGN.md](docs/DESIGN.md)**: the square-tile rules, palette, fonts
and code guardrails that keep the site consistent.

### Running the site on your computer

```bash
python3 scripts/build_articles.py   # build the article pages
python3 -m http.server 8000         # then open http://localhost:8000
```

To try the `/admin` editor locally without touching the live site, run this
in a second terminal from the repo folder:

```bash
PORT=8082 npx decap-server
```

Then open `http://localhost:8000/admin`. Edits save to the files on your
computer, not to GitHub.

### Where things live

| What | Where |
|---|---|
| Announcement pop-up settings | `content/announcement.json` (edited through `/admin`) |
| Articles | `content/articles/*.md` (edited through `/admin`) |
| Editor (CMS) setup | `admin/config.yml` |
| Styles | `css/style.css` |
| Interactive behaviour | `js/main.js` |
| Pages built from articles | Generated by `scripts/build_articles.py`. These are **not** committed; the deploy builds them. |

### Rules to follow

- **After editing `css/style.css` or `js/main.js`**, bump the `?v=` number
  on its `<link>` / `<script>` tag in `index.html`, `about/index.html` and
  `get-involved/index.html`, then run `python3 scripts/build_articles.py`.
  This makes browsers load the new file instead of an old saved copy.
- The **slogan ring** markup is copied into `index.html`,
  `about/index.html` and `get-involved/index.html`. Keep all three the
  same.
- Pushing to `main` deploys automatically through
  `.github/workflows/deploy.yml`.
