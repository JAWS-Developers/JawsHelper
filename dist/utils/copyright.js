"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.writeCopy = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
const licenseContent = `
# Copyright and Proprietary License - JAWS Developers

Copyright (&copy;) JAWS Developers. All rights reserved.

## License Grant

The software provided is the exclusive property of JAWS Developers and is licensed solely for use in accordance with a contract entered into between JAWS Developers and the end user. Use, modification, distribution, copying, or access to the source code of this software is prohibited without a formal written agreement with JAWS Developers.

## Restrictions

- You may not use, copy, modify, distribute, create derivative works, or engage in reverse engineering of the Software, in whole or in part, without explicit written permission from JAWS Developers.
- Access to the source code is prohibited unless a specific licensing agreement has been made with JAWS Developers.
- You may not sublicense, sell, or transfer any rights to the Software in any way without a separate commercial agreement with JAWS Developers.

## Intellectual Property

All rights to the Software, including but not limited to all copyright, trademark, patent, and trade secret rights, are the exclusive property of JAWS Developers. No rights or licenses are transferred to the user except as expressly provided in the licensing agreement granted by JAWS Developers.

## Warranty Disclaimer

The Software is provided "as is," without any warranties of any kind, either express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose, and non-infringement. JAWS Developers will not be liable for any direct, indirect, incidental, special, or consequential damages arising from the use of the Software.

## Governing Law

This license is governed by the laws of Switzerland, and any disputes arising from the use of the Software will be resolved exclusively in the competent courts of Giubiasco.

## Contact

For obtaining a commercial license, information regarding the contract, or any other inquiries, please contact JAWS Developers at info@jawsdevelopers.ch or visit our website at jawsdevelopers.ch.
`;
/** Write LICENSE.md in the project folder, asking before replacing an existing one */
const writeCopy = async ({ projectRoot }) => {
    const file = path_1.default.join(projectRoot, 'LICENSE.md');
    if (fs_1.default.existsSync(file)) {
        const { overwrite } = await inquirer_1.default.prompt([
            {
                type: 'confirm',
                name: 'overwrite',
                message: chalk_1.default.yellowBright(`${file} already exists. Replace it?`),
                default: false
            }
        ]);
        if (!overwrite)
            return;
    }
    fs_1.default.writeFileSync(file, licenseContent, 'utf8');
    console.log(chalk_1.default.green(`✔ ${file} written`));
};
exports.writeCopy = writeCopy;
