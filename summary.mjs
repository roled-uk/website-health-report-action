import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  countChecks,
  renderMarkdown,
  renderText,
  shouldFail,
  stripControls,
  validateReport,
} from './src/summary-lib.mjs';

try {
  const failOnWarn = process.env.HEALTH_FAIL_ON_WARN;
  if (failOnWarn !== 'true' && failOnWarn !== 'false') {
    throw new Error('The fail-on-warn input must be true or false.');
  }
  const reportPath = join(process.env.RUNNER_TEMP, 'website-health-report.json');
  const report = validateReport(JSON.parse(readFileSync(reportPath, 'utf8')));
  const counts = countChecks(report);

  appendFileSync(process.env.GITHUB_STEP_SUMMARY, renderMarkdown(report));
  process.stdout.write(renderText(report));
  appendFileSync(process.env.GITHUB_OUTPUT,
    `failures=${counts.failures}\nwarnings=${counts.warnings}\nreport-path=${reportPath}\n`);

  const cliExit = process.env.HEALTH_CLI_EXIT_CODE;
  if (cliExit !== '0' && !(cliExit === '1' && counts.failures > 0)) {
    throw new Error('The CLI did not complete successfully; inspect the check step log.');
  }
  process.exitCode = shouldFail(counts, failOnWarn === 'true') ? 1 : 0;
} catch (error) {
  const message = stripControls(error.message).replace(/\n/g, ' ');
  process.stderr.write(`Website Health Report error: ${message}\n`);
  process.exitCode = 1;
}
