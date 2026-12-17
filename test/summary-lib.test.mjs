import assert from 'node:assert/strict';
import test from 'node:test';
import {
  countChecks,
  escapeMarkdown,
  renderMarkdown,
  renderText,
  shouldFail,
  stripControls,
  validateReport,
} from '../src/summary-lib.mjs';

const report = [
  {
    site: 'https://example.com',
    checks: [
      { id: 'tls', status: 'pass', message: 'Certificate is valid.' },
      { id: 'headers', status: 'warn', message: 'A header is missing.' },
      { id: 'sitemap', status: 'fail', message: 'Sitemap is unavailable.' },
      { id: 'redirect', status: 'skip', message: 'Check is not applicable.' },
    ],
  },
  {
    site: 'example.org',
    checks: [
      { id: 'tls', status: 'warn', message: 'Certificate expires soon.' },
      { id: 'robots', status: 'fail', message: 'File is unavailable.' },
    ],
  },
];

test('counts failed and warning checks across sites, excluding pass and skip', () => {
  assert.deepEqual(countChecks(report), { failures: 2, warnings: 2 });
  assert.deepEqual(countChecks([]), { failures: 0, warnings: 0 });
});

test('escapes table separators, backslashes, markup and every newline form', () => {
  assert.equal(escapeMarkdown('a|b\r\nc\rd\ne\u2028f\u2029g'), 'a\\|b<br>c<br>d<br>e<br>f<br>g');
  assert.equal(escapeMarkdown('\\|'), '\\\\\\|');
  assert.equal(escapeMarkdown('<b>&`*_[x]'), '&lt;b&gt;&amp;\\`\\*\\_\\[x\\]');
});

test('strips control characters and normalises tabs', () => {
  assert.equal(stripControls('a\u0000\u0007\u001b\u007f\u0085b\tc\r\nd'), 'ab c\nd');
  assert.equal(escapeMarkdown('a\u0000|b\n\u001bc'), 'a\\|b<br>c');
});

test('renders a table per site with each status and the totals', () => {
  const markdown = renderMarkdown(report);
  assert.ok(markdown.startsWith('# Website Health Report\n'));
  assert.ok(markdown.includes('Failures: 2 | Warnings: 2'));
  assert.equal(markdown.split('| Status | Check | Message |').length - 1, 2);
  assert.ok(markdown.includes('## https://example.com\n'));
  assert.ok(markdown.includes('## example.org\n'));
  for (const status of ['✅ pass', '⚠️ warn', '❌ fail', '⏭️ skip']) {
    assert.ok(markdown.includes(`| ${status} |`));
  }
});

test('escapes untrusted site names, ids and messages without adding table rows', () => {
  const hostile = [{
    site: 'example.com\n## injected',
    checks: [{ id: 'tls|extra', status: 'warn', message: '<img>\\|bad\r\n|row|\u0000' }],
  }];
  const markdown = renderMarkdown(hostile);
  assert.ok(markdown.includes('## example.com<br>## injected'));
  assert.ok(markdown.includes('tls\\|extra'));
  assert.ok(markdown.includes('&lt;img&gt;\\\\\\|bad<br>\\|row\\|'));
  assert.equal(markdown.split('\n').filter((line) => line.startsWith('|')).length, 3);
  assert.ok(!markdown.includes('\u0000'));
});

test('prints plain text and keeps untrusted content off workflow command lines', () => {
  const text = renderText([{ site: 'example.com\n::error::site', checks: [
    { id: 'tls', status: 'warn', message: 'Check\n::error::message\u0000' },
  ] }]);
  assert.ok(text.includes('Site: example.com / ::error::site'));
  assert.ok(text.includes('  WARN tls: Check / ::error::message'));
  assert.ok(!text.split('\n').some((line) => line.startsWith('::')));
  assert.ok(!text.includes('\u0000'));
});

test('fails on failures regardless of warning policy and optionally on warnings', () => {
  for (const failOnWarn of [false, true]) {
    assert.equal(shouldFail({ failures: 1, warnings: 0 }, failOnWarn), true);
    assert.equal(shouldFail({ failures: 0, warnings: 0 }, failOnWarn), false);
  }
  assert.equal(shouldFail({ failures: 0, warnings: 1 }, false), false);
  assert.equal(shouldFail({ failures: 0, warnings: 1 }, true), true);
});

test('accepts the documented report shape and rejects incomplete or unknown results', () => {
  assert.equal(validateReport(report), report);
  for (const invalid of [
    null, {}, [], [null], [{ site: 'example.com' }],
    [{ site: '', checks: report[0].checks }],
    [{ site: 'example.com', checks: [] }],
    [{ site: 'example.com', checks: [null] }],
    ...[
      { id: 'tls', status: 'unknown', message: 'Invalid' },
      { id: 'tls', status: 'toString', message: 'Invalid' },
      { id: 'tls', status: ['pass'], message: 'Invalid' },
      { id: 'tls', status: 'pass' },
      { id: '', status: 'pass', message: 'Invalid' },
    ].map((check) => ({ site: 'example.com', checks: [check] })).map((site) => [site]),
  ]) {
    assert.throws(() => validateReport(invalid));
  }
});
