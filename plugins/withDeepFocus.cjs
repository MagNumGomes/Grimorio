const { withAndroidManifest, withMainApplication, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withDeepFocus(config) {
  config = withAndroidManifest(config, c => {
    const manifest = c.modResults.manifest;
    manifest['uses-permission'] ??= [];
    if (!manifest['uses-permission'].some(p => p.$['android:name'] === 'android.permission.ACCESS_NOTIFICATION_POLICY')) manifest['uses-permission'].push({ $: { 'android:name': 'android.permission.ACCESS_NOTIFICATION_POLICY' } });
    const app = manifest.application[0]; app.receiver ??= [];
    if (!app.receiver.some(r => r.$['android:name'] === '.DeepFocusExpiryReceiver')) app.receiver.push({ $: { 'android:name': '.DeepFocusExpiryReceiver', 'android:exported': 'false' } });
    return c;
  });
  config = withMainApplication(config, c => {
    if (!c.modResults.contents.includes('add(DeepFocusPackage())')) {
      const marker = 'PackageList(this).packages.apply {';
      if (!c.modResults.contents.includes(marker)) throw new Error('MainApplication: ponto de registro do foco não encontrado.');
      c.modResults.contents = c.modResults.contents.replace(marker, marker + '\n          add(DeepFocusPackage())');
    }
    return c;
  });
  return withDangerousMod(config, ['android', async c => {
    const dest = path.join(c.modRequest.platformProjectRoot, 'app/src/main/java/com/grimorio/app');
    fs.mkdirSync(dest, { recursive: true });
    fs.copyFileSync(path.join(__dirname, 'native/DeepFocusModule.kt'), path.join(dest, 'DeepFocusModule.kt'));
    return c;
  }]);
};
