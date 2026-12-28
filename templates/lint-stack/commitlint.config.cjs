// Node 24 supports complete emoji sequences, including modifiers and joined glyphs.
const headerPattern = /^(?:\p{RGI_Emoji}|:[a-z0-9_+\-]+:) +([a-z]+)(?:\(([^\(\)\r\n]+)\))?!?: +(\S.*)$/v;
const generated = (message) =>
  /^(?:Merge (?:branch |branches |pull request |tag |remote-tracking branch |.+ into )|(?:Revert|Reapply) |(?:amend|fixup|squash)! )/.test(
    message,
  );

/** @type {import('@commitlint/types').UserConfig} */
module.exports = {
  extends: ['@commitlint/config-conventional'],
  defaultIgnores: false,
  ignores: [generated],
  parserPreset: {
    name: 'emoji-conventional',
    parserOpts: {
      headerPattern,
      headerCorrespondence: ['type', 'scope', 'subject'],
    },
  },
  rules: {
    'subject-empty': [2, 'never'],
    'type-empty': [2, 'never'],
    'subject-case': [0],
    'header-max-length': [2, 'always', 100],
  },
};
