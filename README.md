# Labour Migration Academy: Course Hub (EN | FR)

Bilingual Course Hub for the ITCILO Labour Migration Academy, with the interactive simulation **LABMIG Prep**.
Static site for GitHub Pages: no build step, no external services, no tracking.

Built by E.D.T. Maciel Treinamento e Consultoria for the ITCILO Labour Migration Cluster.

## Status

Skeleton ready for content. Everything shown in **[square brackets]** (highlighted in yellow on the page) is a
placeholder to replace once the 2027 agenda is confirmed. The simulation is **pending technical validation**.

## Pages

| View | What it shows |
|---|---|
| Home | Hero, departures board (next five sessions, live in the viewer's time), key facts |
| Programme | Five weeks: online weeks 1 to 3, Turin week 4, closing week 5; calendar export per session or all |
| Electives | Elective builder: two online plus two face to face, one per slot, optional tracks; own calendar file |
| LABMIG | Introduction to the group work and the LABMIG Prep simulation |
| Cohort | Aggregate cohort profile and map (no names, ever) |
| My Academy | Personal tracker of assessed items, stored only in the learner's browser |
| Feedback | Link to the eCampus feedback activity |

`simulation.html` runs LABMIG Prep (three decisions, three seats: government, trade unions, employers).

## How to edit

All content lives in `content/`. No HTML editing is needed for routine updates.

- `content/en.json` and `content/fr.json`: every interface and content string, same keys in both files.
  Keep the keys identical in both files: a missing key shows in the page as its key name.
- `content/programme.json`:
  - `settings`: `edition`, `zoomUrl`, `feedbackUrl`, `heroImage`, `showPlaceholders` (set to `false` for launch).
  - Elective registration: `electivesUrl` is the eCampus page where participants register their electives; `electivesDeadline` is the closing time in Turin time, written `2027-05-14T23:59` (end of Week 2). They drive the "Elective registration" panel and countdown on the Home and Electives pages, which turns to "Final call" in the last three days and to "Registration closed" after the deadline.
  - `items`: one object per session. Set `d` to the date (`2027-05-04`), `s` and `e` to Turin times (`10:00`).
    Leave `d` empty for "date to be confirmed"; the item is then left out of calendar files.
  - `electives`, `assessment`: elective catalogue, slots, tracks and assessed items with their weights.
  - `cohort`: aggregate figures only, keyed by ISO country code, with the ILO region:
    `{"countries":{"GH":{"n":3,"r":"Africa"}}, "gender":{"Women":7,"Men":5}, "types":{"gov":6,"wrk":3,"emp":3}, "intlOrgs":1}`.
    Country names appear automatically in English or French.
- `content/labmig-prep.json`: the simulation, in both languages. The Word storyboards are generated from this same file.

Times are always entered in Turin time (Europe/Rome). Learners see their own local time automatically.

## Languages

The EN | FR switch sits in the header. The page opens in the language set by `?lang=en` or `?lang=fr`, then the
learner's last choice, then the browser language. Use `?lang=fr` in French eCampus links. French typography
(spaces before ; : ! ? and guillemets) is applied automatically. A native French reviewer should check all French
text before launch.

## Privacy

- The Cohort view shows aggregate counts only. Never add names, positions, emails or institutions.
- The Zoom meeting ID is not shown. Use a waiting room or passcode, since the site is public.
- Electives, tracker and simulation progress are kept only in the learner's own browser.

## Publishing

Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. The site then runs at
`https://m-albertazzi.github.io/labour-migration-academy/`. The site also works offline once visited (it is
installable as an app on phones).

## Validation before launch

1. Replace all placeholders and set `showPlaceholders` to `false`.
2. Check both languages on a phone and a laptop.
3. Technical validation of the simulation by ILO colleagues (see section 9 of the storyboard).
4. French review by a native speaker.
5. Add the Course Hub URL and the feedback activity to eCampus.
