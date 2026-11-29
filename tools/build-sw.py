#!/usr/bin/env python3
"""Génère sw.js avec la liste complète des fichiers du jeu (pour le mode hors ligne).
À relancer après chaque modification : python3 tools/build-sw.py"""
import os, hashlib, json
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(root)
skip_dirs = ('.git', 'download', 'tools', 'android')
files = []
h = hashlib.md5()
for d, _, fs in os.walk('.'):
    rel = d[2:]
    if rel.split('/')[0] in skip_dirs: continue
    for f in fs:
        p = os.path.join(rel, f) if rel else f
        if p.endswith('.md') or p == 'sw.js': continue
        files.append(p)
files.sort()
for p in files: h.update(p.encode()); h.update(open(p, 'rb').read())
ver = h.hexdigest()[:10]
tpl = open('tools/sw.template.js').read()
open('sw.js', 'w').write(tpl.replace('__VERSION__', ver).replace('__FILES__', json.dumps(['./'] + files, indent=0)))
print('sw.js :', len(files), 'fichiers, version', ver)
