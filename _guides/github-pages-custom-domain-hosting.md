---
title: "Host a Website on GitHub Pages with Your Own Domain: Complete Step-by-Step Guide"
description: "Publish a free website on GitHub Pages and connect the domain you bought – repository, domain verification, DNS records, free HTTPS, testing and troubleshooting, step by step for beginners."
category: git
level: Beginner
order: 15
read_time: 22
practice: git
tags: [GitHub Pages, Custom Domain, DNS, HTTPS, Web Hosting, Beginner]
keywords: [github pages custom domain, host website on github pages, github pages free hosting, connect domain to github pages, github pages dns settings, github pages a records, github pages cname www, verify domain github pages, github pages https not working, porkbun github pages, godaddy github pages, namecheap github pages, cloudflare github pages]
---

You bought a domain. Now you want a website on it – without paying for hosting. **GitHub Pages** hosts static websites (HTML, CSS, JavaScript, Jekyll) for free, with a free HTTPS certificate, and it can serve them at your own domain.

This guide takes you from zero to a live, secure site at `https://yourdomain.com`. No command line is needed – everything can be done in a browser. Every step tells you **where to click, what to type and what you should see**.

| What you get | Detail |
|---|---|
| **Cost** | Free hosting. You pay only for the domain (yearly) |
| **Time** | About 45 minutes of work, plus up to 24 hours waiting for DNS and HTTPS |
| **Result** | `https://yourdomain.com` and `https://www.yourdomain.com` showing your site, with a padlock |
| **Good for** | Personal sites, portfolios, blogs, documentation, training sites, landing pages |
| **Not for** | Server-side code (PHP, databases, logins handled on the server), online shops taking payments |

New to Git and GitHub? Read [Git for Windows Admins](/learn/git-for-windows-admins-first-automation-repo/) first, or [Working with Git using a GUI](/learn/working-with-git-using-gui-github-desktop/) if you prefer buttons.

## How it works

{% include diagram.html name="github-pages-domain" %}

When someone types your domain, their browser asks **DNS** – the internet's phone book – which server holds the site. Your DNS records answer "GitHub's servers". GitHub then checks which repository has claimed that domain and sends back its files.

So there are only **three things to set up**, in this order:

1. **GitHub** – a repository with your site, with Pages turned on.
2. **Ownership proof** – a TXT record that tells GitHub the domain is yours.
3. **DNS** – records at your registrar that point the domain at GitHub.

### The words you'll see

| Word | Meaning |
|---|---|
| **Domain** | Your website name, e.g. `yourdomain.com` |
| **Registrar** | The company you bought the domain from (Porkbun, GoDaddy, Namecheap, Hostinger, Cloudflare…). Its control panel is where you edit DNS |
| **Apex domain** (root) | The bare domain, `yourdomain.com`. In DNS panels it's written `@` or left blank |
| **Subdomain** | A name in front of the domain, e.g. `www.yourdomain.com` |
| **A record** | Points a name to an IPv4 address (`185.199.108.153`) |
| **AAAA record** | Same, for an IPv6 address (`2606:50c0:8000::153`) |
| **CNAME record** | Points a name to another name (`www` → `yourname.github.io`) |
| **TXT record** | A piece of text in DNS. GitHub uses one to check you own the domain |
| **TTL** | How long (seconds) other computers may cache a record. 3600 = 1 hour |
| **Propagation** | The time for DNS changes to be seen everywhere – minutes, sometimes up to 24 hours |
| **HTTPS / certificate** | The padlock. GitHub gets one for your domain free, automatically |

## Before you start

- [ ] A computer with a browser (a phone works too, but it's fiddly)
- [ ] An email address for a GitHub account
- [ ] A domain you have bought, and the login for the registrar where you bought it
- [ ] About 45 minutes

**In this guide, replace these with your own values:**

| You'll see | Replace with | Example |
|---|---|---|
| `yourname` | Your GitHub username, in lowercase | `gopinathkarthikeyan-i` |
| `yourdomain.com` | The domain you bought | `winopsacademy.com` |

> **Do the steps in order.** The safe order is: site working on GitHub → prove you own the domain → tell the repository about the domain → change DNS. If you point DNS at GitHub before claiming the domain, someone else could briefly publish their site on it.

## Step 1: create a GitHub account

Skip this if you already have one.

1. Go to [github.com](https://github.com/) → **Sign up**.
2. Enter your email, a strong password and a **username**. Choose carefully – it appears in your free site address (`yourname.github.io`).
3. Verify your email with the code GitHub sends.
4. Turn on two-factor authentication: profile picture (top right) → **Settings → Password and authentication → Enable two-factor authentication**. Your website is only as safe as this account.

The **Free** plan is enough for everything in this guide, as long as the repository is public.

## Step 2: buy a domain (if you haven't yet)

Any registrar works. A few tips:

- Prefer a short `.com` or your country's domain (`.in`) that is easy to say and spell.
- Skip paid add-ons such as "website builder", "premium DNS" or "email forwarding" – you don't need them for GitHub Pages.
- Turn on **WHOIS privacy** (often free) so your personal address isn't public.
- Turn on **auto-renew**. An expired domain can be bought by someone else, along with your site's traffic.
- Turn on two-factor authentication at the registrar too.

After buying, find the **DNS** page for the domain in the registrar's panel – you'll need it in Steps 5 and 7. Look for words like *DNS*, *DNS records*, *Manage DNS* or *Advanced DNS*.

## Step 3: create the repository and your first page

A **repository** (repo) is a project folder on GitHub. Your website's files live in it.

1. On GitHub, click **+** (top right) → **New repository**.
2. **Repository name:** type exactly `yourname.github.io` (your username, lowercase, then `.github.io`).
   - This makes a **user site**, served at the root: `https://yourname.github.io`. You get one per account.
   - Any other name (e.g. `my-site`) makes a **project site**, served at `https://yourname.github.io/my-site/`. That works with a custom domain too.
3. **Visibility:** **Public**. (Pages from a private repository needs a paid plan.)
4. Tick **Add a README file**.
5. Click **Create repository**.

Now add the home page:

1. In the new repo, click **Add file → Create new file**.
2. Name it `index.html` – this exact name is the page shown at your domain's root.
3. Paste a simple page:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My website</title>
</head>
<body>
  <h1>My website is live</h1>
  <p>Hosted free on GitHub Pages.</p>
</body>
</html>
```

4. Click **Commit changes…** → **Commit changes**.

Already have a site (HTML files, a template, a Jekyll theme)? Upload it instead: **Add file → Upload files**, drag in the files and folders, then **Commit changes**. Keep `index.html` at the top level of the repo, not inside a folder.

## Step 4: turn on GitHub Pages and check the free address

1. In the repo, click **Settings** (top bar) → **Pages** (left sidebar).
2. Under **Build and deployment → Source**, choose **Deploy from a branch**.
3. Under **Branch**, choose `main` and folder `/ (root)` → **Save**.
4. Wait 1–2 minutes. Click the **Actions** tab: a run called *pages build and deployment* should finish with a green tick.
5. Back in **Settings → Pages**, the top shows *Your site is live at `https://yourname.github.io/`*. Click **Visit site**.

You should see *My website is live*.

**Don't continue until this works.** If the site doesn't load here, the domain won't fix it – check the Actions run for a red cross, and that `index.html` is at the top level of the repo.

> **Deploy from a branch or GitHub Actions?** *Deploy from a branch* is the simplest and builds Jekyll automatically. Choose **GitHub Actions** only if your site needs a build step GitHub doesn't do for you (Hugo, npm, Jekyll plugins outside GitHub's allowed list).

## Step 5: prove you own the domain (verify it)

Verification stops anyone else's GitHub account from using your domain – protection against *domain takeover*. It's done once, in your **account** settings (not the repository).

1. Click your **profile picture** (top right) → **Settings**.
2. In the left sidebar, under *Code, planning, and automation*, click **Pages**.
3. Click **Add a domain**, type `yourdomain.com` (no `www`, no `https://`) → **Add domain**.
4. GitHub shows a **TXT record** to create. Keep this tab open.

In a **new browser tab**, open your registrar's DNS page and add a record:

| Field (names vary by registrar) | What to enter |
|---|---|
| **Type** | `TXT` |
| **Host / Name** | `_github-pages-challenge-yourname` – copy it exactly as GitHub shows it |
| **Value / Answer / Content** | The code GitHub shows (a long random string) |
| **TTL** | Leave the default (or 600) |

> **The most common mistake:** most registrars add your domain to the host automatically. Type only `_github-pages-challenge-yourname`. If you type the full `_github-pages-challenge-yourname.yourdomain.com`, it becomes `...yourdomain.com.yourdomain.com` and verification fails.

Save the record, wait a few minutes, then go back to the GitHub tab and click **Verify**. (Closed the tab? **Settings → Pages**, click **⋯** next to the domain → **Continue verifying**.)

When it says **Verified**, you're done. **Never delete this TXT record** – it keeps the domain verified. It also covers subdomains like `www.yourdomain.com` and `blog.yourdomain.com`.

Not verified yet? DNS can take a while. Wait 15–30 minutes and click **Verify** again. You can check it from PowerShell:

```powershell
Resolve-DnsName -Name _github-pages-challenge-yourname.yourdomain.com -Type TXT
```

## Step 6: add the domain to the repository

This tells GitHub which repository answers for the domain.

**First decide your main address.** Pick one; the other will redirect to it automatically:

| Main address | Visitors typing the other one… | Choose it if |
|---|---|---|
| `yourdomain.com` | `www.yourdomain.com` → redirects to `yourdomain.com` | You want the short, clean address (most personal and brand sites) |
| `www.yourdomain.com` | `yourdomain.com` → redirects to `www.yourdomain.com` | Your registrar can't create A records on the root, or you prefer `www` |

Then:

1. Go to the repo → **Settings → Pages**.
2. Under **Custom domain**, type your main address, e.g. `yourdomain.com` → **Save**.
3. You'll see *DNS check in progress* or *DNS check unsuccessful*. **That's expected** – DNS isn't set up yet (next step).

With *Deploy from a branch*, saving also adds a file named **`CNAME`** to your repo. It holds one line: your domain. **Leave it there** – deleting it disconnects the domain. (With *GitHub Actions* publishing, no `CNAME` file is used.)

Using Jekyll? Also set `url: "https://yourdomain.com"` in `_config.yml` so links, the sitemap and search-engine tags use your domain.

## Step 7: point your domain at GitHub (DNS records)

Back in your registrar's DNS page.

### 7a. Remove the registrar's default records

New domains usually come with records pointing to a "parked" or "coming soon" page. They clash with GitHub's records. **Delete** these if you see them:

- Any **A**, **AAAA** or **ALIAS** record on the root (`@` or blank) that doesn't point to GitHub
- A **CNAME** on `www` pointing to the registrar's parking page
- A **wildcard** record (host `*`) – GitHub warns these let others take over your subdomains, even after verification
- Any **URL forwarding / redirect** set up for the domain (often on a separate *Forwarding* page)

**Don't delete:** `NS` records (they make DNS work at all), `MX` records (your email, if any), and **the TXT record from Step 5**.

### 7b. Add GitHub's records

Add these records exactly. These values come from [GitHub's own documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site):

| Type | Host / Name | Value / Points to | TTL |
|---|---|---|---|
| A | `@` (or blank) | `185.199.108.153` | 3600 |
| A | `@` (or blank) | `185.199.109.153` | 3600 |
| A | `@` (or blank) | `185.199.110.153` | 3600 |
| A | `@` (or blank) | `185.199.111.153` | 3600 |
| AAAA | `@` (or blank) | `2606:50c0:8000::153` | 3600 |
| AAAA | `@` (or blank) | `2606:50c0:8001::153` | 3600 |
| AAAA | `@` (or blank) | `2606:50c0:8002::153` | 3600 |
| AAAA | `@` (or blank) | `2606:50c0:8003::153` | 3600 |
| CNAME | `www` | `yourname.github.io` | 3600 |
| TXT | `_github-pages-challenge-yourname` | your code from Step 5 (already added) | 3600 |

- The **four A records** are required. Add all four – they are four GitHub servers, for redundancy.
- The **four AAAA records** are optional but recommended (IPv6 visitors).
- The **CNAME** target is `yourname.github.io` **only** – no repository name, no `https://`, no `/`. Some panels want a trailing dot (`yourname.github.io.`); most add it themselves.
- Don't point anything at the `*.pages.github.io` address you may see in Pages settings.

### Where things are at common registrars

Labels differ between registrars; the values never do.

| Registrar | Where DNS lives | Root host | Notes |
|---|---|---|---|
| **Porkbun** | Domain Management → **Details** → **DNS Records → Edit** | Leave **Host** blank | New domains have parking records pointing to `pixie.porkbun.com` (an ALIAS on the root and a `*` wildcard CNAME) – delete them first |
| **GoDaddy** | My Products → domain → **DNS** | `@` | Delete the default "Parked" A record and any Forwarding |
| **Namecheap** | Domain List → **Manage** → **Advanced DNS** | `@` | Delete the default URL Redirect and parking CNAME records |
| **Hostinger** | Domains → domain → **DNS / Nameservers** | `@` | Delete the default A and CNAME records |
| **Cloudflare** | Domain → **DNS → Records** | `@` | Set every GitHub record to **DNS only** (grey cloud) – an orange (proxied) cloud stops GitHub issuing the HTTPS certificate |

> **CAA records:** most domains have none, which is fine. If yours has CAA records, one must allow `letsencrypt.org` – that's who issues GitHub Pages certificates.

## Step 8: wait for the DNS check, then turn on HTTPS

1. Go to the repo → **Settings → Pages**. Refresh every few minutes.
2. The custom domain line changes to **DNS check successful** (green tick). Usually within 30 minutes; it can take up to 24 hours.
3. GitHub now requests a free certificate for your domain. This can also take up to 24 hours, usually much less. Until it's ready, the **Enforce HTTPS** box is greyed out, or browsers may show a certificate warning – **wait, don't change anything**.
4. When the box becomes clickable, tick **Enforce HTTPS**. All `http://` visits now redirect to `https://`.

## Step 9: test everything

Open these in a **private / incognito** browser window (avoids old cached results):

| Type this | You should get |
|---|---|
| `https://yourdomain.com` | Your site, with a padlock |
| `http://yourdomain.com` | Redirect to `https://yourdomain.com` |
| `https://www.yourdomain.com` | Redirect to `https://yourdomain.com` (or the other way round if `www` is your main address) |
| `https://yourname.github.io` | Redirect to your domain (user sites) |

Check the DNS from Windows PowerShell (`dig` isn't built into Windows; `Resolve-DnsName` and `nslookup` are):

```powershell
# Expect the four 185.199.x.153 addresses
Resolve-DnsName yourdomain.com -Type A

# Expect the four 2606:50c0:800x::153 addresses (if you added AAAA)
Resolve-DnsName yourdomain.com -Type AAAA

# Expect yourname.github.io
Resolve-DnsName www.yourdomain.com -Type CNAME

# Ask Google's public DNS instead of your PC's (bypasses local cache)
nslookup yourdomain.com 8.8.8.8

# Check the redirects and the final 200 OK
curl.exe -I http://yourdomain.com
curl.exe -I https://www.yourdomain.com
curl.exe -I https://yourdomain.com

# Seeing old results? Clear your PC's DNS cache
ipconfig /flushdns
```

On macOS or Linux, use `dig yourdomain.com +noall +answer -t A` instead of `Resolve-DnsName`.

No PowerShell handy? [dnschecker.org](https://dnschecker.org/) shows your records from servers around the world, and [SSL Labs](https://www.ssllabs.com/ssltest/) checks the certificate.

**Go-live checklist**

- [ ] Account **Settings → Pages** shows the domain as **Verified**
- [ ] Repo **Settings → Pages** shows **DNS check successful**
- [ ] **Enforce HTTPS** is ticked
- [ ] `https://yourdomain.com` loads with a padlock
- [ ] `www` and `http://` both redirect to your main address
- [ ] The `CNAME` file is in the repo (branch publishing)

## Step 10: after you go live

- **Tell Google:** add the domain as a property in [Google Search Console](https://search.google.com/search-console), verify it (another TXT record), and submit `https://yourdomain.com/sitemap.xml` if your site has one. Jekyll sites can generate one with the `jekyll-sitemap` plugin.
- **Update your links:** LinkedIn, resume, email signature, social bios. Old `yourname.github.io` links keep redirecting, but direct links are cleaner.
- **Check auto-renew** is on at the registrar.

## Updating your site later

Every change is just a commit:

1. Edit or upload files in the repo (on GitHub.com, in [GitHub Desktop](/learn/working-with-git-using-gui-github-desktop/) or VS Code).
2. Commit (and push, if you work on your PC).
3. Wait 1–2 minutes and refresh – the change is live. The **Actions** tab shows each deployment.

If you work on your PC with Git, run `git pull` once after Step 6 – GitHub added the `CNAME` file on its side, and you don't want a push from an old copy to remove it.

## Common problems

| Problem | Likely cause | Fix |
|---|---|---|
| **DNS check unsuccessful** for hours | Typo in an IP, a parking record still there, or DNS not propagated yet | Compare your records with the table in Step 7b; delete leftovers; check with `Resolve-DnsName`; allow up to 24 h |
| **Verification fails** | TXT host typed with the domain twice, or value pasted with a space | Host = `_github-pages-challenge-yourname` only; re-paste the value |
| **Enforce HTTPS greyed out** after 24 h | Certificate request got stuck (often when DNS changed after the domain was added) | In repo **Settings → Pages**, clear the custom domain → **Save**, re-enter it → **Save**. Wait again |
| **"Your connection is not private"** / certificate for `*.github.io` | Certificate not issued yet | Wait; it clears by itself once Step 8 completes |
| **Cloudflare: "too many redirects"** | Proxy on with SSL mode *Flexible* | Set records to **DNS only**, or SSL/TLS mode to **Full** |
| **404 "There isn't a GitHub Pages site here"** | `CNAME` file deleted, Pages turned off, or wrong branch/folder selected | Re-enter the custom domain in **Settings → Pages**; check **Source** is `main` / `/ (root)` |
| **404 for the home page only** | No `index.html` at the top level of the repo, or it's named `Index.html` | Rename/move it – names are case-sensitive |
| **`www` doesn't work** | Missing `www` CNAME, or it points to `yourname.github.io/repo` | CNAME `www` → `yourname.github.io` |
| **"Domain is already taken"** | Another repo or account has claimed it | Verify the domain in your account (Step 5) – verification releases it from others |
| **Padlock shows a warning** (mixed content) | Images or scripts loaded with `http://` | Change those links to `https://` or relative paths (`/assets/logo.png`) |
| **Old page still showing** | Browser or PC DNS cache | `ipconfig /flushdns`, `Ctrl+F5`, or test in a private window |
| **CSS/images missing on a project site** | Paths start with `/` but the site lives under `/repo/` | After the custom domain is set, it's served at the root and this usually fixes itself; otherwise use relative paths |

## Moving away or undoing it

To stop using the domain with GitHub Pages:

1. **First** delete the A, AAAA and `www` CNAME records at your registrar (or point them at the new host).
2. **Then** in repo **Settings → Pages**, clear **Custom domain** → **Save** (and delete the `CNAME` file if it's still there).
3. Keep the verification TXT record if you may use the domain with GitHub again.

Do it in that order. Disabling Pages or deleting the repo while DNS still points at GitHub is exactly the gap that domain takeover exploits.

## FAQ

**Is GitHub Pages really free?** Yes, for public repositories on the Free plan. There are soft usage limits – sites up to 1 GB and about 100 GB of traffic a month – that personal and training sites rarely approach.

**Can I use a private repository?** Only on paid plans (GitHub Pro, Team, Enterprise). The published website is public either way.

**Do I need to buy SSL/HTTPS?** No. GitHub issues and renews the certificate for you, free.

**Can I run PHP, WordPress or a database?** No. GitHub Pages serves static files only. For dynamic features, use third-party services from the browser (forms, comments, analytics, sign-in) or a different host.

**Can I host several sites with one account?** Yes. One user site (`yourname.github.io`) plus any number of project sites, each with its own custom domain or subdomain (e.g. `blog.yourdomain.com` with a CNAME `blog` → `yourname.github.io`).

**Can I have email at my domain too?** Yes. Email uses `MX` records, which don't clash with GitHub's records. Set it up with your email provider and leave the GitHub records as they are.

**How long until Google shows my site?** Days to a few weeks. Submitting the site in Google Search Console (Step 10) speeds it up.

**Should I move my DNS to Cloudflare?** Not needed. Your registrar's DNS works fine. If you do use Cloudflare, keep GitHub records on **DNS only**.

## What's next

- Keep your site's source tidy and secrets out of it: [Repo layout and secrets hygiene](/learn/git-repo-layout-secrets-hygiene-ops/).
- Automate checks on every change: [Your first GitHub Actions workflow](/learn/github-actions-first-workflow-powershell/).
