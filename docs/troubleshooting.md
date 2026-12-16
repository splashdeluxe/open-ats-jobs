# Troubleshooting

Common problems when running open-ats-jobs, and how to fix them. Start with the README's Quick Start and CLI reference; this page covers the failures people hit most often.

## The scraper returns no jobs for a company

Check the company first, not the scraper:

- Confirm the company's career site is still on one of the ten supported ATS platforms. A company that migrated to another ATS, or to a custom careers page, will return nothing.
- Confirm the company slug and the career-site URL in the seed data. A renamed company or a changed ATS subdomain is the most common cause.
- Run that company on its own with `--company <slug>` and `-v` so you can see which requests were made and what came back.
- If the site now needs a browser challenge or login, do not try to bypass it. Leave the company out and record the reason.

## A job disappears and then comes back

That is usually the expired-job detector working as designed. A job is marked expired only after it is missing from two consecutive runs, and it is marked restored when it reappears. A single missing run therefore does not remove a job. If a job flickers repeatedly, the career site is probably paginating or rate-limiting; run again and check whether the job is stable on the next run.

## SmartRecruiters returns nothing

The SmartRecruiters adapter is currently disabled in this repository, so it returns nothing by design. Do not debug it as a scraping failure: check the adapter code first, and do not expect jobs from SmartRecruiters companies until the adapter is re-enabled. When it is re-enabled, remember it is the only adapter that uses browser automation, so it is slower and more sensitive to the site's layout than the API adapters.

## Enrichment adds nothing

Enrichment needs an API key. Without `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GOOGLE_API_KEY`, enrichment is skipped silently and the run still succeeds. Set one of the keys, re-run with `--enrich`, and check the run summary for the number of enriched jobs.

## Geocoding stops partway through

Geocoding is capped at 2,500 lookups per run, and the whole run stops if the API returns a 403 or a 429. If you hit the cap, split the run by company or wait until the next run; the cache in the state store means already-geocoded locations are not looked up again.

## The state store seems out of date

The state store (`state/open-ats-jobs.state.json`) is the source of truth for which jobs have been seen, expired and restored. Do not edit it by hand. If you suspect it is corrupt, delete it and re-run: the next run rebuilds it from scratch, but every job will look new, so keep a backup of the previous `jobs.json` first.

## Tests fail after a dependency change

Run `npm install` first, then `npm test`. The test suite includes fixture-based adapter tests and a live smoke test that is skipped unless `LIVE_SMOKE=1` is set, so a failure in the fixture tests usually means an adapter changed its parsing, not that the network is down.
