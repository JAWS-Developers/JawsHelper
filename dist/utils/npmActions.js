"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.securityAudit = exports.showOutdated = exports.parseOutdated = exports.runScript = void 0;
const chalk_1 = __importDefault(require("chalk"));
const cli_table3_1 = __importDefault(require("cli-table3"));
const inquirer_1 = __importDefault(require("inquirer"));
const ora_1 = __importDefault(require("ora"));
const project_1 = require("./project");
const run_1 = require("./run");
const runScript = async ({ projectRoot }) => {
    const scripts = Object.entries((0, project_1.readPackageJson)(projectRoot).scripts ?? {});
    if (scripts.length === 0) {
        console.log(chalk_1.default.yellow('No scripts in package.json.'));
        return;
    }
    const { script } = await inquirer_1.default.prompt([
        {
            type: 'select',
            name: 'script',
            message: chalk_1.default.cyanBright('Which script do you want to run?'),
            choices: [
                ...scripts.map(([name, command]) => ({ name: `${name} ${chalk_1.default.gray(command)}`, value: name })),
                { name: chalk_1.default.red('← Back to main menu'), value: null }
            ],
            pageSize: 15
        }
    ]);
    if (script === null)
        return;
    if (!await (0, run_1.runInteractive)('npm', ['run', script], projectRoot)) {
        console.error(chalk_1.default.red(`Script "${script}" failed.`));
    }
};
exports.runScript = runScript;
/** Parse the output of npm outdated --json */
const parseOutdated = (json) => {
    const data = JSON.parse(json || '{}');
    if (data.error)
        throw new Error(data.error.summary || data.error.code || 'npm outdated failed');
    return Object.entries(data).map(([name, value]) => {
        // npm returns a list when the same package is installed in more than one place
        const info = Array.isArray(value) ? value[0] : value;
        return { name, current: info.current ?? 'missing', wanted: info.wanted, latest: info.latest };
    });
};
exports.parseOutdated = parseOutdated;
const showOutdated = async ({ projectRoot }) => {
    const spinner = (0, ora_1.default)(chalk_1.default.yellow('Checking for updates...')).start();
    // npm outdated exits with 1 when there are updates: the output tells errors apart
    const { code, stdout, stderr } = await (0, run_1.run)('npm', ['outdated', '--json'], projectRoot);
    let rows;
    try {
        if (code !== 0 && !stdout.trim())
            throw new Error(stderr.trim());
        rows = (0, exports.parseOutdated)(stdout);
    }
    catch (error) {
        spinner.fail(chalk_1.default.red(`Unable to check for updates: ${error.message}`));
        return;
    }
    if (rows.length === 0) {
        spinner.succeed(chalk_1.default.green('All dependencies are up to date.'));
        return;
    }
    spinner.warn(chalk_1.default.yellow(`${rows.length} dependencies can be updated:`));
    const table = new cli_table3_1.default({ head: ['Package', 'Current', 'Wanted', 'Latest'] });
    rows.forEach(row => table.push([row.name, row.current, row.wanted, row.latest]));
    console.log(table.toString());
};
exports.showOutdated = showOutdated;
const securityAudit = async ({ projectRoot }) => {
    await (0, run_1.runInteractive)('npm', ['audit'], projectRoot);
};
exports.securityAudit = securityAudit;
