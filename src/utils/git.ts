import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { run, runInteractive } from './run';

/** Check if Git is installed */
export const checkGitInstalled = async (): Promise<boolean> => {
    const spinner = ora(chalk.yellow('Checking if Git is installed...')).start();
    const { code } = await run('git', ['--version']);
    if (code === 0) spinner.succeed('Git is installed');
    else spinner.fail('Git is not installed or not found in PATH');
    return code === 0;
};

/** Check if Git has a user name, needed to create commits */
export const checkGitLogin = async (cwd: string): Promise<boolean> => {
    const spinner = ora(chalk.yellow('Checking the Git user...')).start();
    const { stdout } = await run('git', ['config', '--get', 'user.name'], cwd);
    const name = stdout.trim();
    if (name) spinner.succeed(`Git user: ${name}`);
    else spinner.fail('Git user not configured (run: git config --global user.name "Your Name")');
    return name !== '';
};

/** Get the root of the Git repository that contains cwd */
export const getGitRoot = async (cwd: string): Promise<string | null> => {
    const spinner = ora(chalk.yellow('Checking for Git repository...')).start();
    const { code, stdout } = await run('git', ['rev-parse', '--show-toplevel'], cwd);
    const root = stdout.replace(/\r?\n$/, '');
    if (code !== 0 || !root) {
        spinner.warn('Git repository not found');
        return null;
    }
    spinner.succeed(`Git repository found (${root})`);
    return path.resolve(root);
};

/** Current branch, or null when HEAD is detached */
export const getBranch = async (cwd: string): Promise<string | null> => {
    const { code, stdout } = await run('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], cwd);
    return code === 0 ? stdout.trim() : null;
};

export const getLocalBranches = async (cwd: string): Promise<string[]> => {
    const { stdout } = await run('git', ['for-each-ref', '--format=%(refname:short)', 'refs/heads'], cwd);
    return stdout.split('\n').map(line => line.trim()).filter(Boolean);
};

/** Changed files below cwd, in the short format of git status */
export const getChanges = async (cwd: string): Promise<string[]> => {
    const { code, stdout, stderr } = await run(
        'git', ['-c', 'core.quotePath=false', 'status', '--porcelain', '--untracked-files=all', '--', '.'], cwd
    );
    if (code !== 0) throw new Error(`Unable to read the Git status: ${stderr.trim()}`);
    return stdout.split('\n').filter(Boolean);
};

/** Commits to push and to pull, or null when the branch has no upstream */
export const getAheadBehind = async (cwd: string): Promise<{ ahead: number; behind: number } | null> => {
    const { code, stdout } = await run('git', ['rev-list', '--left-right', '--count', '@{upstream}...HEAD'], cwd);
    if (code !== 0) return null;
    const [behind, ahead] = stdout.trim().split(/\s+/).map(Number);
    return { ahead, behind };
};

/**
 * Commit every change below cwd. Files staged elsewhere in the repository are left alone.
 * At the root no path is given, because Git refuses it while concluding a merge.
 */
export const commitAll = async (cwd: string, message: string): Promise<boolean> => {
    if (!await runInteractive('git', ['add', '-A', '--', '.'], cwd)) return false;
    const prefix = (await run('git', ['rev-parse', '--show-prefix'], cwd)).stdout.trim();
    return runInteractive('git', ['commit', '-m', message, ...(prefix ? ['--', '.'] : [])], cwd);
};

/** Push the current branch, setting the upstream the first time */
export const push = async (cwd: string): Promise<boolean> => {
    const branch = await getBranch(cwd);
    if (!branch) {
        console.error(chalk.red('You are not on a branch (detached HEAD): switch to a branch before pushing.'));
        return false;
    }

    const args = ['push'];
    const upstream = await run('git', ['config', '--get', `branch.${branch}.merge`], cwd);
    if (upstream.code !== 0) {
        const remotes = (await run('git', ['remote'], cwd)).stdout.split('\n').map(r => r.trim()).filter(Boolean);
        const remote = remotes.includes('origin') ? 'origin' : remotes[0];
        if (!remote) {
            console.error(chalk.red('No remote configured (run: git remote add origin <url>).'));
            return false;
        }
        args.push('--set-upstream', remote, branch);
    }

    const pushed = await runInteractive('git', args, cwd);
    if (pushed) console.log(chalk.green('✔ Changes pushed successfully'));
    else console.error(chalk.red('Push failed. If the remote has new commits, use "Git pull" and try again.'));
    return pushed;
};
