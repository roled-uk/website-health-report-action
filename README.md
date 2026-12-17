# Website Health Report

[![CI](https://github.com/roled-uk/website-health-report-action/actions/workflows/ci.yml/badge.svg)](https://github.com/roled-uk/website-health-report-action/actions/workflows/ci.yml)
[![MIT licence](https://img.shields.io/badge/licence-MIT-green.svg)](LICENSE)

Check websites from a scheduled workflow and read the results in the job summary and log. This composite action wraps [site-health-check](https://github.com/roled-uk/site-health-check), writes a table for each site, and keeps the raw JSON report on the runner.

The action fails when any check fails. Warnings are reported without failing by default. Skipped checks do not count as failures or warnings. Counts refer to individual checks across all sites.

## Usage

Add this workflow to `.github/workflows/website-health.yml`:

```yaml
name: Website health

on:
  schedule:
    - cron: '0 7 * * 1'
  workflow_dispatch:

permissions:
  contents: read

jobs:
  health:
    runs-on: ubuntu-latest
    steps:
      - name: Check websites
        id: health
        uses: roled-uk/website-health-report-action@v1
        with:
          urls: |
            https://example.com
            example.org
```

This runs each Monday at 07:00 UTC and can also be started manually. No checkout step is needed when using the published action. The action sets up Node 22 and downloads the selected CLI ref using `npx`; the runner needs Bash and network access to download the CLI and reach the sites.

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `urls` | Yes | None | URLs or domains separated by newlines or spaces. At least one is required. |
| `warn-days` | No | `21` | Warn when a TLS certificate expires within this many days. |
| `timeout` | No | `10000` | Request timeout in milliseconds. |
| `fail-on-warn` | No | `false` | Set to `true` to fail when any check warns. |
| `cli-version` | No | `v1.0.0` | Git tag, branch or commit of `roled-uk/site-health-check` to execute. |

`cli-version` selects executable code. Use a trusted release tag or commit for repeatable runs.

## Outputs

| Output | Description |
| --- | --- |
| `failures` | Number of checks with status `fail`, returned as a numeric string. |
| `warnings` | Number of checks with status `warn`, returned as a numeric string. |
| `report-path` | Runner-local path to `website-health-report.json` in the runner's temporary directory. |

Read outputs through the step id, for example `${{ steps.health.outputs.warnings }}`. The JSON is an array of sites, each with `site` and `checks`; each check has `id`, `status` and `message`. The report file is available to later steps in the same job, and is overwritten if this action runs again in that job. It is not uploaded automatically.

The action writes the summary and outputs before failing for check results. A missing, empty or malformed report, an invalid warning policy, or a CLI execution error also fails the action; counts may be unavailable when the report cannot be read.

## Checks

| Check | Meaning |
| --- | --- |
| TLS certificate expiry | Checks certificate validity and warns about approaching expiry. |
| HTTPS redirect | Checks whether HTTP requests redirect to HTTPS. |
| www canonical redirect | Checks whether the www and non-www addresses resolve to a consistent canonical host. |
| Security headers | Checks for the response security headers covered by the CLI. |
| robots.txt | Checks the site's crawler instructions file. |
| Sitemap | Checks whether a sitemap is available. |
| Response time | Measures response time and reports the CLI's assessment. |

The selected CLI version defines the check ids, thresholds and messages.

## Fail on warnings

Enable strict reporting by adding `fail-on-warn: 'true'`:

```yaml
- uses: roled-uk/website-health-report-action@v1
  with:
    urls: https://example.com example.org
    fail-on-warn: 'true'
```

## Example job summary

The following illustrative Markdown shows the summary format; actual check ids and messages come from the CLI.

```markdown
# Website Health Report

Failures: 0 | Warnings: 1

## https://example.com

| Status | Check | Message |
| --- | --- | --- |
| ✅ pass | tls | Certificate is valid. |
| ⚠️ warn | headers | A header is missing. |
| ⏭️ skip | redirect | Check is not applicable. |
```

## Development

There are no project dependencies or build steps. With Node 22 available, run the unit tests with:

```sh
node --test
```

The pure counting, escaping and rendering functions live in `src/summary-lib.mjs`. CI also runs the local action against `https://example.com`; that check needs network access and the default CLI release to be available.

## Licence

[MIT](LICENSE). Copyright (c) 2026 Roled.
