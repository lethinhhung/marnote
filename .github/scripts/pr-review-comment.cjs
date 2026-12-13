function formatReviewComment({ review, model, pullRequest }) {
  const [statusLine, assessmentLine, separator, ...detailLines] = review.trim().split(/\r?\n/);
  const status = statusLine?.match(/^Review status: (PASS|FAIL)$/)?.[1];
  const assessment = assessmentLine?.match(/^Review assessment: (.+)$/)?.[1];
  const details = detailLines.join('\n').trim();
  const noFindings = details === 'No actionable findings.';

  if (!status || !assessment || separator !== '' || !details || (status === 'PASS') !== noFindings) {
    throw new Error('The model returned an invalid review format or an inconsistent review status');
  }

  const result = status === 'PASS' ? 'PASSED' : 'FAILED';
  return [
    '<!-- marnote-opencode-pr-review -->',
    `## PR review: ${result}`,
    '',
    `**PR:** [#${pullRequest.number} ${pullRequest.title}](${pullRequest.html_url})`,
    '',
    `**Review assessment:** ${assessment}`,
    '',
    `**Findings:**\n${details}`,
    '',
    `_Model: \`${model}\`_`,
  ].join('\n');
}

module.exports = formatReviewComment;
