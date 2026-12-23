import { describe, expect, it } from 'vitest';
import { TSCONFIG_PRESETS } from '../src/index';

describe('@app/tsconfig', () => {
  it('exports all canonical preset names', () => {
    expect(TSCONFIG_PRESETS).toEqual(['base', 'library', 'preact', 'node']);
  });
});
