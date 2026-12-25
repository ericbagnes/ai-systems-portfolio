/**
 * `EXPO_PUBLIC_UNLOCK_ALL_SKU` must match the in-app product id created in both the Play
 * Console and App Store Connect exactly — unlike AdMob's `TestIds` fallback, there is no
 * sandbox-safe default for IAP: `fetchProducts`/`requestPurchase` simply resolve nothing
 * until a real product with this id exists in each store. Defaults to a placeholder id so
 * the app still builds and runs before either store product is created.
 */
export const UNLOCK_ALL_SKU = process.env.EXPO_PUBLIC_UNLOCK_ALL_SKU || 'unlock_all_hustles';
