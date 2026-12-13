const assert = require('node:assert/strict');
const test = require('node:test');
const formatReviewComment = require('./pr-review-comment.cjs');

const pullRequest = {
  number: 310,
  title: 'Fix folder tag search',
  html_url: 'https://github.com/lethinhhung/marnote/pull/310',
};

test('formats a passing review with its assessment', () => {
  const body = formatReviewComment({
    review: 'Review status: PASS\nReview assessment: The changes are consistent, with no actionable issues found.\n\nNo actionable findings.',
    model: 'test/model',
    pullRequest,
  });

  assert.match(body, /## PR review: PASSED/);
  assert.match(body, /\[#310 Fix folder tag search\]/);
  assert.match(body, /\*\*Review assessment:\*\* The changes are consistent, with no actionable issues found\./);
});

test('formats a failed review with findings', () => {
  const body = formatReviewComment({
    review: 'Review status: FAIL\nReview assessment: Nested tags are not handled correctly.\n\n- **High**: Search misses nested tags.',
    model: 'test/model',
    pullRequest,
  });

  assert.match(body, /## PR review: FAILED/);
  assert.match(body, /Search misses nested tags/);
});

test('rejects status that conflicts with the findings', () => {
  assert.throws(() => formatReviewComment({
    review: 'Review status: PASS\nReview assessment: The changes are safe.\n\n- **High**: Search fails.',
    model: 'test/model',
    pullRequest,
  }), /inconsistent review status/);
});
