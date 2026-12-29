import chalk from 'chalk';
import Table from 'cli-table3';
import inquirer from 'inquirer';
import ora from 'ora';
import { ProjectContext, readPackageJson } from './project';
import { run, runInteractive } from './run';

export const runScript = async ({ projectRoot }: ProjectContext): Promise<void> => {
    const scripts = Object.entries(readPackageJson(projectRoot!).scripts ?? {});
    if (scripts.length === 0) {
        console.log(chalk.yellow('No scripts in package.json.'));
        return;
    }

    const { script } = await inquirer.prompt([
        {
            type: 'select',
            name: 'script',
            message: chalk.cyanBright('Which script do you want to run?'),
            choices: [
                ...scripts.map(([name, command]) => ({ name: `${name} ${chalk.gray(command)}`, value: name })),
                { name: chalk.red('← Back to main menu'), value: null }
            ],
            pageSize: 15
        }
    ]);
    if (script === null) return;
    if (!await runInteractive('npm', ['run', script], projectRoot!)) {
        console.error(chalk.red(`Script "${script}" failed.`));
    }
};

export interface OutdatedRow {
    name: string;
    current: string;
    wanted: string;
    latest: string;
}

/** Parse the output of npm outdated --json */
export const parseOutdated = (json: string): OutdatedRow[] => {
    const data = JSON.parse(json || '{}');
    if (data.error) throw new Error(data.error.summary || data.error.code || 'npm outdated failed');
    return Object.entries<any>(data).map(([name, value]) => {
        // npm returns a list when the same package is installed in more than one place
        const info = Array.isArray(value) ? value[0] : value;
        return { name, current: info.current ?? 'missing', wanted: info.wanted, latest: info.latest };
    });
};

export const showOutdated = async ({ projectRoot }: ProjectContext): Promise<void> => {
    const spinner = ora(chalk.yellow('Checking for updates...')).start();
    // npm outdated exits with 1 when there are updates: the output tells errors apart
    const { code, stdout, stderr } = await run('npm', ['outdated', '--json'], projectRoot!);
    let rows: OutdatedRow[];
    try {
        if (code !== 0 && !stdout.trim()) throw new Error(stderr.trim());
        rows = parseOutdated(stdout);
    } catch (error: any) {
        spinner.fail(chalk.red(`Unable to check for updates: ${error.message}`));
        return;
    }

    if (rows.length === 0) {
        spinner.succeed(chalk.green('All dependencies are up to date.'));
        return;
    }
    spinner.warn(chalk.yellow(`${rows.length} dependencies can be updated:`));
    const table = new Table({ head: ['Package', 'Current', 'Wanted', 'Latest'] });
    rows.forEach(row => table.push([row.name, row.current, row.wanted, row.latest]));
    console.log(table.toString());
};

export const securityAudit = async ({ projectRoot }: ProjectContext): Promise<void> => {
    await runInteractive('npm', ['audit'], projectRoot!);
};
