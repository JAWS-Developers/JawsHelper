import chalk from 'chalk';
import inquirer from 'inquirer';
import { ReleaseManager } from '../prompts';
import { ProjectContext } from './project';
import { commitAll, getAheadBehind, getBranch, getChanges, getLocalBranches, push } from './git';
import { run, runInteractive } from './run';

const MAX_LISTED_FILES = 20;

export const printChanges = (changes: string[]): void => {
    changes.slice(0, MAX_LISTED_FILES).forEach(change => console.log(`  ${change}`));
    if (changes.length > MAX_LISTED_FILES) {
        console.log(chalk.gray(`  ...and ${changes.length - MAX_LISTED_FILES} more`));
    }
};

export const showStatus = async ({ gitRoot }: ProjectContext): Promise<void> => {
    const cwd = gitRoot!;
    const [branch, sync, changes, lastCommit] = await Promise.all([
        getBranch(cwd),
        getAheadBehind(cwd),
        getChanges(cwd),
        run('git', ['log', '-1', '--format=%h %s (%an, %ar)'], cwd)
    ]);

    console.log(`\nBranch: ${chalk.cyan(branch ?? 'detached HEAD')}`);
    console.log(`Remote: ${sync ? `${sync.ahead} to push, ${sync.behind} to pull (as of the last fetch)` : 'no upstream branch'}`);
    console.log(`Last commit: ${lastCommit.code === 0 ? lastCommit.stdout.trim() : 'none'}`);
    console.log(changes.length === 0 ? chalk.green('Working directory clean') : chalk.yellow(`${changes.length} changed files:`));
    printChanges(changes);
};

export const commitAndPush = async ({ gitRoot }: ProjectContext): Promise<void> => {
    const cwd = gitRoot!;
    const changes = await getChanges(cwd);

    if (changes.length === 0) {
        console.log(chalk.green('Nothing to commit.'));
        const sync = await getAheadBehind(cwd);
        if (sync?.ahead === 0) {
            console.log(chalk.green('Nothing to push.'));
            return;
        }
        if ((await ReleaseManager.confirmPush()).confirm) await push(cwd);
        return;
    }

    console.log(chalk.yellow(`\n${changes.length} files will be committed:`));
    printChanges(changes);

    const { commitMessage } = await ReleaseManager.askCommitMessage();
    if (!(await ReleaseManager.confirmPush()).confirm) return;
    if (await commitAll(cwd, commitMessage.trim())) await push(cwd);
    else console.error(chalk.red('Commit failed, nothing was pushed.'));
};

export const pull = async ({ gitRoot }: ProjectContext): Promise<void> => {
    // Fast-forward only: never creates merge commits or conflicts behind the user's back
    const pulled = await runInteractive('git', ['pull', '--ff-only'], gitRoot!);
    if (!pulled) console.error(chalk.red('Pull failed: see the Git message above.'));
};

export const switchBranch = async ({ gitRoot }: ProjectContext): Promise<void> => {
    const cwd = gitRoot!;
    const [current, branches] = await Promise.all([getBranch(cwd), getLocalBranches(cwd)]);
    const others = branches.filter(branch => branch !== current);

    const { target } = await inquirer.prompt([
        {
            type: 'select',
            name: 'target',
            message: chalk.cyanBright(`Current branch: ${current ?? 'detached HEAD'}. Switch to:`),
            choices: [
                { name: chalk.greenBright('+ Create a new branch'), value: { create: true } },
                ...others.map(branch => ({ name: branch, value: { branch } })),
                { name: chalk.red('← Back to main menu'), value: null }
            ],
            pageSize: 15
        }
    ]);
    if (!target) return;

    if (!target.create) {
        await runInteractive('git', ['switch', target.branch], cwd);
        return;
    }

    const { name } = await inquirer.prompt([
        {
            type: 'input',
            name: 'name',
            message: chalk.greenBright('New branch name:'),
            validate: async (input: string) =>
                (await run('git', ['check-ref-format', '--branch', input.trim()], cwd)).code === 0 || 'Invalid branch name'
        }
    ]);
    await runInteractive('git', ['switch', '-c', name.trim()], cwd);
};
