const statuses = {
  pass: '✅',
  warn: '⚠️',
  fail: '❌',
  skip: '⏭️',
};

export function stripControls(value) {
  return String(value)
    .replace(/\r\n?|\u2028|\u2029/g, '\n')
    .replace(/\t/g, ' ')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, '');
}

export function escapeMarkdown(value) {
  return stripControls(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\\/g, '\\\\')
    .replace(/([|`*_[\]])/g, '\\$1')
    .replace(/\n/g, '<br>');
}

export function validateReport(report) {
  if (!Array.isArray(report) || report.length === 0) {
    throw new Error('The report must be a non-empty array of sites.');
  }
  for (const site of report) {
    if (!site || typeof site.site !== 'string' || !site.site.trim()
      || !Array.isArray(site.checks) || site.checks.length === 0) {
      throw new Error('Each report site must have a name and a non-empty checks array.');
    }
    for (const check of site.checks) {
      if (!check || typeof check.id !== 'string' || !check.id.trim()
        || typeof check.message !== 'string'
        || typeof check.status !== 'string'
        || !Object.hasOwn(statuses, check.status)) {
        throw new Error('Each check must have an id, a known status and a message.');
      }
    }
  }
  return report;
}

export function countChecks(report) {
  let failures = 0;
  let warnings = 0;
  for (const site of report) {
    for (const check of site.checks) {
      if (check.status === 'fail') failures += 1;
      if (check.status === 'warn') warnings += 1;
    }
  }
  return { failures, warnings };
}

export function renderMarkdown(report) {
  const { failures, warnings } = countChecks(report);
  const lines = ['# Website Health Report', '', `Failures: ${failures} | Warnings: ${warnings}`, ''];
  for (const site of report) {
    lines.push(`## ${escapeMarkdown(site.site)}`, '', '| Status | Check | Message |', '| --- | --- | --- |');
    for (const check of site.checks) {
      lines.push(`| ${statuses[check.status]} ${check.status} | ${escapeMarkdown(check.id)} | ${escapeMarkdown(check.message)} |`);
    }
    lines.push('');
  }
  return lines.join('\n') + '\n';
}

export function renderText(report) {
  const { failures, warnings } = countChecks(report);
  const singleLine = (value) => stripControls(value).replace(/\n/g, ' / ');
  const lines = ['Website Health Report', `Failures: ${failures} | Warnings: ${warnings}`];
  for (const site of report) {
    lines.push('', `Site: ${singleLine(site.site)}`);
    for (const check of site.checks) {
      lines.push(`  ${check.status.toUpperCase()} ${singleLine(check.id)}: ${singleLine(check.message)}`);
    }
  }
  return lines.join('\n') + '\n';
}

export function shouldFail({ failures, warnings }, failOnWarn) {
  return failures > 0 || (failOnWarn && warnings > 0);
}
