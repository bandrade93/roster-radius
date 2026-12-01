# RosterRadius

[![CI](https://github.com/bandrade93/roster-radius/actions/workflows/ci.yml/badge.svg)](https://github.com/bandrade93/roster-radius/actions/workflows/ci.yml)

**Which vendors receive which student data, and how many students would each one expose in a breach?**

RosterRadius is an open-source tool for U.S. K-12 school districts, built first for small and rural districts that have no dedicated security team. It reads the files a district already has and answers, in plain language, which vendors hold which kinds of student data and how large each vendor's *exposure radius* is.

> **Status: early development.** There is no usable release yet. This README describes what the project is building; features are marked as available only once they ship. Follow progress in the commit history and releases.

## The problem

Districts share student data with dozens of technology vendors through several channels at once: rostering platforms, scheduled SFTP exports from the student information system, and manual uploads. Each channel shows its own piece. Few districts can answer, in one place, which vendor receives which fields about which students, or what a breach at one vendor would mean.

## What RosterRadius will do

- **Consolidate** the data each vendor receives, field by field, across every channel a district uses.
- **Quantify exposure**: how many distinct students, and which kinds of data, each vendor holds.
- **Flag data that looks unnecessary** for the kind of app receiving it, and show how much exposure removing it would cut.
- **Compare contracts with actual data flows**, using the data categories of the National Data Privacy Agreement (NDPA) where available.
- **Flag expired contracts while data is still flowing.**
- **Answer an incident in minutes**: when a vendor reports a breach, show which students and which kinds of data are affected.

## Design principles

1. **Metadata only.** RosterRadius keeps field names, vendors, scopes and counts. Student values (names, birth dates, grades) are read in memory to be counted and are never stored or written to a report.
2. **Runs locally.** The open-source tool runs on the district's own computer. Nothing is uploaded.
3. **Works with what districts already use.** It reads existing exports and files; no vendor has to integrate with it.
4. **Every number is traceable** to the input file and the rule that produced it.
5. **Built for non-specialists.** A district technology director without security training must be able to read the results.

## Methodology

How fields are classified, how exposure is calculated and which rules raise alerts is documented in [METHODOLOGY.md](METHODOLOGY.md), with its [limitations](docs/methodology/limitations.md). It is a draft open for review.

## Project structure

```
packages/
  core/         the exposure engine (in progress)
  web/          the local page, where a district loads its files (in progress)
docs/
  adr/          architecture decision records
  formats/      input file formats, the table of accepted fields and the saved results format
  methodology/  limitations, federal legal basis and state law table
examples/
  synthetic-district/  a complete fictional district for trying the tool
scripts/        development scripts (npm run synthetic, npm run fields)
```

## Development

Requires Node.js 22 or later (every Node.js line with upstream support is tested in CI).

```bash
npm install
npm test
npm run typecheck
npm run dev      # the local page, at the address Vite prints
npm run build    # the local page as a static site, in packages/web/dist
npm run test:e2e # end-to-end tests of the built page in Chromium: no network request, WCAG 2.1 AA (axe), keyboard only
```

Before the first `npm run test:e2e`, install the browser with `npx playwright install chromium` in `packages/web`, or point `E2E_CHROME` to an installed Chrome.

The local page saves a report as JSON or as an offline HTML file that anyone can open in a browser ([format](docs/formats/report.md)). The HTML report is the same screens, read only, built into one file by `npm run build:report -w @roster-radius/web` (in `packages/web/dist-report`).

The page is built with React, Vite and TypeScript, and the engine runs in a Web Worker ([ADR 0002](docs/adr/0002-local-page-react-vite.md)).

Never commit real district or student data. Use synthetic data for tests and examples; the `private/` folder is git-ignored for local inputs.

## Security

See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## License

[Apache-2.0](LICENSE)

## Author

Created and maintained by Bruno Persona Negrão de Andrade.
