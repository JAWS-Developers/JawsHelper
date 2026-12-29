#!/usr/bin/env node

// Keep this file light: anything imported here slows down every launch
import { enableCompileCache } from "module";
import os from "os";
import path from "path";

const { version } = require("../package.json") as { version: string };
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
  enableCompileCache(path.join(os.homedir(), ".jaws-helper", "compile-cache"));

  // Git and npm answer in the background while the menu is being loaded
  const { UpdateCheck } = await import("./utils/update");
  const update = new UpdateCheck(version);
  const { analyzeFolder } = await import("./utils/project");
  const analysis = analyzeFolder();
  const { startMenu } = await import("./menu");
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
