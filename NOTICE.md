# Notice

Multifate Open, Copyright (c) 2026 Multifate. Released under the MIT License (see LICENSE).

## Which site engine this matches

| Package | CALCULATION_VERSION | Matches Multifate site engine |
| --- | --- | --- |
| @multifate/ziwei-engine | 1.0.0 | v13 |
| @multifate/daliuren-engine | 1.0.0 | v13 |
| @multifate/mcp | 1.0.0 | uses the two packages above |

`CALCULATION_VERSION` is independent of the package version and of the site. It changes only when the calculation output for some input changes. `MATCHES_SITE_ENGINE` is exported by both engine packages.

## What is and is not in these packages

Included: deterministic calculation (charts, plates, calendars, time handling).

Not included, on purpose: interpretation helpers, prompts, reading text, class-god and timing suggestions, pattern keyword summaries, and anything about accounts, payment or the Multifate website.

## Third-party software

| Dependency | Used by | License |
| --- | --- | --- |
| iztro 2.6.0 | ziwei-engine | MIT |
| lunar-javascript 1.7.7 | both engines | MIT |
| @js-temporal/polyfill 0.5.1 | both engines | ISC |
| @modelcontextprotocol/sdk | mcp | MIT |
| zod | mcp | MIT |

Dependencies of the two engines are pinned to exact versions because the output depends on them. A dependency upgrade that changes any output requires a new `CALCULATION_VERSION`.
