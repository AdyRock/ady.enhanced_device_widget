'use strict';

function evaluateMathExpression(expression)
{
	if (typeof expression !== 'string' || expression.length > 128)
	{
		throw new Error('Invalid math expression');
	}

	const tokens = [];
	const tokenPattern = /\s*(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|\*\*|[()+\-*/%])/y;
	let index = 0;

	while (index < expression.length)
	{
		if (/\s/.test(expression[index]))
		{
			index++;
			continue;
		}

		tokenPattern.lastIndex = index;
		const match = tokenPattern.exec(expression);
		if (!match)
		{
			throw new Error('Invalid math expression');
		}

		tokens.push(match[0].trim());
		index = tokenPattern.lastIndex;
	}

	if (tokens.length === 0 || tokens.length > 64)
	{
		throw new Error('Invalid math expression');
	}

	let position = 0;
	let parseUnary;
	let parseAdditive;

	const parsePrimary = () =>
	{
		const token = tokens[position++];
		if (token === '(')
		{
			const value = parseAdditive();
			if (tokens[position++] !== ')')
			{
				throw new Error('Invalid math expression');
			}
			return value;
		}

		if (token === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token))
		{
			throw new Error('Invalid math expression');
		}

		return Number(token);
	};

	const parsePower = () =>
	{
		const value = parsePrimary();
		if (tokens[position] === '**')
		{
			position++;
			return value ** parseUnary();
		}
		return value;
	};

	parseUnary = () =>
	{
		if (tokens[position] === '+')
		{
			position++;
			return parseUnary();
		}
		if (tokens[position] === '-')
		{
			position++;
			return -parseUnary();
		}
		return parsePower();
	};

	const parseMultiplicative = () =>
	{
		let value = parseUnary();
		while (tokens[position] === '*' || tokens[position] === '/' || tokens[position] === '%')
		{
			const operator = tokens[position++];
			const right = parseUnary();
			if (operator === '*')
			{
				value *= right;
			}
			else if (operator === '/')
			{
				value /= right;
			}
			else
			{
				value %= right;
			}
		}
		return value;
	};

	parseAdditive = () =>
	{
		let value = parseMultiplicative();
		while (tokens[position] === '+' || tokens[position] === '-')
		{
			const operator = tokens[position++];
			const right = parseMultiplicative();
			value = operator === '+' ? value + right : value - right;
		}
		return value;
	};

	const result = parseAdditive();
	if (position !== tokens.length)
	{
		throw new Error('Invalid math expression');
	}
	return result;
}

module.exports = evaluateMathExpression;
