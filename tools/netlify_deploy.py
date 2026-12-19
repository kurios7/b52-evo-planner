import os, io, zipfile, json, urllib.request, sys
root='/workspace/b52-planner/deploy'
site=open('/tmp/site_id').read().strip()
tok=os.environ.get('NETLIFY_AUTH_TOKEN')
if not tok: sys.exit('NETLIFY_AUTH_TOKEN not set')
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
    for d,_,fs in os.walk(root):
        for f in fs:
            fp=os.path.join(d,f); z.write(fp,os.path.relpath(fp,root))
req=urllib.request.Request(f'https://api.netlify.com/api/v1/sites/{site}/deploys',data=buf.getvalue(),method='POST',
    headers={'Content-Type':'application/zip','Authorization':'Bearer '+tok})
r=json.load(urllib.request.urlopen(req,timeout=300))
print('deploy',r.get('id'),r.get('state'),'zip KB',len(buf.getvalue())//1024)
