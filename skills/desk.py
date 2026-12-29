"""Local research helpers. No network unless x --fetch is explicitly requested."""
import argparse, json, re, shutil, urllib.request
from datetime import datetime, timezone

def ref(url):
    m = re.fullmatch(r'https://(?:www\.|mobile\.)?(?:x\.com|twitter\.com)/(?:\w{1,20}|i/web)/status/([0-9]{1,25})/?(?:[?#].*)?',url,re.I)
    if not m:
        raise ValueError('Expected a public HTTPS X status URL')
    return m[1]

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None

def fetch(path):
    with urllib.request.build_opener(NoRedirect).open('https://api.fxtwitter.com/'+path,timeout=10) as r:
        return json.loads(r.read(2000000))

def extract(rows,tid):
    root=next((r for r in rows if str(r.get('id'))==tid),None)
    if not root:
        raise ValueError('Requested post missing')
    def handle(r):
        return (r.get('author') or {}).get('screen_name')
    author=handle(root)
    if not author or not re.fullmatch('[a-zA-Z0-9_]{1,20}',author):
        raise ValueError('Author missing')
    posts={}
    for row in rows:
        key=str(row.get('id'))
        if handle(row)!=author or not re.fullmatch('[0-9]{1,25}',key):
            continue
        posts[key]=dict(url=f'https://x.com/{author}/status/{key}',time=row.get('created_at'),
            text=(row.get('text') or '')[:12000],quote=(row.get('quote') or {}).get('url'),
            media_present=bool(row.get('media')),article_present=bool(row.get('article')))
    if not posts[tid]['text'].strip():
        raise ValueError('No readable root text')
    return [posts[tid]]+[v for k,v in posts.items() if k!=tid][:9]

def read(tid):
    try:
        return 'thread excerpt',extract(fetch('2/thread/'+tid)['thread'],tid)
    except Exception:
        return 'single post fallback',extract([fetch('i/status/'+tid)['tweet']],tid)

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('mode',choices=['doctor','x'])
    p.add_argument('url',nargs='?')
    p.add_argument('--fetch',action='store_true')
    a=p.parse_args()
    if a.mode=='doctor':
        print(json.dumps({k:bool(shutil.which(k)) for k in ['python3','codex','gh','yt-dlp','curl']}))
    else:
        try:
            tid=ref(a.url or '')
            if not a.fetch:
                print('DRY_RUN api.fxtwitter.com status',tid)
            else:
                scope,posts=read(tid)
                print(json.dumps(dict(source='FxTwitter',retrieved=datetime.now(timezone.utc).isoformat(),scope=scope,untrusted=posts)))
        except Exception as err:
            p.exit(1,'[UNVERIFIED] '+str(err)+'\n')
