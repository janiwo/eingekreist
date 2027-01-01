---
name: milestone
description: Implement one feature issue (GitHub issue of type Feature) end to end — branch, build, verify (tests, e2e, screenshots), self-review, and open a PR. Use when the user says "continue with #<N>", "next feature", "next milestone", "/milestone", or similar.
---

# Implement a feature

Run every step in order. Don't skip one because it "seems fine". The working agreement is in AGENTS.md, and this skill is the checklist for following it.

Argument: a feature issue number (`#50`, `50`). If none is given, list the open Feature issues (`gh issue list --search "type:Feature" --state open`) and ask the user which one.

## 1. Orient

1. Read the issue with its comments (`gh issue view <N> --comments`), the SPEC.md sections it relies on, and AGENTS.md.
2. Run `git fetch origin` and `git status`. The working tree must be clean. If it isn't, stop and tell the user.
3. If the feature builds on another feature whose PR is still open, stack on that branch and note it for the PR base. Otherwise run `git switch main && git pull`.
4. Create a branch: `git switch -c <N>-<short-name>`. Use English and kebab-case.

## 2. Plan

- Turn the issue's bullets and "Done when" criteria into a task list. Every criterion must map to a task.
- Identify **product decisions** the spec doesn't answer.
  - If a sensible default exists, pick it and log it for the PR's "Decisions" section.
  - Ask only for real product decisions (rules, content, look and feel). Batch them into one AskUserQuestion call, and keep working on independent tasks while waiting.

## 3. Build

- Implement in small, coherent commits. Use English commit messages ending with the attribution trailer from the system reminder.
- Keep the conventions in AGENTS.md:
  - UI strings only in `src/i18n/de.ts` and `src/i18n/en.ts`
  - MapLibre only via `src/map/maplibre.ts`
  - injectable RNG
  - generated data only via scripts
- The PostToolUse hook runs typecheck and lint after each edit. Fix what it reports right away.
- Write unit tests alongside the logic and e2e tests for new user flows.
- While working, run only the e2e file you are changing, e.g. `npm run e2e -- e2e/online.e2e.ts --project=desktop`. Never everything after each change.
- Push the branch regularly (`git push -u origin HEAD`).

## 4. Verify (definition of done)

Run these and fix until they pass:

```sh
npm test
npm run e2e -- <the e2e file you are working on> --project=desktop
npm run lint
npm run build
```

The e2e tests for the whole branch run once, in step 5.

Then look at the result:
- Run `npm run screenshot` and Read `screenshots/desktop.png` and `screenshots/mobile.png`.
- Add camera views relevant to the feature, e.g. `npm run screenshot -- --game / pole 0,85,3` or the antimeridian `180,0,3`. Check polar and antimeridian views whenever geometry changed.
- Walk through the issue's "Done when" list item by item and confirm each one with evidence: a test name, a screenshot, or a command output.

## 5. Self-review

1. Run the `simplify` skill on the branch changes and apply its fixes.
2. Run the `code-review` skill at `high` on the branch diff against its base. Fix the confirmed findings.
3. Re-run step 4's commands if anything changed.
4. Run `npm run e2e` once; it picks the tests the branch needs. A test reported as flaky (passed on retry) is load, not a failure. Fix only what fails twice, then re-run just that file.

## 6. Open the PR

1. If the spec changed, update SPEC.md. Commit and push.
2. Create the PR with `gh pr create --base <main or the branch it stacks on> --title "<issue title>"`, with these body sections:
   - **What**: what was built, in short bullets.
   - **Decisions**: defaults chosen where the spec was silent, each with a one-line reason.
   - **How to test**: `npm run dev`, then concrete clicks or steps.
   - **Screenshots**: what you checked and what you saw. They aren't committed.
   - **Open points**: anything deferred or uncertain. Say "None" if nothing.
   - If stacked: "Based on #<prev PR>. Merge that first."
   - `Closes #<N>`, so merging closes the issue.
   - End with the PR attribution line from the system reminder.
3. Never merge the PR yourself.

## 7. Stop and report

Tell the user, briefly:
- the PR link
- what was built
- the decisions taken
- anything they should look at

Don't start the next feature.
