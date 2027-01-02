// A rule of our own for oxlint, turned on in .oxlintrc.json for the files that decide a town: arithmetic that each browser may
// round in its own way is refused there. What is allowed is listed, rather than what is not, so nothing new slips through.
const EXACT = new Set(
  'abs ceil clz32 floor fround imul max min random round sign sqrt trunc E LN10 LN2 LOG10E LOG2E PI SQRT1_2 SQRT2'.split(
    ' ',
  ),
);
const SAY = 'Each browser may round this in its own way, and a link would open another town. Use src/shared/exact.ts.';

const same = {
  create: (context) => ({
    Identifier(node) {
      if (node.name !== 'Math') return;
      const { parent } = node;
      // another thing's property that happens to be called Math
      if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) return;
      const name = parent.type === 'MemberExpression' && parent.object === node && (parent.property.name ?? '');
      if (!name || parent.computed || !EXACT.has(name)) context.report({ node: parent, message: SAY });
    },
    BinaryExpression(node) {
      if (node.operator === '**') context.report({ node, message: SAY });
    },
    AssignmentExpression(node) {
      if (node.operator === '**=') context.report({ node, message: SAY });
    },
  }),
};

export default { meta: { name: 'town' }, rules: { same } };
