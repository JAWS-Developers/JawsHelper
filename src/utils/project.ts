import fs from 'fs';
import path from 'path';
import { COMMAND_NOT_FOUND, run } from './run';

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

export interface FolderAnalysis {
    context: ProjectContext;
    /** What to tell the user about the folder */
    messages: { ok: boolean; text: string }[];
}

/** Analyze the folder where the command was launched, wherever jaws-helper is installed. */
export const analyzeFolder = async (startDir: string = process.cwd()): Promise<FolderAnalysis> => {
    // Git reports real paths, so symlinks must be resolved before comparing them
    const cwd = fs.realpathSync.native(startDir);
    const messages: FolderAnalysis['messages'] = [];
    const [root, user] = await Promise.all([
        run('git', ['rev-parse', '--show-toplevel'], cwd),
        run('git', ['config', '--get', 'user.name'], cwd)
    ]);

    const gitRoot = root.code === 0 && root.stdout.trim() ? path.resolve(root.stdout.replace(/\r?\n$/, '')) : null;
    const hasGitUser = gitRoot !== null && user.stdout.trim() !== '';
    if (gitRoot) {
        messages.push({ ok: true, text: `Git repository found (${gitRoot})` });
        messages.push(hasGitUser
            ? { ok: true, text: `Git user: ${user.stdout.trim()}` }
            : { ok: false, text: 'Git user not configured (run: git config --global user.name "Your Name")' });
    } else {
        messages.push({
            ok: false,
            text: root.code === COMMAND_NOT_FOUND ? 'Git is not installed or not found in PATH' : 'Git repository not found'
        });
    }

    let projectRoot = findPackageDir(cwd, gitRoot);
    if (projectRoot) {
        try {
            const { name, version } = readPackageJson(projectRoot);
            messages.push({ ok: true, text: `npm project found: ${name}@${version} (${projectRoot})` });
        } catch (error: any) {
            messages.push({ ok: false, text: `Invalid package.json in ${projectRoot}: ${error.message}` });
            projectRoot = null;
        }
    } else {
        messages.push({ ok: false, text: 'package.json not found' });
    }

    return { context: { cwd, gitRoot, projectRoot, hasGitUser }, messages };
};
