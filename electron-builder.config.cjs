'use strict';

// electron-builder reads this file (tools/dist.mjs loads it too).
// Signing is automatic when a certificate is set in the environment or in
// electron-builder.env. See README.md, "Code signing the installer".
module.exports = require('./desktop/build-config.cjs').buildConfig(process.env);
