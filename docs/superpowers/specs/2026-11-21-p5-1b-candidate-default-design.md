# P5.1b — Candidate for a single artist-facing profile

Status: proposed for review. This change prepares a candidate, not a switch
to the normal launch configuration or a release decision. See the
[coverage tracker](../../architecture/p5-1b-glyph-coverage-research.md).

## Candidate

Start from the current Ruby Big5-UAO repertoire and change only the ten
explicit identities at `98 41`–`98 4A`, from U+278A–U+2793 to
U+2776–U+277F. Keep every original byte pair and every other mapping.
Identify this variant separately by ID and fingerprint. Describe it as
aligned with the tested PTT client for these ten digits, not as proof of
full PTT compatibility. Record the reference and the small override;
do not copy the PTT project's parser or mapping tables into the app.

Keep the 55 visually accepted pairs and add the ten circled digits, using
the already pinned DejaVu Sans at 20 px/baseline 18 for the latter. Keep
UMing and the geometric masks first. Pin the exact rendering policy and
four supplement faces in the candidate's saved resource contract. No
additional font, OS fallback, or private-use glyphs.

## Why this approach

- **Separate candidate, then one default:** test the 65 glyphs together
  without introducing a permanent menu or changing existing projects.
- **Do not change the current Ruby profile in place:** it would reinterpret
  bytes in older projects and undermine exact reopen.
- **Do not override only the four seen in the corpus:** PTT handles the
  ten digits as a sequence, and all ten passed the isolated fit probe.

## Acceptance

- Prove the new profile differs at exactly ten pairs over the full
  repertoire and that encoding each of the ten new identities returns the
  same original bytes. Keep original/candidate profiles separately
  identifiable. Verify all ten remain two cells and preserve split colours.
- Verify expected picker availability, unchanged existing glyph pixels,
  and PNG and editable save/reopen under the exact candidate. Check old
  profiles and opt-in projects still reopen with their saved resources and
  that missing resources never trigger silent substitution or migration.
- Provide one local ANSI review file for all ten digits. Preserve the
  existing test launches and normal launch through desktop review. A later
  change to the default needs a separate readiness decision covering exact
  resource availability and licensing. No bundling or distribution here.
