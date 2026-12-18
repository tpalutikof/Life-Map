"""Glue src/ back into the one-file app, in the order src/order.txt lists.
  raw  file  -> pasted as is
  css  file  -> wrapped in <style> ... </style>
  js   file  -> consecutive js parts share one <script> ... </script>
Usage: python3 tools/assemble.py [out.html]   (default: build/app.html)"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(ROOT, 'src')
def assemble():
    out, js = [], []
    def end_js():
        if js: out.append('<script>'); out.extend(js); out.append('</script>'); js.clear()
    for line in open(os.path.join(S, 'order.txt'), encoding='utf-8').read().splitlines():
        if not line.strip() or line.startswith('#'): continue
        kind, name = line.split(None, 1)
        text = open(os.path.join(S, name), encoding='utf-8').read()
        if kind == 'js': js.append(text); continue
        end_js()
        if kind == 'css': out += ['<style>', text, '</style>']
        else: out.append(text)
    end_js()
    return '\n'.join(out)
if __name__ == '__main__':
    dst = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'build', 'app.html')
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    open(dst, 'w', encoding='utf-8').write(assemble())
    print('assembled', dst)
