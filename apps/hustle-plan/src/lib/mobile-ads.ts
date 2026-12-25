import mobileAds from 'react-native-google-mobile-ads';

/** Native only. The web build resolves `mobile-ads.web.ts`, which never loads the ads SDK. */
export function initializeMobileAds() {
  mobileAds().initialize();
}
