#!/usr/bin/env node

import chalk from "chalk";
import { FirstActions } from "./inquirer";
import { analyzeFolder } from "./utils/project";
import { cancelByUser } from "./utils/helper";

const { version } = require("../package.json") as { version: string };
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

console.log(chalk.blueBright.bold(title));

// Add some dynamic styled messages
console.log(
  chalk.greenBright("🌊 Welcome to ") +
  chalk.bold.underline("JAWS Helper") +
  chalk.greenBright(` v${version}! 🚀`)
);
console.log(
  chalk.yellow("Preparing your environment...") +
  chalk.yellow.bold(" Please wait.")
);

process.on('uncaughtException', (error) => {
  if (error instanceof Error && error.name === 'ExitPromptError') {
    cancelByUser();
  } else {
    throw error;
  }
});

const main = async () => {
  const context = await analyzeFolder();

  if (context.gitRoot && context.projectRoot && context.hasGitUser) {
    console.log(chalk.cyanBright("All systems operational! ✅"));
  } else {
    console.log(chalk.yellowBright("⚠️  Some features are hidden: they need a Git repository with a configured user and/or an npm project"));
  }

  await FirstActions.printInquirer(context);
};

main();
