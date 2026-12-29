import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import { checkGitInstalled, checkGitLogin, getGitRoot } from './git';

export interface PackageJson {
    name: string;
    version: string;
    scripts?: Record<string, string>;
}

/** What was found starting from the folder where the command was launched. */
export interface ProjectContext {
    /** Folder where the command was launched */
    cwd: string;
    /** Root of the Git repository, if any */
    gitRoot: string | null;
    /** Folder of the nearest valid package.json, if any */
    projectRoot: string | null;
    /** Whether Git has a user name for commits */
    hasGitUser: boolean;
}

/** Read and validate the package.json of a folder. */
export const readPackageJson = (dir: string): PackageJson => {
    const content = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    if (!content?.name || !content?.version) {
        throw new Error('package.json must have a name and a version');
    }
    return content;
};

/**
 * Find the nearest folder with a package.json, going up from startDir.
 * The search stops at the root of the Git repository, so that an unrelated
 * package.json (for example in the home folder) is never picked up. Outside
 * of a repository only startDir is checked.
 */
export const findPackageDir = (startDir: string, gitRoot: string | null): string | null => {
    let dir = path.resolve(startDir);
    while (true) {
        if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
        const parent = path.dirname(dir);
        if (!gitRoot || path.relative(gitRoot, dir) === '' || parent === dir) return null;
        dir = parent;
    }
};

const checkPackageJson = (cwd: string, gitRoot: string | null): string | null => {
    const spinner = ora(chalk.yellow('Checking for package.json...')).start();
    const dir = findPackageDir(cwd, gitRoot);
    if (!dir) {
        spinner.warn('package.json not found');
        return null;
    }
    try {
        const { name, version } = readPackageJson(dir);
        spinner.succeed(`npm project found: ${name}@${version} (${dir})`);
        return dir;
    } catch (error: any) {
        spinner.fail(`Invalid package.json in ${dir}: ${error.message}`);
        return null;
    }
};

/** Analyze the folder where the command was launched, wherever jaws-helper is installed. */
export const analyzeFolder = async (startDir: string = process.cwd()): Promise<ProjectContext> => {
    // Git reports real paths, so symlinks must be resolved before comparing them
    const cwd = fs.realpathSync.native(startDir);
    const isGitInstalled = await checkGitInstalled();
    const gitRoot = isGitInstalled ? await getGitRoot(cwd) : null;
    const hasGitUser = gitRoot ? await checkGitLogin(gitRoot) : false;
    const projectRoot = checkPackageJson(cwd, gitRoot);
    return { cwd, gitRoot, projectRoot, hasGitUser };
};
