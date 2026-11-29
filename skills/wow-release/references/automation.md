# Automatic releases with GitHub Actions

When the automation is on, a new version is released like this: you write the changelog,
and when the user says yes you create a version tag (e.g. `v1.1.0`) and push it. GitHub
then builds the zip file with the BigWigs packager and uploads it to CurseForge. The user
does not need to upload anything. The workflow also adds a release with the zip file and
the changelog on GitHub.

The template starts only for **clean version tags** (`v1.1.0`). Test versions
(`v1.1.0-alpha1`) are added by hand as pre-releases on GitHub (see "Two tracks on GitHub"
below and `test-releases.md`) and do not go to CurseForge.

Prerequisites: the project exists on CurseForge (the first file may have been uploaded by
hand), the user has a GitHub account and `gh` is logged in (`gh auth status`).

The facts apply to the BigWigs packager v2 (release v2.7.0, November 2026). Check the
packager's README and wiki if something does not match.

## 1. Put the addon in git and on GitHub

Skip what is already done.

1. Create `.gitignore` from `assets/gitignore.template`. It keeps zip files and secrets out
   of git.
2. `git init -b main`, `git add -A` and a first commit.
3. **Ask the user** whether the repository should be private or public and whether you may
   create it. Both work: Blizzard's demand for readable code is already met by the zip file
   containing the code. Private repositories have a monthly limit for GitHub Actions in the
   free plan, which is plenty for addons.
4. Create the repository: `gh repo create <AddonName> --private --source . --push` (or
   `--public`).

## 2. Add the files for the packaging

| File | Template | What it does |
|---|---|---|
| `.pkgmeta` | `pkgmeta.template` | Says what the package is called, which files are left out and that `CHANGELOG.md` is the changelog |
| `.github/workflows/release.yml` | `release.yml.template` | Runs the packager on GitHub when a tag is pushed. Replace `{{ADDON_NAME}}` with the addon's name. |
| `.github/workflows/package-check.yml` | `package-check.yml.template` | A test build started by hand that uploads nothing (see "Trying the build without uploading") |

Then change the TOC file:

- **The version** – choose one of two ways:
  - **A fixed number** (`## Version: 1.1.0`, recommended): you raise the number before every
    version, and the check step in the workflow stops the run if the tag does not match it.
    Then `package-addon.mjs` and `wow-check --release` work as before, and the game shows
    the right number even when you run from the project folder.
  - **`## Version: @project-version@`**: the packager replaces it with the tag's name, so
    the number can never be wrong. Then remove the check step in the workflow. Zip files are
    no longer built by hand (`package-addon.mjs` stops with a message), since the TOC file
    would otherwise show the text `@project-version@` in the game – also when you run from
    the project folder.
- `## X-Curse-Project-ID: <id>` – if the line does not exist already.

Run `wow-check --release` and commit. Ask before you push.

## 3. Let the user add the key

Go through the steps with the user. Never ask for the key in the chat.

1. Open `https://authors.curseforge.com/#/settings/api-tokens` and create a key, e.g. with
   the name "GitHub <AddonName>". Copy it.
2. Open the repository on GitHub → Settings → Secrets and variables → Actions → New
   repository secret.
3. Name: `CF_API_TOKEN`. Secret: the copied key. Save.

`GITHUB_TOKEN` is created automatically by GitHub and does not need to be added. The
workflow uses it to also add the zip file as a release on GitHub.

## 4. Release a version

1. Add the version at the top of `CHANGELOG.md` and commit.
2. **Ask the user**: "Shall I release version 1.1.0 now? It is uploaded to CurseForge right
   away."
3. Create an annotated tag and push it:

   ```bash
   git push
   git tag -a v1.1.0 -m "v1.1.0"
   git push origin v1.1.0
   ```

4. Follow the run: `gh run list --limit 1`, then `gh run watch <id>`. When it is done:
   check that the file shows under Files on CurseForge (it is reviewed first).

5. Read the log, not only the green tick: `gh run view <id> --log` should have the line
   `Uploading ... to https://wow.curseforge.com/projects/<id>` followed by `Success!`. Tell
   the user what you cannot see from here: whether the file is already approved and
   visible.

**What the upload does, and what it does not** (Tidy Pack 1.0.1, 2026-11-10):

| | |
|---|---|
| The file and the game version | are uploaded |
| The changelog | is uploaded – the whole `CHANGELOG.md`, if `.pkgmeta` has `manual-changelog` |
| The file's name on CurseForge | set by `-n` (see below) |
| Summary, Description, images, Source and Issues | **are not changed** – the user pastes the new `README.md` themselves |
| Review | every new file is reviewed ("Processing"), even in an approved project |

**The file's name.** Without the flag `-n` the file is named after the tag and the game
type, e.g. `v1.0.1-forever` (the zip file `TidyPack-v1.0.1-forever.zip`). So the template
sets `-n "<Addon>-<version>:<Addon>-<version>"` – the part before the colon is the zip
file's name, the part after is the name shown on CurseForge. The version is read from the
TOC file in the check step, since the packager's own `{project-version}` is the tag with
its `v`. A space in the display name becomes an underscore (`TidyPack_1.0.1`), so use
hyphens. The user can rename an already uploaded file by hand (Display name); the zip
file's name cannot be changed. The test build shows both names in the log:
`Creating archive: TidyPack-1.0.1.zip (TidyPack-1.0.1)`.

The tag's name decides the file type. With the template's filter (`vN.N.N`) only the first
row starts; change the filter to `'**'` if tags with alpha and beta should also be uploaded
to CurseForge (the packager then also marks the GitHub release as a pre-release):

| The tag contains | File type on CurseForge |
|---|---|
| neither "alpha" nor "beta", e.g. `v1.1.0` | Release |
| "beta", e.g. `v1.1.0-beta1` | Beta |
| "alpha", e.g. `v1.1.0-alpha1` | Alpha |

Commits without a tag are not built by the workflow, since it only starts for tags.

## Two tracks on GitHub: test versions and real versions

Both are in the same repository, on the same page (Releases). A release can be marked as a
pre-release, and that is the difference between the tracks:

| Track | Tag | Created by | To CurseForge? |
|---|---|---|---|
| Real versions | `v1.1.0` | The workflow, which adds the release with the zip file on GitHub and uploads to CurseForge | Yes |
| Test versions | `v1.1.0-alpha1` | You, with `gh release create … --prerelease` (see `test-releases.md`) | No, with the template's filter |

- GitHub's "Latest" mark and the address `…/releases/latest` always point to the latest
  real version, never to a pre-release. A repository that only has pre-releases answers
  "Not Found" on `releases/latest` (checked).
- Let the workflow create real releases: create the tag with `git tag -a` and `git push`,
  not with `gh release create`. The packager replaces the text and the zip file in a release
  that already exists for the tag.
- If you rather want one workflow for both tracks: change the filter to `'**'`. Then alpha
  and beta tags also become CurseForge files (Alpha and Beta), and the packager marks the
  GitHub release as a pre-release. That requires the project to be approved already and the
  testers to know that Alpha files exist.

## Trying the build without uploading

Do it before the first release, so that the zip file comes out right.

**Simplest: on GitHub.** Put `package-check.yml` (from the template) in the repository, push
(ask first) and start it: `gh workflow run package-check.yml --ref main`, then
`gh run watch <id>`. Nothing needs to be installed. The flag `-d` skips the upload and no
key is passed along, so nothing can be uploaded. The zip file is saved as a downloadable
file (`gh run download <id> -n <Addon>-package-check`).

- Read in the log: `Current version`, `Build type` and `Game version`. The test for Tidy
  Pack gave `1.60.1` (WoW Forever, from `## Interface: 16001`) and the build type
  `version-forever`.
- The build type follows the tag: a clean `vN.N.N` gives Release, otherwise Alpha or Beta.
  If the test runs on a commit after an alpha tag (`git describe`) it becomes Alpha; that is
  changed not by the workflow but by which tag comes closest before.
- The zip file is named `<Addon>-<tag>-forever.zip` for Forever (the suffix follows the
  game version).
- **Compare** it with the zip file from `package-addon.mjs`: the same files, and byte for
  byte equal when the flag `-u` is used. Without `-u` the packager writes Windows line
  endings (CRLF) in all text files. The game reads both, but `-u` means players get the same
  files you tried.
- `upload-artifact` skips hidden folders by default, and `.release` is a hidden folder.
  Without `include-hidden-files: true` the artifact is empty ("No files were found") even
  though the build succeeded.

**Alternative: on the Mac.**

1. **bash 4.3 or newer is required.** The Mac's own bash is 3.2, and the script then stops
   with "bash version 4.3 or above is required". `brew install bash` gives a newer one in
   `/opt/homebrew/bin/bash`. It changes the computer, so ask first.
2. **Fetch the script only after a yes**: `release.sh` from BigWigsMods/packager, in the
   same version the workflow runs (a tag such as `v2.7.0`), into a new, empty folder. Read
   it through before it runs: it should only talk to CurseForge, Wago, WoWInterface and
   GitHub, and only delete in its own build folder. Never pipe a downloaded script straight into a shell.
3. **Run it in the project folder**, with the new bash:
   `/opt/homebrew/bin/bash <folder>/release.sh -d -r <out folder>`. `-d` skips the upload
   and `-r` moves the build folder, so that it does not clash with `.release/`. Compare the
   files in the zip file with the one `package-addon.mjs` builds.
4. **The game version** the packager reads from `## Interface:` in the TOC file: `16xxx`
   becomes WoW Forever (game version type `88568`), otherwise retail or Classic by the
   number. The test run shows which type it became.

Uploading with the API to a project that is not yet approved is not verified. Wait with the
first real tag until the project is approved, unless you try it and see what happens.

## Troubleshooting

Read the log with `gh run view <id> --log-failed`.

| Error in the log | Cause and fix |
|---|---|
| Nothing is uploaded to CurseForge, but the run succeeds | `CF_API_TOKEN` is missing as a secret, or `## X-Curse-Project-ID` is missing in the TOC file |
| `401` | The key is wrong or deleted – let the user create a new one and replace the secret |
| `Error! No project for "..." found.` (404) | Wrong project id in the TOC file |
| `Resource not accessible by integration` | The GitHub key may not write. Settings → Actions → General → Workflow permissions → Read and write permissions |
| `No CurseForge game version match` | The Interface number matches no version on CurseForge yet – check the number, or wait until CurseForge has added the new patch |
| `The tag is v1.1.0, but … says version …` | The check step stopped the run: the tag does not match `## Version:` in the TOC file. Nothing has been uploaded. Raise the number, commit and create the tag again (delete the wrong tag first, with the user's yes) |
| The changelog is missing or wrong | `.pkgmeta` does not point to `CHANGELOG.md`, or the file has another name |

## More the packager can do

- **Wago Addons and WoWInterface**: add `## X-Wago-ID:` or `## X-WoWI-ID:` to the TOC file
  and the secrets `WAGO_API_TOKEN` or `WOWI_API_TOKEN`, and add them under `env:` in the
  workflow. The user creates the keys on each website.
- **Keywords in the code**: `@project-version@` becomes the version. Code between
  `--@debug@` and `--@end-debug@` is commented out in the package, and code between
  `--@do-not-package@` and `--@end-do-not-package@` is removed completely. See the wiki
  page "Repository Keyword Substitutions".
- **Libraries**: `externals` in `.pkgmeta` fetches libraries at packaging, and
  `embedded-libraries`, `required-dependencies` and `optional-dependencies` show the
  relations on CurseForge.
- **Several game versions**: one TOC file per game version, or several values in
  `## Interface:`. The packager sets the right game versions on CurseForge from them.
- **Locally**: the packager (`release.sh`) can also run on the computer and then reads keys
  from a `.env` file. It needs bash 4.3 or newer (not the Mac's own), git, curl, jq and zip.
  Prefer GitHub Actions, so that the key lives only with GitHub.
