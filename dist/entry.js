#!/usr/bin/env node
"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Keep this file light: anything imported here slows down every launch
const module_1 = require("module");
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const { version } = require("../package.json");
const args = process.argv.slice(2);
const main = async () => {
    if (args.includes("--version") || args.includes("-v")) {
        console.log(version);
        return;
    }
    if (args.includes("--help") || args.includes("-h")) {
        console.log(`JAWS Helper v${version}

Usage: jaws-helper [option]

Run it inside a Git repository or an npm project: it works on the current folder,
whether it is installed globally or in the project.

Options:
  -h, --help     Show this help message
  -v, --version  Show the installed version

Environment:
  NO_UPDATE_NOTIFIER=1  Do not check for new versions`);
        return;
    }
    // Reuse the compiled code of the previous launches
    (0, module_1.enableCompileCache)(path_1.default.join(os_1.default.homedir(), ".jaws-helper", "compile-cache"));
    // Git and npm answer in the background while the menu is being loaded
    const { UpdateCheck } = await Promise.resolve().then(() => __importStar(require("./utils/update")));
    const update = new UpdateCheck(version);
    const { analyzeFolder } = await Promise.resolve().then(() => __importStar(require("./utils/project")));
    const analysis = analyzeFolder();
    const { startMenu } = await Promise.resolve().then(() => __importStar(require("./menu")));
    await startMenu(version, await analysis, update);
    // Do not wait for a slow update check
    process.exit(0);
};
main().catch((error) => {
    if (error?.name === "ExitPromptError") {
        console.log("Process stopped by user");
        process.exit(0);
    }
    console.error(error);
    process.exit(1);
});
