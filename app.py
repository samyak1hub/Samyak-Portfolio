from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.security import HTTPBasic, HTTPBasicCredentials
from collections import defaultdict, deque
from threading import Lock
import secrets, re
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
 response.headers['X-Content-Type-Options']='nosniff'
 response.headers['X-Frame-Options']='DENY'
 response.headers['Referrer-Policy']='strict-origin-when-cross-origin'
 return response
DB=os.getenv('PORTFOLIO_DB',str(ROOT/'messages.db'))
class Message(BaseModel):
 name:str=Field(min_length=1,max_length=100)
 email:str=Field(min_length=3,max_length=254)
 message:str=Field(min_length=10,max_length=3000)
@app.post('/api/contact')
def contact(m:Message):
 if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+',m.email) or not m.name.strip() or len(m.message.strip())<10: raise HTTPException(422,'Invalid email')
 with sqlite3.connect(DB) as c:
  c.execute('create table if not exists messages (name text,email text,message text,created text default current_timestamp)')
  c.execute('insert into messages(name,email,message) values(?,?,?)',(m.name,m.email,m.message))
 return {'saved':True}
class Question(BaseModel):
 question:str=Field(min_length=1,max_length=500)
@app.post('/api/ask')
def ask(q:Question):
 s=q.question.lower()
 for keys,answer in [(['urban','traffic','sumo','city'],'UrbanTwin AI uses React, FastAPI, MapLibre, SUMO and LightGBM. It forecasts congestion five minutes ahead using simulation data; real-world validation is pending.'),(['stock','finance','lstm'],'StockPredictAI is a Streamlit research dashboard with 15 modules, six trained LSTM models and 12 supported stocks.'),(['haq','wage','voice'],'HaqBol is a voice-first wage tracking prototype with Hindi support, balance enquiries and downloadable reports.'),(['education','degree','college'],'B.Tech Information Technology at KITS Ramtek, expected 2027.'),(['experience','intern'],'Web development intern at Bootcoding, January to March 2025.'),(['skill','python','language'],'Python, Java, JavaScript, SQL, React, NumPy, Pandas and machine learning.')]:
  if any(k in s for k in keys): return {'answer':answer}
 return {'answer':'I can answer questions about projects, skills, education and internship experience. For other questions, contact Samyak directly.'}
cache={}
@app.get('/api/github')
def github():
 if cache and time.time()-cache['time']<600:return cache['data']
 try:
  req=urllib.request.Request('https://api.github.com/users/samyak1hub/repos?per_page=100&sort=updated&direction=desc',headers={'User-Agent':'SamyakPortfolio'})
  with urllib.request.urlopen(req,timeout=8) as r: repos=json.load(r)
  data=[{k:r[k] for k in ('name','html_url','stargazers_count','forks_count','language','updated_at')} for r in repos if not r['fork']]
  cache.update(time=time.time(),data=data);return data
 except Exception: raise HTTPException(503,'GitHub temporarily unavailable')
@app.get('/api/health')
def health(): return {'status':'ok'}
@app.get('/api/admin/messages')
def messages(credentials:HTTPBasicCredentials=Depends(security)):
 password=os.getenv('ADMIN_PASSWORD','')
 if not password or not secrets.compare_digest(credentials.username.encode(),b'admin') or not secrets.compare_digest(credentials.password.encode(),password.encode()):
  raise HTTPException(401,'Unauthorized',headers={'WWW-Authenticate':'Basic'})
 with sqlite3.connect(DB) as c:
  c.row_factory=sqlite3.Row
  c.execute('create table if not exists messages (name text,email text,message text,created text default current_timestamp)')
  return [dict(row) for row in c.execute('select * from messages order by rowid desc limit 100')]
app.mount('/', StaticFiles(directory=ROOT/'public',html=True),name='site')
