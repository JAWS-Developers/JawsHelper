import fs from 'fs';
import https from 'https';
import os from 'os';
import path from 'path';

const TAGS_URL = 'https://registry.npmjs.org/-/package/jaws-helper/dist-tags';
const TIMEOUT_MS = 5000;

/** Compare two x.y.z versions. Anything else, prereleases included, is never newer. */
export const isNewer = (candidate: unknown, current: string): candidate is string => {
    const match = typeof candidate === 'string' && /^(\d+)\.(\d+)\.(\d+)$/.exec(candidate);
    const installed = /^(\d+)\.(\d+)\.(\d+)/.exec(current);
    if (!match || !installed) return false;
    for (let i = 1; i <= 3; i++) {
        const difference = Number(match[i]) - Number(installed[i]);
        if (difference !== 0) return difference > 0;
    }
    return false;
};

/** Ask npm for the latest version. Resolves to null when offline or on any error. */
export const fetchLatest = (): Promise<string | null> =>
    new Promise((resolve) => {
        const request = https.get(TAGS_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) }, (response) => {
            let body = '';
            response.setEncoding('utf8');
            response.on('data', chunk => { body += chunk; });
            response.on('error', () => resolve(null));
            response.on('end', () => {
                try {
                    resolve(JSON.parse(body).latest ?? null);
                } catch {
                    resolve(null);
                }
            });
        });
        request.on('error', () => resolve(null));
    });

/**
 * Looks for a new version without ever delaying the menu: the answer of the
 * previous launch is available at once, the one from npm arrives in the background.
 */
export class UpdateCheck {
    /** Newer version not yet shown to the user, if any */
    private pending: string | null = null;
    private notified: string | null = null;
    /** Resolves when npm has answered, or failed to */
    readonly done: Promise<void>;

    constructor(
        private readonly current: string,
        fetch: () => Promise<string | null> = fetchLatest,
        private readonly cacheFile = path.join(os.homedir(), '.jaws-helper', 'latest-version')
    ) {
        if (process.env.NO_UPDATE_NOTIFIER || process.env.CI) {
            this.done = Promise.resolve();
            return;
        }
        let cached: string | null = null;
        try {
            cached = fs.readFileSync(cacheFile, 'utf8').trim();
        } catch {
            // First launch
        }
        this.found(cached);
        this.done = fetch().then((latest) => {
            if (!latest || latest === cached) return;
            this.found(latest);
            try {
                fs.mkdirSync(path.dirname(this.cacheFile), { recursive: true });
                fs.writeFileSync(this.cacheFile, latest);
            } catch {
                // The cache is only an optimization
            }
        });
    }

    private found(version: string | null): void {
        this.pending = isNewer(version, this.current) && version !== this.notified ? version : null;
    }

    hasNews(): boolean {
        return this.pending !== null;
    }

    /** Text to show, only once for each new version */
    takeNotice(): string | null {
        if (!this.pending) return null;
        this.notified = this.pending;
        this.pending = null;
        return `New version available: ${this.current} → ${this.notified}\n` +
            '  Global install:  npm install --global jaws-helper@latest\n' +
            '  Project install: npm install --save-dev jaws-helper@latest';
    }
}
