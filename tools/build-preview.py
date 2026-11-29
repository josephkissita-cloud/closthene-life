#!/usr/bin/env python3
"""Construit la version « aperçu web » du jeu dans ../closthene-life-preview :
identique au jeu, sauf js/native/device.js remplacé par la version mémoire (sans stockage persistant ni plein écran),
car l'aperçu intégré interdit ces fonctions. Le jeu complet (PWA / APK) utilise device.js normal."""
import os, shutil, subprocess
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(os.path.dirname(root), 'closthene-life-preview')
if os.path.exists(out): shutil.rmtree(out)
shutil.copytree(root, out, ignore=shutil.ignore_patterns('.git', 'android', '*.md'))
shutil.copy(os.path.join(out, 'js/native/device.preview.js'), os.path.join(out, 'js/native/device.js'))
os.remove(os.path.join(out, 'js/native/device.preview.js'))
subprocess.run(['python3', os.path.join(out, 'tools/build-sw.py')], check=True)
shutil.rmtree(os.path.join(out, 'tools'))
print('aperçu :', out)
