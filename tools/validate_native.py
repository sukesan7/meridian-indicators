#!/usr/bin/env python3
"""Validate the relationship between Pine catalog and native Vela registrations."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def validate(root: Path) -> list[str]:
    errors: list[str] = []

    def require(condition: bool, message: str) -> None:
        if not condition:
            errors.append(message)

    def read(relative: str) -> dict:
        return json.loads((root / relative).read_text(encoding='utf-8'))

    def source(relative: str, suffix: str) -> Path | None:
        if not isinstance(relative, str) or not relative:
            return None
        p = (root / relative).resolve()
        if not p.is_relative_to(root.resolve()) or p.suffix != suffix or not p.is_file():
            return None
        return p

    try:
        pine = read('manifest.json')
        native = read('src/typescript/manifest.json')
        package = read('package.json')
        lock = read('package-lock.json')
        catalog = {i['id']: i for i in pine['indicators']}
        require(len(catalog) == len(pine['indicators']), 'Duplicate Pine catalog ID')
        require(native['target_sdk_version'] == package['dependencies']['@luxalgo/vela'], 'SDK version differs from native manifest')
        require(lock['packages']['node_modules/@luxalgo/vela']['version'] == native['target_sdk_version'], 'SDK version differs from lockfile')
        require(lock['packages']['']['dependencies'] == package['dependencies'], 'Root lockfile dependency declarations differ')
        require(lock['packages']['']['devDependencies'] == package['devDependencies'], 'Root lockfile devDependencies differ; regenerate lockfile')
        registration = source('src/typescript/' + native['registration'], '.ts')
        require(registration is not None, 'Missing native registration entry point')
        entry = registration.read_text(encoding='utf-8') if registration else ''
        seen, native_ids, paths = set(), set(), set()
        allowed_status = {'planned', 'partial-preview', 'preview', 'beta', 'stable'}
        for i in native['indicators']:
            key, status = i['indicator_id'], i['status']
            require(key not in seen, f'Duplicate native catalog ID: {key}')
            seen.add(key)
            require(status in allowed_status, f'Unknown status: {key}: {status}')
            if key not in catalog:
                # Future SDK-only entries can explicitly opt out of Pine parity.
                require(i.get('platform') == 'vela-only', f'Unknown catalog ID: {key}')
            pine_entry = catalog.get(key, {})
            if status == 'planned':
                require(not any(k in i for k in ('source', 'native_id')), f'Planned entry has native source or ID: {key}')
                require('vela_source' not in pine_entry, f'Planned entry has Pine catalog Vela link: {key}')
                continue
            path, native_id = i.get('source', ''), i.get('native_id', '')
            require(bool(native_id) and native_id not in native_ids, f'Missing or duplicate native ID: {key}')
            native_ids.add(native_id)
            require(path not in paths, f'Duplicate native source: {key}')
            paths.add(path)
            p = source(path, '.ts')
            require(p is not None, f'Invalid native source: {key}: {path}')
            if pine_entry:
                require(pine_entry.get('vela_source') == path, f'Pine/native source mismatch: {key}')
                require(Path(path).parts[:2] == ('src', 'typescript'), f'Native source outside TypeScript tree: {key}')
            if p:
                content = p.read_text(encoding='utf-8')
                require('SPDX-License-Identifier: MPL-2.0' in content, f'Missing license header: {path}')
                require(bool(re.search(r"['\"]" + re.escape(native_id) + r"['\"]", content)), f'Native ID absent from source: {key}')
                module = p.stem
                require(bool(re.search(r"['\"][^'\"]*/" + re.escape(module) + r"(?:\.js)?['\"]", entry)), f'Entry point does not import native module: {key}')
        require(set(catalog) <= seen, 'Some Pine indicators are absent from native catalog')
        for market in ('futures', 'options'):
            for p in (root / 'src' / 'typescript' / market).glob('meridian-*.ts'):
                require(p.relative_to(root).as_posix() in paths, f'Unlisted native entry point: {p.name}')
    except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
        errors.append(f'Cannot validate native manifest: {exc}')
    return errors


if __name__ == '__main__':
    errors = validate(ROOT)
    if errors:
        print('\n'.join(f'- {error}' for error in errors))
        sys.exit(1)
    print('Native catalog, source paths and SDK lockfile validation passed.')
