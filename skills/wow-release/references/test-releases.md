# Test versions before publishing

Before the first publishing the addon often needs to be tried on another computer, by a
friend or by the user on another computer. Then add a test version as a pre-release under
Releases in the addon's GitHub repository. The zip file stays there with its changelog,
and the tester downloads it from a link.

Ask first. A release on GitHub is public if the repository is public, and visible to
everyone with access if it is private.

## How to do it

1. **Check**: `wow-check` gives no errors, and everything is committed and pushed (ask
   before pushing).
2. **Build the zip file**: `node "<wow-release folder>/scripts/package-addon.mjs" "<addon folder>"`.
   The version in the zip file's name comes from the TOC file.
3. **Rename the copy** after the test version, so that the testers see which one they
   have: `cp ".release/<Addon>-<version>.zip" "<temporary folder>/<Addon>-<version>-alpha1.zip"`.
4. **Create the pre-release** with a tag that has `alpha` in its name:

   ```bash
   gh release create v<version>-alpha1 "<temporary folder>/<Addon>-<version>-alpha1.zip" \
     --prerelease --target main --title "<Title> <version>-alpha1" --notes-file "<notes>.md"
   ```

   The notes: what is new since the previous test version and what the tester should try,
   in the language the tester reads.
5. **Check** that the file arrived intact: `gh release download v<version>-alpha1
   --dir "<other temporary folder>"` and compare `shasum -a 256` of both files.
6. **Send the zip file** to the user (e.g. with the tool for sending files) and give the
   link to the release.
7. **Write in the addon's `AGENTS.md`** (the section Publishing) which test versions exist.

The tester unpacks the zip file into the game's `Interface/AddOns` (`_retail_`,
`_classic_era_`, `_forever_` …), so that the folder is named exactly like the addon.

## Good to know

- Do not raise `## Version:` for every test version. The test versions are called
  `alpha1`, `alpha2` and so on after the version to be released.
- **Automatic releases**: the template's `.github/workflows/release.yml` only starts for
  clean version tags (`vN.N.N`). Test tags such as `v1.1.0-alpha1` start nothing and are
  not uploaded to CurseForge, so the pre-releases are made by hand as above. Only if the
  filter has been changed to `'**'` do alpha and beta tags become CurseForge files. Always
  ask before a tag is pushed. See "Two tracks on GitHub" in `automation.md`.
- **Two tracks**: pre-releases (testers) and real versions (players) are on the same page,
  Releases. GitHub's "Latest" always points to the latest real version.
- **Bug reports from testers**: ask for the line the addon prints in the chat, or for
  `/console scriptErrors 1` and a screenshot of the error box. See
  `../../wow-maintain/references/bug-reports.md`.
