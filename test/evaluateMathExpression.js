'use strict';

const assert = require('assert');
const evaluateMathExpression = require('../lib/evaluateMathExpression');

assert.strictEqual(evaluateMathExpression('255 * 256 + 255'), 65535);
assert.strictEqual(evaluateMathExpression('-(2 + 3) ** 2'), -25);
assert.strictEqual(evaluateMathExpression('2 ** 3 ** 2'), 512);
assert.strictEqual(evaluateMathExpression('1e2 / 4'), 25);

for (const expression of ['1;globalThis.pwned=1', 'process.exit()', '', '1 + '.repeat(40)])
{
	assert.throws(() => evaluateMathExpression(expression), /Invalid math expression/);
}
