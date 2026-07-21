module.exports = {
  extends: ['stylelint-config-standard-scss', 'stylelint-config-recommended-vue/scss'],
  overrides: [
    {
      files: ['**/*.{vue,html}'],
      customSyntax: 'postcss-html'
    }
  ],
  rules: {
    'unit-no-unknown': [true, { ignoreUnits: ['rpx'] }],
    'scss/load-partial-extension': null,
    'color-function-alias-notation': null,
    'color-function-notation': null,
    'alpha-value-notation': null,
    'declaration-block-no-redundant-longhand-properties': null,
    'selector-class-pattern': null,
    'no-descending-specificity': null,
    // uni-app 页面级样式选择器
    'selector-type-no-unknown': [true, { ignoreTypes: ['page'] }],
    // 动画名沿用业务语义 camelCase
    'keyframes-name-pattern': null,
    // iconfont 自定义字体族
    'font-family-name-quotes': null,
    'font-family-no-missing-generic-family-keyword': null,
    'no-invalid-position-declaration': null
  }
}
