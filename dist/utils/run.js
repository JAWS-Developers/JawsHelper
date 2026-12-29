"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.runInteractive = exports.run = exports.COMMAND_NOT_FOUND = void 0;
const child_process_1 = require("child_process");
/** Exit code reported when the command does not exist, as shells do */
exports.COMMAND_NOT_FOUND = 127;
const isWindows = process.platform === 'win32';
/**
 * On Windows npm is a .cmd file, which Node can only start through a shell.
 * The shell would interpret special characters, so only plain arguments are accepted there.
 */
const needsShell = (command, args) => {
    if (!isWindows || command !== 'npm')
        return false;
    const unsafe = args.find(arg => !/^[\w.:@/+-]+$/.test(arg));
    if (unsafe !== undefined)
        throw new Error(`Unsupported characters in npm argument: ${unsafe}`);
    return true;
};
/** Run a command and collect its output. Never rejects because of a non-zero exit code. */
const run = (command, args, cwd = process.cwd()) => new Promise((resolve) => {
    (0, child_process_1.execFile)(command, args, { cwd, shell: needsShell(command, args), maxBuffer: 64 * 1024 * 1024 }, (error, stdout, stderr) => {
        const code = !error ? 0 : typeof error.code === 'number' ? error.code
            : error.code === 'ENOENT' ? exports.COMMAND_NOT_FOUND : 1;
        resolve({ code, stdout, stderr: stderr || (error ? error.message : '') });
    });
});
exports.run = run;
/**
 * Run a command attached to the terminal, so that it can ask for credentials
 * or passphrases and print its own output. Resolves to true on success.
 */
const runInteractive = (command, args, cwd = process.cwd()) => new Promise((resolve) => {
    const child = (0, child_process_1.spawn)(command, args, { cwd, stdio: 'inherit', shell: needsShell(command, args) });
    child.on('error', (error) => {
        console.error(error.message);
        resolve(false);
    });
    child.on('close', (code) => resolve(code === 0));
});
exports.runInteractive = runInteractive;
