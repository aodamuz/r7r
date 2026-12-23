import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      collectSourceFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

function sourceRoots(): string[] {
  const roots = [resolve(ROOT, 'src')];
  const packagesDir = resolve(ROOT, 'packages');
  for (const pkg of readdirSync(packagesDir)) {
    const src = resolve(packagesDir, pkg, 'src');
    if (existsSync(src)) roots.push(src);
  }
  return roots;
}

const RETIRED_COLOR_TOKENS = [
  'surface-raised',
  'surface-hover',
  'line-panel-hover',
  'line-panel',
  'line-strong',
  'line-hover',
  'line-muted',
  'line-elevated',
  'line-divider',
  'ink-strong',
  'ink-bright',
  'ink-subtle',
  'ink-muted-strong',
  'ink-muted',
  'ink-soft-muted',
  'ink-soft',
  'ink-ghost',
  'ink-faint',
  'ink-dim',
  'ink',
  'amber-soft',
  'accent-bright',
  'accent',
  'signal-bright',
  'signal',
  'danger',
  'canvas',
  'elevated',
  'panel',
  'surface',
  'line',
  'amber',
  'panel-top',
  'panel-mid',
  'panel-section',
  'panel-end',
  'panel-cue-top',
  'panel-cue-mid',
  'elevated-top',
  'elevated-end',
  'tooltip',
  'status-bar',
  'scrollbar-hover',
  'scrollbar',
  'grid-dot',
  'meter-track',
  'cart-surface-hover',
  'cart-surface',
  'queue-row-onair-amber',
  'queue-row-onair-green',
  'queue-row-next-amber-hover',
  'queue-row-next-amber',
  'queue-row-next-cue-hover',
  'queue-row-next-cue',
  'queue-row-neutral-hover',
  'queue-row-neutral',
  'patchbay-canvas',
  'patch-node-line-hover',
  'patch-node-line',
  'patch-node',
  'patch-divider',
  'patch-cable-idle',
  'patch-cable-control',
  'studio-canvas',
  'studio-panel',
  'studio-surface',
  'studio-elevated',
  'studio-hover',
  'studio-line-strong',
  'studio-line',
  'studio-ink-soft',
  'studio-ink-pale',
  'studio-ink-muted',
  'studio-ink-dim',
  'studio-ink-inverse',
  'studio-ink',
  'studio-danger-surface',
  'studio-danger-line',
];

const COLOR_UTILITY_PREFIXES = [
  'bg',
  'text',
  'border',
  'from',
  'via',
  'to',
  'divide',
  'ring',
  'placeholder',
  'fill',
  'stroke',
  'outline',
  'decoration',
  'caret',
  'accent',
];

const RETIRED_COLOR_CLASS = new RegExp(
  `(?<![\\w-])(?:[a-z0-9-]+:)*(?:${COLOR_UTILITY_PREFIXES.join('|')})-(?:${RETIRED_COLOR_TOKENS.join('|')})(?![\\w-])`,
  'g',
);

const ARBITRARY_VALUE_CLASS =
  /(?:^|[\s"'`{])(?:@?[a-z0-9-]+:)*-?[a-z@][a-z0-9-]*-\[[^\]\s]+\]/g;
const ARBITRARY_VARIANT_CLASS = /(?:^|[\s"'`{])\[&[^\]]+\][a-z0-9-]*:?/g;
const ARBITRARY_PROPERTY_CLASS = /(?:^|[\s"'`{])\[[a-z-]+:[^\]\s]+\]/g;
const ARBITRARY_CONTAINER_VARIANT = /(?:^|[\s"'`{])@\[[^\]\s]+\]/g;

function findViolations(file: string): string[] {
  const content = readFileSync(file, 'utf8');
  const violations: string[] = [];
  for (const pattern of [
    ARBITRARY_VALUE_CLASS,
    ARBITRARY_VARIANT_CLASS,
    ARBITRARY_PROPERTY_CLASS,
    ARBITRARY_CONTAINER_VARIANT,
    RETIRED_COLOR_CLASS,
  ]) {
    pattern.lastIndex = 0;
    for (const match of content.matchAll(pattern)) {
      const token = match[0].trim();
      const line = content.slice(0, match.index ?? 0).split('\n').length;
      violations.push(`${file.slice(ROOT.length + 1)}:${line} ${token}`);
    }
  }
  return violations;
}

const INVERTED_SLATE_STEP: Record<string, string> = {
  '50': '950',
  '100': '900',
  '200': '800',
  '300': '700',
  '400': '600',
  '500': '500',
  '600': '400',
  '700': '300',
  '800': '200',
  '900': '100',
  '950': '50',
};

const DARK_BLOCK = /\.dark\s*\{([^}]*)\}/;

function readStyles(): string {
  return readFileSync(resolve(ROOT, 'styles.css'), 'utf8');
}

describe('Tailwind class conventions', () => {
  it('uses standard Tailwind utilities or @theme tokens instead of arbitrary bracket classes', () => {
    const violations = sourceRoots().flatMap((root) =>
      collectSourceFiles(root).flatMap((file) => findViolations(file)),
    );
    expect(violations).toEqual([]);
  });

  it('uses canonical Tailwind palette colors instead of retired semantic color tokens', () => {
    const outsideDark = readStyles().replace(DARK_BLOCK, '');
    const customColorDefinitions = [...outsideDark.matchAll(/^\s*--color-[a-z0-9-]+\s*:/gm)].map(
      (match) => match[0].trim(),
    );
    expect(customColorDefinitions).toEqual([]);
  });

  it('defines the .dark class with the inverted canonical slate palette', () => {
    const darkBlock = readStyles().match(DARK_BLOCK)?.[1] ?? '';
    const declarations: Record<string, string> = {};
    for (const match of darkBlock.matchAll(/--color-slate-(\d+)\s*:\s*([^;]+);/g)) {
      declarations[`--color-slate-${match[1]}`] = match[2].trim();
    }
    const expected = Object.fromEntries(
      Object.entries(INVERTED_SLATE_STEP).map(([step, invertedStep]) => [
        `--color-slate-${step}`,
        `theme(colors.slate.${invertedStep})`,
      ]),
    );
    expect(declarations).toEqual(expected);
  });

  it('activates the dark variant through the .dark class', () => {
    expect(readStyles()).toMatch(/@custom-variant\s+dark\s*\(&:where\(\.dark,\s*\.dark\s*\*\)\);/);
  });
});
