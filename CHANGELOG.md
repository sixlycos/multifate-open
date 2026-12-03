# Changelog

## 1.0.0

First release of all three packages.

- `@multifate/ziwei-engine` 1.0.0, `CALCULATION_VERSION` 1.0.0, matches Multifate site engine v13. Output checked field by field against the site engine.
- `@multifate/daliuren-engine` 1.0.0, `CALCULATION_VERSION` 1.0.0, matches Multifate site engine v13. Output checked field by field against the site engine, including zhongqi boundary minutes in several time zones.
- `@multifate/mcp` 1.0.0 with tools `ziwei_chart` and `daliuren_chart`.

Differences from the site engine, all in the public API and not in the calculation:

- English keys; the original Chinese names remain as values.
- Input is validated: impossible dates, unknown time zones and years outside 1900 to 2100 throw an `Error`. The site engine ignores an unknown time zone for the month general; this package rejects it.
- Interpretation output is not included (see NOTICE.md).
