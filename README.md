# DawnGuard Lab

Pre-event experiment built with Codex. This is not an official Night Shift entry.

Open index.html for the offline JSON cleanup exercise. The site also reads reports from the separate Node worker. All browser inputs stay local.

## Worker

Use Node 24 and npm. Run npm ci --ignore-scripts and npm test. Run node agent.js --stop-after-scout then node agent.js to resume. Import the resulting runs/*.json in the dashboard. Run only one instance per directory. Archive the JSON outside runs to start over with the same configuration.

The scheduler invokes Omega SDK tools directly. Scout checks syntax, optionally queries SonarCloud for up to 100 open code smells and the project's latest gate. Verifier runs local tests. There is no autonomous model team or automatic merging. A remote gate does not attest to local edits.

## Optional integrations

Set environment variables in your terminal. SONAR_PROJECT_KEY selects a SonarCloud project. SONAR_TOKEN is optional for public reads. Never commit credentials. Import this repository into SonarQube Cloud for automatic analysis before expecting results.

With the Tirion CLI installed and a model configured, run node agent.js --tirion in a disposable checkout to request a review. It runs with your current permissions and may incur model costs. Review its output manually. This integration has not been verified live.

Set WATCH_HOURS to 7 for periodic checks every 15 minutes. This option repeats enabled model calls. Logs are local and must be reviewed before sharing. Elapsed time alone is not evidence of continuous operation.

Publish index.html on any static host. GitHub Pages can serve main from the root. The Node worker runs separately on a persistent machine.
