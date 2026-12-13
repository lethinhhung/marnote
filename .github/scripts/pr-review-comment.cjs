function formatReviewComment({ review, model, pullRequest }) {
  const content = review.trim();
  if (!content) throw new Error('The model returned an empty review');

  return [
    '<!-- marnote-opencode-pr-review -->',
    content,
    '',
    '---',
    `PR: [#${pullRequest.number} ${pullRequest.title}](${pullRequest.html_url})`,
    `_Model: \`${model}\`_`,
  ].join('\n');
}

module.exports = formatReviewComment;
