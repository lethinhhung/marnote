const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const { marker, formatReviewComment } = require('./pr-review-comment.cjs');

const pullRequest = {
  number: 310,
  title: 'Fix folder tag search',
  html_url: 'https://github.com/lethinhhung/marnote/pull/310',
};

test('preserves a naturally formatted passing review', () => {
  const review = '## PASSED\n\nThe changes look correct. I found no actionable issues.';
  const body = formatReviewComment({ review, model: 'test/model', pullRequest });

  assert.ok(body.includes(review));
  assert.equal(marker, '<!-- marnote-opencode-pr-review -->');
  assert.match(body, /\[#310 Fix folder tag search\]/);
  assert.match(body, /_Model: `test\/model`_/);
});

test('preserves a naturally formatted failed review and findings', () => {
  const review = '### FAILED\n\n- **High**: Nested tags are missed in `tags.ts`.';
  const body = formatReviewComment({ review, model: 'test/model', pullRequest });

  assert.ok(body.includes(review));
  assert.match(body, /FAILED/);
  assert.match(body, /Nested tags are missed/);
});

test('rejects an empty review', () => {
  assert.throws(() => formatReviewComment({
    review: '  \n ',
    model: 'test/model',
    pullRequest,
  }), /empty review/);
});

test('workflow imports the marker used to update existing comments', () => {
  const workflow = fs.readFileSync(`${__dirname}/../workflows/pr-review.yml`, 'utf8');
  const maintenance = fs.readFileSync(`${__dirname}/../workflows/daily-maintenance.yml`, 'utf8');

  assert.match(workflow, /\{ marker, formatReviewComment \} = require\('\.\/\.github\/scripts\/pr-review-comment\.cjs'\)/);
  assert.match(workflow, /comment\.body\?\.includes\(marker\)/);
  assert.match(workflow, /repository_dispatch:\s+types: \[daily-maintenance-pr-review\]/);
  assert.match(workflow, /Only agent pull requests targeting develop can be reviewed/);
  assert.match(maintenance, /daily-maintenance-pr-review/);
  assert.match(maintenance, /repos\/\$GITHUB_REPOSITORY\/dispatches/);
  assert.match(maintenance, /gh api --method POST/);
});
