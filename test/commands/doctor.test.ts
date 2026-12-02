import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { dependenciesCheck } from '../../src/commands/doctor.js';

describe('dependenciesCheck', () => {
  let dir: string;
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  function project(files: Record<string, string>): string {
    dir = mkdtempSync(join(tmpdir(), 'nsk-doctor-'));
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(join(dir, file, '..'), { recursive: true });
      writeFileSync(join(dir, file), content);
    }
    return dir;
  }

  it('fails a TypeScript project before "npm install"', () => {
    const check = dependenciesCheck(project({ 'package.json': '{}' }), true);
    expect(check).toMatchObject({ ok: false, value: 'not installed' });
    expect(check.hint).toContain('npm install');
  });

  it('passes once typescript is installed', () => {
    const root = project({ 'package.json': '{}', 'node_modules/typescript/package.json': '{}' });
    expect(dependenciesCheck(root, true).ok).toBe(true);
  });

  it('only needs node_modules in JavaScript projects', () => {
    expect(dependenciesCheck(project({ 'package.json': '{}' }), false).ok).toBe(false);
    rmSync(dir, { recursive: true, force: true });
    expect(dependenciesCheck(project({ 'package.json': '{}', 'node_modules/.keep': '' }), false).ok).toBe(true);
  });

  it('passes when there is no package.json', () => {
    expect(dependenciesCheck(project({}), true)).toMatchObject({ ok: true, value: 'no package.json' });
  });
});
