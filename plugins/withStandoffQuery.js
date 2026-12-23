const { withAndroidManifest } = require('expo/config-plugins');

// Android 11+ видит чужое приложение, только если оно объявлено в <queries>.
module.exports = function withStandoffQuery(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    manifest.queries = manifest.queries ?? [{}];
    const queries = manifest.queries[0] ?? (manifest.queries[0] = {});
    queries.package = queries.package ?? [];
    if (!queries.package.some((p) => p.$['android:name'] === 'com.axlebolt.standoff2')) {
      queries.package.push({ $: { 'android:name': 'com.axlebolt.standoff2' } });
    }
    return cfg;
  });
};
