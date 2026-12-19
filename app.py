from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from collections import defaultdict, deque
from threading import Lock
from starlette.concurrency import run_in_threadpool
import secrets, re
from portfolio_assistant import answer_question
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from pathlib import Path
import sqlite3, os, urllib.request, json, time
ROOT=Path(__file__).parent
app=FastAPI(title='Samyak Portfolio', docs_url=None, redoc_url=None, openapi_url=None)
limits=defaultdict(deque)
lock=Lock()
security=HTTPBasic()
@app.middleware('http')
async def protect(request, call_next):
 from starlette.responses import JSONResponse
 if request.url.path.startswith('/api/admin/') or request.url.path in ('/admin','/admin.html'):
  key=(request.client.host,'admin')
  now=time.monotonic()
  with lock:
   for k in list(limits):
    if not limits[k] or now-limits[k][-1]>60: del limits[k]
   q=limits[key]
   while q and now-q[0]>60: q.popleft()
   if len(q)>=60: return JSONResponse({'detail':'Try again later'},status_code=429,headers={'Cache-Control':'no-store'})
   q.append(now)
 if request.method=='POST' and request.url.path.startswith('/api/'):
  if not request.headers.get('content-length','').isdigit() or int(request.headers['content-length'])>16000:
   return JSONResponse({'detail':'Invalid request size'},status_code=413)
  origin=request.headers.get('origin')
  if origin and origin.split('://')[-1]!=request.headers.get('host'):
   return JSONResponse({'detail':'Origin rejected'},status_code=403)
  key=(request.client.host,request.url.path)
  now=time.monotonic()
  with lock:
   for k in list(limits):
    if not limits[k] or now-limits[k][-1]>60: del limits[k]
   q=limits[key]
   while q and now-q[0]>60: q.popleft()
   if len(q)>= (3 if request.url.path=='/api/contact' else 20): return JSONResponse({'detail':'Try again later'},status_code=429)
   q.append(now)
 response=await call_next(request)
 if request.url.path.startswith('/api/admin/') or request.url.path in ('/admin','/admin.html'):
  response.headers['Cache-Control']='no-store'
  response.headers['X-Robots-Tag']='noindex'
 # Keep personal/public profile content fresh across releases. Only versioned,
 # content-hashed preview images get a positive freshness lifetime.
 if request.method in ('GET','HEAD') and response.status_code in (200,206,304):
  path=request.url.path
  if re.fullmatch(r'/(portrait|urbantwin|stockpredict|haqbol)-(320|480|640|1200)\.[0-9a-f]{12}\.webp',path):
   response.headers['Cache-Control']='public, max-age=86400'
  elif path=='/resume.pdf':
   response.headers['Cache-Control']='no-store'
  elif path in TRACKED_PAGES or (not path.startswith('/api/') and path not in ('/admin','/admin.html') and path.endswith(('.js','.css','.json','.webp','.svg','.txt','.xml'))):
   response.headers['Cache-Control']='no-cache'
 response.headers['X-Content-Type-Options']='nosniff'
 response.headers['X-Frame-Options']='DENY'
 response.headers['Referrer-Policy']='strict-origin-when-cross-origin'
 response.headers['Permissions-Policy']='camera=(), microphone=(), geolocation=()'
 response.headers['Content-Security-Policy']="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'"
 if request.method=='GET' and response.status_code==200 and request.url.path in TRACKED_PAGES and request.headers.get('dnt')!='1' and request.headers.get('sec-gpc')!='1':
  await run_in_threadpool(record_view,request.url.path)
 return response
def record_view(path):
  try:
   with sqlite3.connect(DB,timeout=1) as c:
    c.execute('create table if not exists page_views (day text, path text, views integer, primary key(day,path))')
    c.execute("insert into page_views values(date('now'),?,1) on conflict(day,path) do update set views=views+1",(path,))
    c.execute("delete from page_views where day < date('now','-90 days')")
  except sqlite3.Error: pass
TRACKED_PAGES={'/','/index.html','/urbantwin.html','/stockpredict.html','/haqbol.html','/recruiter.html','/playground.html','/blog.html','/activity.html','/terminal.html','/assistant.html'}
DB=os.getenv('PORTFOLIO_DB',str(ROOT/'messages.db'))
class Message(BaseModel):
 name:str=Field(min_length=1,max_length=100)
 email:str=Field(min_length=3,max_length=254)
 message:str=Field(min_length=10,max_length=3000)
@app.post('/api/contact')
def contact(m:Message):
 if os.getenv('ENABLE_CONTACT_STORAGE','0')!='1': raise HTTPException(503,'Use the email link; durable contact storage is not configured')
 if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',m.email) or not m.name.strip() or len(m.message.strip())<10: raise HTTPException(422,'Invalid email')
 with sqlite3.connect(DB) as c:
  c.execute('create table if not exists messages (name text,email text,message text,created text default current_timestamp)')
  c.execute('insert into messages(name,email,message) values(?,?,?)',(m.name,m.email,m.message))
 return {'saved':True}
class Question(BaseModel):
 question:str=Field(min_length=1,max_length=500)
@app.post('/api/ask')
def ask(q:Question):
 return answer_question(q.question)
cache={}
@app.get('/api/github')
def github():
 if cache and time.time()-cache['time']<600:return cache['data']
 try:
  req=urllib.request.Request('https://api.github.com/users/samyak1hub/repos?per_page=100&sort=updated&direction=desc',headers={'User-Agent':'SamyakPortfolio'})
  with urllib.request.urlopen(req,timeout=8) as r: repos=json.load(r)
  data=[{k:r[k] for k in ('name','html_url','stargazers_count','forks_count','language','updated_at')} for r in repos if not r['fork']]
  cache.update(time=time.time(),data=data);return data
 except Exception:
  if cache.get('data'): return [dict(r,stale=True) for r in cache['data']]
  return json.loads((ROOT/'public'/'github-snapshot.json').read_text())
@app.get('/api/health')
def health(): return {'status':'ok','version':'3.0.0'}
def require_admin(credentials:HTTPBasicCredentials=Depends(security)):
 password=os.getenv('ADMIN_PASSWORD','')
 if not password or not secrets.compare_digest(credentials.username.encode(),b'admin') or not secrets.compare_digest(credentials.password.encode(),password.encode()):
  raise HTTPException(401,'Unauthorized',headers={'WWW-Authenticate':'Basic'})
@app.get('/api/admin/messages')
def messages(_=Depends(require_admin)):
 with sqlite3.connect(DB) as c:
  c.row_factory=sqlite3.Row
  c.execute('create table if not exists messages (name text,email text,message text,created text default current_timestamp)')
  return [dict(row) for row in c.execute('select * from messages order by rowid desc limit 100')]
@app.get('/api/admin/analytics')
def analytics(_=Depends(require_admin)):
 with sqlite3.connect(DB) as c:
  c.row_factory=sqlite3.Row
  c.execute('create table if not exists page_views (day text, path text, views integer, primary key(day,path))')
  pages=[dict(row) for row in c.execute("select path,sum(views) as views from page_views where day >= date('now','-29 days') group by path order by views desc")]
  daily=[dict(row) for row in c.execute("select day,sum(views) as views from page_views where day >= date('now','-29 days') group by day order by day")]
 return {'pages':pages,'daily':daily,'total':sum(p['views'] for p in pages),'storage':'ephemeral on free hosting'}
@app.get('/admin.html')
@app.get('/admin')
def admin(_=Depends(require_admin)):
 from fastapi.responses import FileResponse
 return FileResponse(ROOT/'public'/'admin.html',headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'})
app.mount('/', StaticFiles(directory=ROOT/'public',html=True),name='site')
