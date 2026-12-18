"""One command for every update:
  1. glue src/ into one app (build/app.html)
  2. build the website copy in a scratch folder and run every check on it
  3. only if all checks pass: write the website's index.html here, then commit and push
    python3 tools/release.py "What changed"      (add --no-push to stop before pushing)
The Claude version of the map is build/app.html."""
import os, shutil, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
T = os.path.join(ROOT, 'tools')
run = lambda *a, **k: subprocess.run(a, check=True, **k)

def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    msg = args[0] if args else None
    run(sys.executable, os.path.join(T, 'assemble.py'))
    app = os.path.join(ROOT, 'build', 'app.html')
    tmp = tempfile.mkdtemp(prefix='mapsite-')
    for f in ['backend.js', 'config.js', 'invite.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'sw.js']:
        shutil.copy(os.path.join(ROOT, f), tmp)
    run(sys.executable, os.path.join(T, 'build_site.py'), app, cwd=tmp)
    if subprocess.run([sys.executable, os.path.join(T, 'check.py'), tmp]).returncode:
        sys.exit('Checks failed: nothing was released.')
    shutil.copy(os.path.join(tmp, 'index.html'), os.path.join(ROOT, 'index.html'))
    if '--no-push' in sys.argv or not msg:
        print('Built and checked. Not pushed.'); return
    run('git', 'add', '-A', cwd=ROOT)
    run('git', '-c', 'user.name=Claude', '-c', 'user.email=noreply@anthropic.com', 'commit', '-qm', msg, cwd=ROOT)
    run('git', '-c', 'push.negotiate=true', 'push', '-q', 'origin', 'HEAD:main', cwd=ROOT)
    print('Released:', msg)

if __name__ == '__main__':
    main()
