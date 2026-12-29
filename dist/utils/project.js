"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeFolder = exports.findPackageDir = exports.readPackageJson = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const run_1 = require("./run");
/** Read and validate the package.json of a folder. */
const readPackageJson = (dir) => {
    const content = JSON.parse(fs_1.default.readFileSync(path_1.default.join(dir, 'package.json'), 'utf8'));
    if (!content?.name || !content?.version) {
        throw new Error('package.json must have a name and a version');
    }
    return content;
};
exports.readPackageJson = readPackageJson;
/**
 * Find the nearest folder with a package.json, going up from startDir.
 * The search stops at the root of the Git repository, so that an unrelated
 * package.json (for example in the home folder) is never picked up. Outside
 * of a repository only startDir is checked.
 */
const findPackageDir = (startDir, gitRoot) => {
    let dir = path_1.default.resolve(startDir);
    while (true) {
        if (fs_1.default.existsSync(path_1.default.join(dir, 'package.json')))
            return dir;
        const parent = path_1.default.dirname(dir);
        if (!gitRoot || path_1.default.relative(gitRoot, dir) === '' || parent === dir)
            return null;
        dir = parent;
    }
};
exports.findPackageDir = findPackageDir;
/** Analyze the folder where the command was launched, wherever jaws-helper is installed. */
const analyzeFolder = async (startDir = process.cwd()) => {
    // Git reports real paths, so symlinks must be resolved before comparing them
    const cwd = fs_1.default.realpathSync.native(startDir);
    const messages = [];
    const [root, user] = await Promise.all([
        (0, run_1.run)('git', ['rev-parse', '--show-toplevel'], cwd),
        (0, run_1.run)('git', ['config', '--get', 'user.name'], cwd)
    ]);
    const gitRoot = root.code === 0 && root.stdout.trim() ? path_1.default.resolve(root.stdout.replace(/\r?\n$/, '')) : null;
    const hasGitUser = gitRoot !== null && user.stdout.trim() !== '';
    if (gitRoot) {
        messages.push({ ok: true, text: `Git repository found (${gitRoot})` });
        messages.push(hasGitUser
            ? { ok: true, text: `Git user: ${user.stdout.trim()}` }
            : { ok: false, text: 'Git user not configured (run: git config --global user.name "Your Name")' });
    }
    else {
        messages.push({
            ok: false,
            text: root.code === run_1.COMMAND_NOT_FOUND ? 'Git is not installed or not found in PATH' : 'Git repository not found'
        });
    }
    let projectRoot = (0, exports.findPackageDir)(cwd, gitRoot);
    if (projectRoot) {
        try {
            const { name, version } = (0, exports.readPackageJson)(projectRoot);
            messages.push({ ok: true, text: `npm project found: ${name}@${version} (${projectRoot})` });
        }
        catch (error) {
            messages.push({ ok: false, text: `Invalid package.json in ${projectRoot}: ${error.message}` });
            projectRoot = null;
        }
    }
    else {
        messages.push({ ok: false, text: 'package.json not found' });
    }
    return { context: { cwd, gitRoot, projectRoot, hasGitUser }, messages };
};
exports.analyzeFolder = analyzeFolder;
