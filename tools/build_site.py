"""Make the website copy of the map from the same source as the Claude version."""
import re, sys
src = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/life-map/index.html'
h = open(src).read()
h = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', h)
import time
stamp = time.strftime('%Y%m%d%H%M%S')
head = '''<script>window.SITE=true;window.BUILD='STAMP'</script>
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" href="icon-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Map">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="robots" content="noindex">
<style>.tlm-login{position:fixed;inset:0;z-index:99;display:grid;place-items:center;background:var(--bg);padding:16px}.tlm-login form{width:min(380px,100%);display:grid;gap:10px}.tlm-login h1{font:700 40px/1 "Barlow Condensed",Barlow,sans-serif;margin:0}.tlm-login p{margin:0;color:var(--mut)}.tlm-login label{display:grid;gap:4px;font-weight:600}.tlm-login input{font:inherit;padding:11px 12px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}.tlm-login button{font:600 17px Barlow,sans-serif;min-height:50px;border:0;border-radius:12px;background:var(--ink);color:var(--bg);margin-top:6px}</style>
<script src="vendor/supabase.js"></script>
<script src="config.js"></script>
<script src="backend.js"></script>
</head>'''
assert h.count('</head>') == 1
h = h.replace('</head>', head.replace('STAMP', stamp))
open('index.html', 'w').write(h)
print('index.html built,', len(h), 'bytes')
