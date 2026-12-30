from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from threading import Lock
from starlette.concurrency import run_in_threadpool
from admin_auth import verify_password
from fastapi.exceptions import RequestValidationError
import re, posixpath, mimetypes
from portfolio_assistant import answer_question
from security_controls import BoundedRateLimiter, load_page_script_hashes, security_headers
from urllib.parse import urlsplit
from starlette.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from pathlib import Path
import sqlite3, os, urllib.request, json, time
ROOT=Path(__file__).parent
# Python slim images may lack the OS MIME database; WebP must still be served as an image.
mimetypes.add_type('image/webp', '.webp')
app=FastAPI(debug=False, title='Samyak Portfolio', docs_url=None, redoc_url=None, openapi_url=None)
@app.exception_handler(RequestValidationError)
async def invalid_input(request, exc):
 return JSONResponse({'detail':'Invalid request fields'}, status_code=422, headers={'Cache-Control':'no-store'})

limiter=BoundedRateLimiter()
security=HTTPBasic()
PAGE_HASHES=load_page_script_hashes(ROOT)
ADMIN_ROUTES={'/admin','/admin.html','/api/admin/messages','/api/admin/analytics'}
POST_LIMITS={'/api/contact':3,'/api/ask':20}

def allowed_origin(origin, host):
 try:
  url=urlsplit(origin)
  return url.scheme in ('http','https') and url.netloc == host and not (url.path or url.query or url.fragment or url.username or url.password)
 except ValueError:
  return False

@app.middleware('http')
async def protect(request, call_next):
 path=request.url.path
 normalized='/' + posixpath.normpath(path).lstrip('/')
 admin=normalized in ADMIN_ROUTES or normalized.startswith('/api/admin/')
 client=request.client.host if request.client else 'unknown'
 def reject(detail, status):
  return security_headers(JSONResponse({'detail':detail},status_code=status,headers={'Cache-Control':'no-store'}),admin=admin)
 # Only registered actions allocate client buckets. Never trust arbitrary path keys.
 if any(part != '.' and part.startswith('.') for part in path.split('/')):
  return reject('Not found',404)
 if admin and request.headers.get('sec-fetch-site') == 'cross-site':
  return reject('Not found',404)
 if path in ADMIN_ROUTES:
  if not limiter.allow((client,'admin'),60):
   return reject('Try again later',429)
 if request.method=='POST' and path in POST_LIMITS:
  length=request.headers.get('content-length','')
  if not length.isascii() or not length.isdigit() or len(length)>5 or int(length)>16000:
   return reject('Invalid request size',413)
  if request.headers.get('content-type','').split(';')[0].strip().lower() != 'application/json':
   return reject('Expected JSON',415)
  if request.headers.get('sec-fetch-site') == 'cross-site':
   return reject('Cross-site request',403)
  origin=request.headers.get('origin')
  if origin and not allowed_origin(origin,request.headers.get('host','')):
   return reject('Origin rejected',403)
  if not limiter.allow((client,path),POST_LIMITS[path]):
   return reject('Try again later',429)
 response=await call_next(request)
 # Keep personal/public profile content fresh across releases. Only versioned,
 # content-hashed preview images get a positive freshness lifetime.
 if request.method in ('GET','HEAD') and response.status_code in (200,206,304):
  path=normalized
  if re.fullmatch(r'/(portrait|urbantwin|stockpredict|haqbol)-(320|480|640|1200)\.[0-9a-f]{12}\.webp',path):
   response.headers['Cache-Control']='public, max-age=86400'
  elif path=='/resume.pdf':
   response.headers['Cache-Control']='no-store'
  elif path in TRACKED_PAGES or (not path.startswith('/api/') and path not in ('/admin','/admin.html') and path.endswith(('.js','.css','.json','.webp','.svg','.txt','.xml'))):
   response.headers['Cache-Control']='no-cache'
 # Only reviewed local page scripts are allowed inline. Error responses have no hashes.
 security_headers(response,admin=admin,script_hashes=PAGE_HASHES.get(normalized,()) if response.status_code==304 or response.headers.get('content-type','').startswith('text/html') else (),same_origin_frame=(normalized=='/dragon.html'))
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
if any(Path(DB).resolve().is_relative_to((ROOT / folder).resolve()) for folder in ('public','docs')):
 raise RuntimeError('Database must be outside the public directories')

class Form(BaseModel):
 model_config={'extra':'forbid','str_strip_whitespace':True}

 @field_validator('*')
 @classmethod
 def plain_text(cls, value, info):
  allowed='\n\r\t' if info.field_name=='message' else ''
  if any(not ch.isprintable() and ch not in allowed for ch in value):
   raise ValueError('Invalid control character')
  return value

class Message(Form):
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
class Question(Form):
 question:str=Field(min_length=1,max_length=500)
@app.post('/api/ask')
def ask(q:Question):
 return answer_question(q.question)
cache={}
github_refresh=Lock()
github_snapshot=json.loads((ROOT/'public'/'github-snapshot.json').read_text())

def github_fallback():
 data=cache.get('data')
 if data is not None: return [dict(r,stale=True) for r in data]
 return github_snapshot

@app.get('/api/github')
def github():
 now=time.monotonic()
 if cache.get('data') is not None and now-cache['time']<600:return cache['data']
 if now<cache.get('retry_after',0): return github_fallback()
 if not github_refresh.acquire(blocking=False): return github_fallback()
 try:
  now=time.monotonic()
  if cache.get('data') is not None and now-cache['time']<600:return cache['data']
  if now<cache.get('retry_after',0):return github_fallback()
  try:
   req=urllib.request.Request('https://api.github.com/users/samyak1hub/repos?per_page=100&sort=updated&direction=desc',headers={'User-Agent':'SamyakPortfolio'})
   with urllib.request.urlopen(req,timeout=8) as r: repos=json.load(r)
   data=[{k:r[k] for k in ('name','html_url','stargazers_count','forks_count','language','updated_at')} for r in repos if not r['fork']]
   cache.update(time=time.monotonic(),data=data)
   cache.pop('retry_after',None)
   return data
  except Exception:
   cache['retry_after']=time.monotonic()+60
   return github_fallback()
 finally:
  github_refresh.release()
@app.get('/api/health')
def health():
 commit=os.getenv('RENDER_GIT_COMMIT') or os.getenv('PORTFOLIO_RELEASE_SHA','')
 if not re.fullmatch(r'[0-9a-f]{40}',commit): commit=None
 return JSONResponse({'status':'ok','version':'3.0.0','commit':commit},headers={'Cache-Control':'no-store'})
def require_admin(credentials:HTTPBasicCredentials=Depends(security)):
 record=os.getenv('ADMIN_PASSWORD_HASH','')
 if credentials.username!='admin' or not verify_password(credentials.password,record):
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
 return FileResponse(ROOT/'private'/'admin.html',headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex'})
class DualStaticFiles(StaticFiles):
 def lookup_path(self,path:str):
  if path not in ('', '.') and Path(path).suffix.lower() not in {'.html','.css','.js','.json','.jpg','.mp4','.pdf','.png','.svg','.ttf','.webp','.xml','.txt','.md'}:
   return '',None
  full_path,stat_result=super().lookup_path(path)
  if stat_result is not None:
   return full_path,stat_result
  public_root=(ROOT/'public').resolve()
  fallback=(public_root/path.lstrip('/')).resolve()
  if fallback.is_relative_to(public_root) and fallback.is_file():
   return str(fallback),fallback.stat()
  return full_path,stat_result

app.mount('/', DualStaticFiles(directory=ROOT/'docs',html=True),name='site')
