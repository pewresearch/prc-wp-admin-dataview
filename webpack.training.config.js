const path = require('path');
const config = require('../../webpack.config');

module.exports = {
	...config,
	entry: {
		index: path.resolve(__dirname, 'src/training/index.jsx'),
	},
	output: {
		...config.output,
		path: path.resolve(__dirname, 'build/training'),
		library: undefined,
	},
};
