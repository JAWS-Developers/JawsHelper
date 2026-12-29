import { execFile, spawn } from 'child_process';

export interface RunResult {
    code: number;
    stdout: string;
    stderr: string;
}

/** Exit code reported when the command does not exist, as shells do */
export const COMMAND_NOT_FOUND = 127;

const isWindows = process.platform === 'win32';

/**
 * On Windows npm is a .cmd file, which Node can only start through a shell.
 * The shell would interpret special characters, so only plain arguments are accepted there.
 */
const needsShell = (command: string, args: string[]): boolean => {
    if (!isWindows || command !== 'npm') return false;
    const unsafe = args.find(arg => !/^[\w.:@/+-]+$/.test(arg));
    if (unsafe !== undefined) throw new Error(`Unsupported characters in npm argument: ${unsafe}`);
    return true;
};

/** Run a command and collect its output. Never rejects because of a non-zero exit code. */
export const run = (command: string, args: string[], cwd: string = process.cwd()): Promise<RunResult> =>
    new Promise((resolve) => {
        execFile(
            command,
            args,
            { cwd, shell: needsShell(command, args), maxBuffer: 64 * 1024 * 1024 },
            (error, stdout, stderr) => {
                const code = !error ? 0 : typeof error.code === 'number' ? error.code
                    : (error as NodeJS.ErrnoException).code === 'ENOENT' ? COMMAND_NOT_FOUND : 1;
                resolve({ code, stdout, stderr: stderr || (error ? error.message : '') });
            }
        );
    });

/**
 * Run a command attached to the terminal, so that it can ask for credentials
 * or passphrases and print its own output. Resolves to true on success.
 */
export const runInteractive = (command: string, args: string[], cwd: string = process.cwd()): Promise<boolean> =>
    new Promise((resolve) => {
        const child = spawn(command, args, { cwd, stdio: 'inherit', shell: needsShell(command, args) });
        child.on('error', (error) => {
            console.error(error.message);
            resolve(false);
        });
        child.on('close', (code) => resolve(code === 0));
    });
