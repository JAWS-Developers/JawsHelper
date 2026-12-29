"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeFolder = exports.findPackageDir = exports.readPackageJson = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const ora_1 = __importDefault(require("ora"));
const git_1 = require("./git");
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
const checkPackageJson = (cwd, gitRoot) => {
    const spinner = (0, ora_1.default)(chalk_1.default.yellow('Checking for package.json...')).start();
    const dir = (0, exports.findPackageDir)(cwd, gitRoot);
    if (!dir) {
        spinner.warn('package.json not found');
        return null;
    }
    try {
        const { name, version } = (0, exports.readPackageJson)(dir);
        spinner.succeed(`npm project found: ${name}@${version} (${dir})`);
        return dir;
    }
    catch (error) {
        spinner.fail(`Invalid package.json in ${dir}: ${error.message}`);
        return null;
    }
};
/** Analyze the folder where the command was launched, wherever jaws-helper is installed. */
const analyzeFolder = async (startDir = process.cwd()) => {
    // Git reports real paths, so symlinks must be resolved before comparing them
    const cwd = fs_1.default.realpathSync.native(startDir);
    const isGitInstalled = await (0, git_1.checkGitInstalled)();
    const gitRoot = isGitInstalled ? await (0, git_1.getGitRoot)(cwd) : null;
    const hasGitUser = gitRoot ? await (0, git_1.checkGitLogin)(gitRoot) : false;
    const projectRoot = checkPackageJson(cwd, gitRoot);
    return { cwd, gitRoot, projectRoot, hasGitUser };
};
exports.analyzeFolder = analyzeFolder;
