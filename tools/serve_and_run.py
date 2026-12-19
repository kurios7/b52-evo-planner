#!/usr/bin/env python3
"""Serve deploy/ on a local port and run a check script against it.
Usage: python3 tools/serve_and_run.py tools/round7_check.py  (the script gets http://127.0.0.1:PORT/index.html as its URL)"""
import os, sys, threading, http.server, functools, runpy
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a,**k): pass
    def guess_type(self,p):
        if p.endswith('.webmanifest'): return 'application/manifest+json'
        if p.endswith('.wasm'): return 'application/wasm'
        return super().guess_type(p)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=os.path.join(ROOT,'deploy'))); threading.Thread(target=srv.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/index.html'%srv.server_address[1]; print('serving deploy/ at',url)
sys.argv=[sys.argv[1],url]; runpy.run_path(sys.argv[0],run_name='__main__')
