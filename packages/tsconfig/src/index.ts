/** Names of shared TypeScript configuration presets exported by @app/tsconfig. */
export const TSCONFIG_PRESETS = ['base', 'library', 'preact', 'node'] as const;

export type TsconfigPreset = (typeof TSCONFIG_PRESETS)[number];
