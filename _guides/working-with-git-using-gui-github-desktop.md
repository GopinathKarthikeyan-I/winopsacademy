---
title: "Working with Git Using a GUI: GitHub Desktop Tutorial for Beginners"
description: "Use Git without commands: create files and folders, edit, commit, push, pull, branch and undo in GitHub Desktop, VS Code and GitHub.com – step by step."
category: git
level: Beginner
order: 11
read_time: 14
practice: git
tags: [Git, GitHub Desktop, VS Code, Git GUI, Beginner]
keywords: [git gui tutorial, github desktop tutorial for beginners, how to use git without command line, github desktop commit and push, how to create a folder in github, git gui for windows, vs code git tutorial, github desktop pull request, undo commit github desktop, git basics for beginners]
---

Git doesn't have to mean a black window full of commands. Everything you do every day – create a file, change it, save a version, share it, undo a mistake – can be done with buttons. This guide shows how, with three free tools:

| Tool | Best for |
|---|---|
| **GitHub Desktop** | The easiest Git app for Windows and Mac – the main tool in this guide |
| **VS Code** | If you already edit scripts in VS Code – Git is built in |
| **GitHub.com** | Quick changes from any browser, even on your phone |

New to Git? Read [Git for Windows Admins](/learn/git-for-windows-admins-first-automation-repo/) for the "why". This guide is the "how, with clicks".

## Git in five words

{% include diagram.html name="git-gui-flow" %}

| Word | Meaning | Button |
|---|---|---|
| **Repository (repo)** | A project folder that Git tracks | *Clone* / *Create repository* |
| **Change** | A file you created, edited or deleted | Appears in the *Changes* list |
| **Commit** | A saved version with a message ("what and why") | *Commit to main* |
| **Push** | Send your commits to GitHub | *Push origin* |
| **Pull** | Get other people's commits | *Fetch origin* → *Pull origin* |

The key idea: **saving a file is not a commit**. You can save ten times; Git only records a version when you commit.

## Step 1: install GitHub Desktop and sign in

1. Download it from [desktop.github.com](https://desktop.github.com/) and install (no admin rights needed on most PCs).
2. Open it → **Sign in to GitHub.com** → approve in the browser.
3. Under **Configure Git**, check your name and email – they're stamped on every commit.

## Step 2: get a repository

**Option A – copy one from GitHub (clone):** **File → Clone repository** → pick the repo → choose a local folder such as `C:\Repos` → **Clone**.

**Option B – start a new one:** **File → New repository** → name `my-scripts` → local path `C:\Repos` → tick **Initialize this repository with a README** → **Create repository**. Then click **Publish repository** to put it on GitHub. Keep **Keep this code private** ticked for anything work-related.

Tip: **Repository → Show in Explorer** opens the folder. Work in it like any normal folder.

## Step 3: create a folder and a file

You create files and folders in **File Explorer** or your editor – GitHub Desktop notices them by itself.

1. **Repository → Show in Explorer**.
2. Create a folder `scripts`, and inside it a file `Get-DiskSpace.ps1`.
3. Put something in the file, for example:

```powershell
Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" |
  Select-Object DeviceID, @{n='FreeGB';e={[math]::Round($_.FreeSpace/1GB,1)}}
```

4. Switch back to GitHub Desktop: the **Changes** tab now lists `scripts/Get-DiskSpace.ps1` with a green **+** (new file).

> **Empty folders don't count.** Git tracks files, not folders. A folder appears in Git only once it contains at least one file.

## Step 4: edit a file and see exactly what changed

1. Click **Open in Visual Studio Code** (or open the file in Notepad++, ISE…), change a line and save.
2. In GitHub Desktop, click the file in **Changes**. The right-hand pane shows the **diff**: removed lines in red, added lines in green.
3. Icons tell you what happened: green **+** added, yellow **•** modified, red **–** deleted.

This view alone is worth using Git for – you always see exactly what you changed before you save a version.

## Step 5: commit (save a version)

1. Tick the files you want in this commit (untick any that aren't ready).
2. In **Summary** (bottom left), write a short message: *Add disk space check script*. Add details in **Description** if useful.
3. Click **Commit to main**.

Good commit messages say **what** changed and, if it isn't obvious, **why** – *Fix: skip CD-ROM drives in disk report* beats *update*.

Want only part of a file's changes in this commit? Click the line numbers in the diff to select just those lines.

## Step 6: push (share) and pull (update)

- **Push:** the top bar now shows **Push origin ↑1** – click it. Your commit is on GitHub.
- **Pull:** click **Fetch origin** now and then. If others pushed changes, the button becomes **Pull origin ↓2** – click it to bring them down.

Habit that avoids most problems: **Pull before you start, push when you finish.**

## Step 7: rename, move and delete

Do it in File Explorer or your editor, then commit:

- **Rename or move** → Git shows it as a rename (old name → new name).
- **Delete** → the file appears with a red **–**. Commit to record the deletion. (It's still in the history if you need it back.)

## Step 8: work safely on a branch

A branch is a copy of the project where you can experiment without touching `main`.

1. **Current Branch → New Branch** → name `fix-disk-report` → **Create branch**.
2. Make changes and commit as usual – they go to the branch.
3. **Publish branch** to send it to GitHub.
4. Click **Preview Pull Request** → **Create pull request**. On GitHub, a colleague reviews it and clicks **Merge**.
5. Back in GitHub Desktop: **Current Branch → main**, then **Fetch origin → Pull origin**.

More on reviews and protecting `main`: [pull requests guide](/learn/git-pull-requests-protect-main/).

## Step 9: undo mistakes

| Situation | Click |
|---|---|
| Changed a file but want it back as it was | Right-click the file in **Changes → Discard changes** |
| Committed but not pushed yet | **History** tab → right-click the commit → **Undo commit** (your changes return to *Changes*) |
| Wrong commit message, not pushed | **History** → right-click → **Amend commit** |
| A pushed commit broke something | **History** → right-click → **Revert changes in commit** (creates a new commit that undoes it – safe for shared branches) |
| Want to park work for later | **Branch → Stash all changes**; bring it back with **Stashed Changes → Restore** |

**History** also shows every commit, who made it and the exact diff – great for "what changed last Tuesday?".

## Step 10: keep junk and secrets out (.gitignore)

Some files should never be committed: logs, temporary files, and above all **passwords and keys**.

**Repository → Repository settings → Ignored files**, and add lines such as:

```text
*.log
*.tmp
output/
*.pfx
secrets.json
```

Already committed a password by mistake? Change the password immediately – deleting the file later doesn't remove it from the history. See [keeping secrets out of Git](/learn/git-repo-layout-secrets-hygiene-ops/).

## The same steps in VS Code

VS Code has Git built in (you need Git for Windows installed):

1. **File → Open Folder** → your repo folder.
2. Create folders and files with the **New Folder / New File** icons in the Explorer pane.
3. Open **Source Control** (the branch icon on the left, or `Ctrl+Shift+G`). Changed files appear with **U** (untracked), **M** (modified) or **D** (deleted).
4. Click **+** next to a file to **stage** it (choose what goes into the commit).
5. Type a message in the box and click **✓ Commit**.
6. Click **Sync Changes** to pull and push in one go.
7. Branches: click the branch name in the bottom-left status bar → **Create new branch**.

## The same steps on GitHub.com (no install)

- **Create a file:** open the repo → **Add file → Create new file**.
- **Create a folder:** in the file-name box, type the folder name followed by `/` – for example `scripts/` – then the file name. (A folder needs at least one file.)
- **Upload files:** **Add file → Upload files**, drag them in.
- **Edit:** open a file → **pencil icon** → change → **Commit changes**.
- **Commit to a branch:** in the commit dialog choose **Create a new branch** to open a pull request instead of changing `main` directly.
- **Delete:** open the file → **⋯ → Delete file** → **Commit changes**.

Tip: press `.` (full stop) on any repo page to open it in **github.dev**, a VS Code editor in the browser.

## Common problems

| Problem | Fix |
|---|---|
| **Push rejected / "newer commits on remote"** | Click **Fetch origin → Pull origin**, then push again |
| **Merge conflict** after a pull | GitHub Desktop lists the files; open each in VS Code, choose *Accept Current / Incoming / Both*, save, then **Continue merge** – see [resolving conflicts](/learn/git-branching-merge-conflicts/) |
| **Commits show the wrong name** | **File → Options → Git** → fix name and email |
| **My new folder isn't showing** | It's empty – add a file to it |
| **Changes not appearing** | The file is saved outside the repo folder, or it's listed in `.gitignore` |

## FAQ

**Do I need to learn Git commands at all?** Not for daily work. Commands help with automation (Jenkins, scripts) and troubleshooting – learn them gradually.

**Is GitHub Desktop only for GitHub?** It works best with GitHub, but it can open any local Git repository and work with other Git servers too.

**Can I use this at work?** Yes, if your company allows GitHub/Git. Keep work repos private and never commit passwords, server names or client data to a personal account.

**What's the difference between Git and GitHub?** Git is the version-control tool on your PC; GitHub is a website that hosts Git repositories and adds pull requests, reviews and automation.

## What's next

Next: [Branching, merging and resolving conflicts](/learn/git-branching-merge-conflicts/).
