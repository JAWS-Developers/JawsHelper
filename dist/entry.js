#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = require("./inquirer");
const project_1 = require("./utils/project");
const helper_1 = require("./utils/helper");
const { version } = require("../package.json");
const args = process.argv.slice(2);
if (args.includes("--version") || args.includes("-v")) {
    console.log(version);
    process.exit(0);
}
if (args.includes("--help") || args.includes("-h")) {
    console.log(`JAWS Helper v${version}

Usage: jaws-helper [option]

Run it inside a Git repository or an npm project: it works on the current folder,
whether it is installed globally or in the project.

Options:
  -h, --help     Show this help message
  -v, --version  Show the installed version`);
    process.exit(0);
}
// Fancy ASCII Art Title
const title = `
       ██╗  █████╗ ██╗    ██╗███████╗
       ██║ ██╔══██╗██║    ██║██╔════╝
       ██║ ███████║██║ █╗ ██║███████╗
  ██   ██║ ██╔══██║██║███╗██║╚════██║
  ╚█████╔╝ ██║  ██║╚███╔███╔╝███████║
   ╚════╝  ╚═╝  ╚═╝ ╚══╝╚══╝ ╚══════╝
`;
console.log(chalk_1.default.blueBright.bold(title));
// Add some dynamic styled messages
console.log(chalk_1.default.greenBright("🌊 Welcome to ") +
    chalk_1.default.bold.underline("JAWS Helper") +
    chalk_1.default.greenBright(` v${version}! 🚀`));
console.log(chalk_1.default.yellow("Preparing your environment...") +
    chalk_1.default.yellow.bold(" Please wait."));
process.on('uncaughtException', (error) => {
    if (error instanceof Error && error.name === 'ExitPromptError') {
        (0, helper_1.cancelByUser)();
    }
    else {
        throw error;
    }
});
const main = async () => {
    const context = await (0, project_1.analyzeFolder)();
    if (context.gitRoot && context.projectRoot && context.hasGitUser) {
        console.log(chalk_1.default.cyanBright("All systems operational! ✅"));
    }
    else {
        console.log(chalk_1.default.yellowBright("⚠️  Some features are hidden: they need a Git repository with a configured user and/or an npm project"));
    }
    await inquirer_1.FirstActions.printInquirer(context);
};
main();
