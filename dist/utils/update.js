"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateCheck = exports.fetchLatest = exports.isNewer = void 0;
const fs_1 = __importDefault(require("fs"));
const https_1 = __importDefault(require("https"));
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const TAGS_URL = 'https://registry.npmjs.org/-/package/jaws-helper/dist-tags';
const TIMEOUT_MS = 5000;
/** Compare two x.y.z versions. Anything else, prereleases included, is never newer. */
const isNewer = (candidate, current) => {
    const match = typeof candidate === 'string' && /^(\d+)\.(\d+)\.(\d+)$/.exec(candidate);
    const installed = /^(\d+)\.(\d+)\.(\d+)/.exec(current);
    if (!match || !installed)
        return false;
    for (let i = 1; i <= 3; i++) {
        const difference = Number(match[i]) - Number(installed[i]);
        if (difference !== 0)
            return difference > 0;
    }
    return false;
};
exports.isNewer = isNewer;
/** Ask npm for the latest version. Resolves to null when offline or on any error. */
const fetchLatest = () => new Promise((resolve) => {
    const request = https_1.default.get(TAGS_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) }, (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', chunk => { body += chunk; });
        response.on('error', () => resolve(null));
        response.on('end', () => {
            try {
                resolve(JSON.parse(body).latest ?? null);
            }
            catch {
                resolve(null);
            }
        });
    });
    request.on('error', () => resolve(null));
});
exports.fetchLatest = fetchLatest;
/**
 * Looks for a new version without ever delaying the menu: the answer of the
 * previous launch is available at once, the one from npm arrives in the background.
 */
class UpdateCheck {
    current;
    cacheFile;
    /** Newer version not yet shown to the user, if any */
    pending = null;
    notified = null;
    /** Resolves when npm has answered, or failed to */
    done;
    constructor(current, fetch = exports.fetchLatest, cacheFile = path_1.default.join(os_1.default.homedir(), '.jaws-helper', 'latest-version')) {
        this.current = current;
        this.cacheFile = cacheFile;
        if (process.env.NO_UPDATE_NOTIFIER || process.env.CI) {
            this.done = Promise.resolve();
            return;
        }
        let cached = null;
        try {
            cached = fs_1.default.readFileSync(cacheFile, 'utf8').trim();
        }
        catch {
            // First launch
        }
        this.found(cached);
        this.done = fetch().then((latest) => {
            if (!latest || latest === cached)
                return;
            this.found(latest);
            try {
                fs_1.default.mkdirSync(path_1.default.dirname(this.cacheFile), { recursive: true });
                fs_1.default.writeFileSync(this.cacheFile, latest);
            }
            catch {
                // The cache is only an optimization
            }
        });
    }
    found(version) {
        this.pending = (0, exports.isNewer)(version, this.current) && version !== this.notified ? version : null;
    }
    hasNews() {
        return this.pending !== null;
    }
    /** Text to show, only once for each new version */
    takeNotice() {
        if (!this.pending)
            return null;
        this.notified = this.pending;
        this.pending = null;
        return `New version available: ${this.current} → ${this.notified}\n` +
            '  Global install:  npm install --global jaws-helper@latest\n' +
            '  Project install: npm install --save-dev jaws-helper@latest';
    }
}
exports.UpdateCheck = UpdateCheck;
