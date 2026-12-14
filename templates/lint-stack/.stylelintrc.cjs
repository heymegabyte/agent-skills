module.exports = {
  extends: [
    'stylelint-config-standard',
    'stylelint-config-recommended',
    'stylelint-config-clean-order',
  ],
  rules: {
    'no-descending-specificity': null,
    'selector-class-pattern': null,
  },
};
