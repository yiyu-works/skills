#!/usr/bin/env python3
"""Dependency-free repository structure and resource checks."""
import ast,json,re,sys,xml.etree.ElementTree as ET
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
NAMES={'yiyu-motion-launch','yiyu-anti-slop','yiyu-saas-landing','yiyu-ai-ux','yiyu-cover-craft','yiyu-browser-qa'}

def validate(root=ROOT):
    errors=[]
    folders={p.name for p in (root/'skills').iterdir() if p.is_dir()}
    if folders!=NAMES:errors.append(f'Expected exactly {len(NAMES)} flagship skill directories, found {sorted(folders)}')
    for name in sorted(NAMES):
        folder=root/'skills'/name
        try:
            text=(folder/'SKILL.md').read_text()
            match=re.match(r'^---\n(.*?)\n---\n',text,re.S)
            if not match:raise ValueError('Missing frontmatter')
            fields=dict(re.findall(r'^(name|description): (.+)$',match[1],re.M))
            if fields.get('name')!=name:raise ValueError('Name mismatch')
            raw_desc=fields.get('description','').strip()
            if raw_desc.startswith('"'):
                description=json.loads(raw_desc)
            else:
                description=raw_desc
            if not isinstance(description,str) or not description.strip():raise ValueError('Empty description')
            for relative in re.findall(r'\]\(((?:references|assets|scripts|templates)/[^)]+)\)',text):
                if not (folder/relative).is_file():errors.append(f'{name}: missing {relative}')
            for script in re.findall(r'\b(scripts/[a-z0-9_/-]+\.(?:py|mjs|js))\b',text):
                if not (folder/script).is_file():errors.append(f'{name}: missing {script}')
            for tpl in re.findall(r'\b(templates/[a-zA-Z0-9_.-]+)\b',text):
                if not (folder/tpl).is_file():errors.append(f'{name}: missing {tpl}')
        except (OSError,ValueError) as e:errors.append(f'{name}: {e}')
    for path in root.rglob('*.py'):
        if '.git' not in path.parts:
            try:ast.parse(path.read_text())
            except SyntaxError as e:errors.append(f'{path}: {e}')
    for path in root.rglob('*.svg'):
        try:ET.parse(path)
        except ET.ParseError as e:errors.append(f'{path}: {e}')
    return errors
if __name__=='__main__':
    errors=validate()
    print('\n'.join(errors) if errors else 'Six flagship skill packages and referenced resources validated.')
    sys.exit(bool(errors))
