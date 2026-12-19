'use strict';

/**
 * electron-builder configuration for the Helios: Medley Windows installer.
 *
 * Code signing turns on by itself when a certificate is supplied:
 *   CSC_LINK / WIN_CSC_LINK             path, https URL or base64 of a .pfx/.p12 file
 *   CSC_KEY_PASSWORD / WIN_CSC_KEY_PASSWORD   its password
 *   HELIOS_CERT_SUBJECT                 subject name of an EV certificate in the Windows store
 *
 * When any of these is set, forceCodeSigning is turned on too, so a signing problem
 * stops the build instead of making an unsigned Setup.exe without a warning.
 */
function readSigning(env = process.env) {
  const certLink = String(env.WIN_CSC_LINK || env.CSC_LINK || '').trim();
  const certPassword = env.WIN_CSC_KEY_PASSWORD ?? env.CSC_KEY_PASSWORD ?? '';
  const certSubject = String(env.HELIOS_CERT_SUBJECT || '').trim();
  return {
    enabled: Boolean(certLink || certSubject),
    certLink,
    certPassword: certPassword ? 'set' : '',
    certSubject,
  };
}

function buildConfig(env = process.env) {
  const signing = readSigning(env);
  const win = {
    target: [{ target: 'nsis', arch: ['x64'] }],
    icon: 'build/icon.ico',
    artifactName: 'Helios-Medley-Setup-${version}.exe',
    requestedExecutionLevel: 'asInvoker',
  };
  // EV hardware-token certificates stay in the Windows certificate store and are
  // selected by subject name. A .pfx file uses the CSC_LINK environment variable.
  if (signing.certSubject) {
    win.signtoolOptions = { certificateSubjectName: signing.certSubject };
  }

  return {
    appId: 'com.heliosmedley.game',
    productName: 'Helios Medley',
    copyright: 'Copyright (c) 2026 Helios: Medley',
    forceCodeSigning: signing.enabled,
    directories: { output: 'release', buildResources: 'build' },
    // three.js is bundled into dist/assets by Vite, so production node_modules are not shipped.
    files: ['dist/**/*', 'desktop/**/*', 'build/icon.ico', 'build/icon.png', '!node_modules/**/*'],
    asar: true,
    compression: 'maximum',
    electronLanguages: ['en-US'],
    win,
    nsis: {
      oneClick: false,
      perMachine: false,
      allowElevation: true,
      allowToChangeInstallationDirectory: true,
      createDesktopShortcut: true,
      createStartMenuShortcut: true,
      shortcutName: 'Helios Medley',
      uninstallDisplayName: 'Helios: Medley',
      installerIcon: 'build/icon.ico',
      uninstallerIcon: 'build/icon.ico',
      installerHeaderIcon: 'build/icon.ico',
      runAfterFinish: true,
      deleteAppDataOnUninstall: false,
    },
  };
}

module.exports = { buildConfig, readSigning };
