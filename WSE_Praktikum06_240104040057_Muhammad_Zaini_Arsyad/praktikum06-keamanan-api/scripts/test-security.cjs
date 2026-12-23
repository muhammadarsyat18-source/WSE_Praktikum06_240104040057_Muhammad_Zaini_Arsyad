// Jalankan dari akar proyek. Hanya menguji proses anak lokal yang dibuat di sini.
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const { randomBytes } = require('node:crypto');
const assert = require('node:assert/strict');
const https = require('node:https');
const { parseEnv } = require('node:util');
const config = parseEnv(fs.readFileSync('.env', 'utf8'));
const ca = fs.readFileSync('certs/localhost.crt');
const rows = [];
const books = '/api/buku';
const input = require('../samples/buku-baru.json');
const bad = require('../samples/buku-salah.json');
let server;

async function start() {
  server = spawn(process.execPath, ['server.cjs'], {
    env: { ...process.env, ...config }, windowsHide: true, stdio: ['ignore','pipe','inherit']
  });
  await new Promise((ok, fail) => {
    server.once('error',fail);
    server.once('exit',()=>fail(Error('Gagal membuka 3443. Hentikan server manual dahulu.')));
    server.stdout.once('data',ok);
  });
}
async function stop() {
  if (server?.pid && server.exitCode === null && !server.signalCode) {
    const done = once(server, 'exit');
    server.kill();
    await done;
  }
}
function request(method, url, token, data, type='application/json', key) {
  const headers = {};
  if (key) headers['x-api-key'] = key;
  if (token) headers.Authorization = 'Bearer ' + token;
  const body = typeof data === 'string' ? data : JSON.stringify(data);
  if (body !== undefined) {
    headers['Content-Type'] = type;
    headers['Content-Length'] = Buffer.byteLength(body);
  }
  return new Promise((resolve,reject) => {
    const req = https.request({
      host: '127.0.0.1', servername: 'localhost', port: 3443, path: url,
      ca, agent: false, rejectUnauthorized: true, method, headers, signal: AbortSignal.timeout(6000)
    }, res => {
      let raw = '';
      res.setEncoding('utf8');
      res.on('error',reject);
      res.on('data', part => { raw += part; });
      res.on('end', () => {
        try {
          const json = raw && res.headers['content-type']?.includes('application/json') ? JSON.parse(raw) : {};
          resolve({ status:res.statusCode, headers:res.headers, raw, json, data:json.data });
        } catch (e) { reject(e); }
      });
    });
    req.on('error',reject);
    req.end(body);
  });
}
function check(id,name,expected,r,analysis,extra=true) {
  const actual = typeof r === 'string' ? r : [r.status,r.json.error?.code].filter(Boolean).join(' ');
  const pass = String(expected) === actual && extra === true;
  rows.push({id,name,expected:String(expected),actual,analysis,result:pass?'PASS':'FAIL'});
  console.log(rows.at(-1).result, id, name, '|', actual);
  if (!pass) throw Error('Periksa ' + id + ', harapan ' + expected);
}
function login(username,password,key=config.API_KEY) {
  return request('POST','/auth/login',null,{username,password},'application/json',key);
}
function tokenOf(r, role) {
  return r.data?.role === role && r.data.expires_in === 900 && r.data.token_type === 'Bearer'
    && /^[0-9a-f]{64}$/.test(r.data.access_token) && r.headers['cache-control']==='no-store';
}
async function main() {
  await start();
  const h = await request('GET','/health');
  check('U13','GET /health',200,h,'TLS terverifikasi dan status ok.',h.json.status==='ok' && !h.headers['x-powered-by'] && h.headers['x-content-type-options']==='nosniff');
  const spec = await request('GET','/openapi.json');
  const s = spec.json.components.securitySchemes;
  check('U14','GET /openapi.json',200,spec,'Dua skema akses tersedia.',spec.json.openapi==='3.1.0' && s.ClientApiKey.name==='x-api-key' && s.BearerAuth.scheme==='bearer' && Object.keys(spec.json.paths[books]).length===2 && Object.keys(spec.json.paths[books+'/{id}']).length===3);
  const ui = await request('GET','/docs/');
  check('U15','GET /docs/',200,ui,'HTML memuat Swagger UI.',ui.raw.includes('swagger-ui-bundle.js') && ui.headers['content-type'].includes('text/html'));
  check('U01','GET tanpa token','401 TOKEN_REQUIRED',await request('GET',books),'Katalog memerlukan sesi.');
  check('U02','API key keliru','401 INVALID_API_KEY',await login('admin',config.ADMIN_PASSWORD,'invalid'),'Kunci aplikasi ditolak.');
  check('U03','Kata sandi keliru','401 INVALID_CREDENTIALS',await login('admin','invalid'),'Login gagal tanpa membocorkan akun.');
  const reader = await login('pembaca',config.READER_PASSWORD);
  check('A01','Login pembaca',200,reader,'Role reader, umur 900 detik.',tokenOf(reader,'reader'));
  const r = reader.data.access_token;
  const list = await request('GET',books,r);
  check('A02','Reader membaca daftar',200,list,'Dua buku awal tersedia.',list.data.length===2);
  const q = await request('GET',books+'?q=KOTLIN',r);
  check('A03','Pencarian KOTLIN',200,q,'Satu judul cocok tanpa membedakan kapital.',q.data.length===1 && q.data[0].id===1);
  check('U05','Reader POST','403 FORBIDDEN',await request('POST',books,r,input),'Role reader hanya boleh membaca.');
  check('A04','Reader PUT','403 FORBIDDEN',await request('PUT',books+'/1',r,input),'Perubahan dibatasi untuk admin.');
  check('A05','Reader DELETE','403 FORBIDDEN',await request('DELETE',books+'/1',r),'Penghapusan ditolak.');
  const before = await request('GET',books+'/1',r);
  check('A06','Detail setelah ditolak',200,before,'Isi buku pertama tetap sama.',JSON.stringify(before.data)===JSON.stringify(list.data[0]));
  const admin = await login('admin',config.ADMIN_PASSWORD);
  check('A07','Login admin',200,admin,'Role admin, umur 900 detik.',tokenOf(admin,'admin'));
  const a = admin.data.access_token;
  const created = await request('POST',books,a,input);
  const loc = created.headers.location;
  check('A08','Admin POST',201,created,'Location sesuai ID hasil pembuatan.',loc===books+'/'+created.data.id && created.data.judul===input.judul);
  const get = await request('GET',loc,a);
  check('A09','Admin GET detail',200,get,'ID hasil POST dapat dibaca.',get.data.id===created.data.id);
  const edit = {judul:'Protokol HTTPS',tersedia:false};
  const put = await request('PUT',loc,a,edit);
  check('A10','Admin PUT',200,put,'Judul dan status diganti.',put.data.judul===edit.judul && put.data.tersedia===false);
  const seen = await request('GET',loc,r);
  check('A11','Reader GET hasil PUT',200,seen,'Perubahan terbaca lintas sesi.',seen.data.judul===edit.judul && seen.data.tersedia===false);
  const del = await request('DELETE',loc,a);
  check('A12','Admin DELETE',204,del,'Berhasil tanpa body.',del.raw==='');
  check('A13','GET setelah DELETE','404 BOOK_NOT_FOUND',await request('GET',loc,a),'Buku telah dihapus.');
  check('U06','tersedia berupa teks','400 INVALID_BOOK',await request('POST',books,a,bad),'Nilai wajib berupa boolean.');
  check('U07','GET ID abc','400 INVALID_ID',await request('GET',books+'/abc',r),'ID harus bilangan bulat positif.');
  check('U08','GET ID 999','404 BOOK_NOT_FOUND',await request('GET',books+'/999',r),'Format benar, buku tidak ada.');
  check('U09','Token acak','401 INVALID_TOKEN',await request('GET',books,randomBytes(32).toString('hex')),'Tidak ada sesi yang cocok.');
  check('U11','POST text/plain','415 UNSUPPORTED_MEDIA_TYPE',await request('POST',books,a,input,'text/plain'),'Server meminta application/json.');
  check('U12','Body melebihi 10 KB','413 PAYLOAD_TOO_LARGE',await request('POST',books,a,{...input,judul:'x'.repeat(11000)}),'Parser membatasi ukuran.');
  check('A14','Field id tambahan','400 INVALID_BOOK',await request('POST',books,a,{...input,id:7}),'Klien tidak boleh menetapkan ID.');
  check('A15','JSON rusak','400 INVALID_JSON',await request('POST',books,a,'{"judul":'),'Parser menolak sintaks.');
  check('A16','Query ganda','400 INVALID_QUERY',await request('GET',books+'?q=a&q=b',r),'q harus satu teks.');
  const out = await request('POST','/auth/logout',a);
  check('A17','Logout admin',204,out,'Sesi dihapus tanpa body.',out.raw==='');
  check('U10','Token setelah logout','401 INVALID_TOKEN',await request('GET',books,a),'Token lama tidak berlaku.');
  const other = await login('admin',config.ADMIN_PASSWORD);
  const saved = await request('POST',books,other.data.access_token,input);
  assert.equal(saved.status,201);
  assert.equal((await request('GET',saved.headers.location,r)).status,200);
  await stop();
  await start();
  check('A18','Sesi setelah restart','401 INVALID_TOKEN',await request('GET',books,r),'Map sesi kembali kosong.');
  const fresh = (await login('pembaca',config.READER_PASSWORD)).data.access_token;
  const after = await request('GET',saved.headers.location,fresh);
  check('A19','Buku setelah restart','404 BOOK_NOT_FOUND',after,'Daftar kembali ke dua buku awal.',JSON.stringify((await request('GET',books,fresh)).data)===JSON.stringify(list.data));
  // Uji batas sesi di proses penguji. Jam sistem dan server HTTPS tetap berjalan normal.
  Object.assign(process.env,config);
  const security = require('../src/security.cjs');
  const now = Date.now;
  let time = now(), value;
  try {
    Date.now = () => time;
    security.login({body:{username:'admin',password:config.ADMIN_PASSWORD}}, {set(){},json(b){value=b.data.access_token;}});
    const mock = {get:()=> 'Bearer '+value};
    time += 899999;
    let active = false;
    security.requireToken(mock,{},()=>{ active = true; });
    time++;
    assert.throws(()=>security.requireToken(mock,{},()=>{}),e=>{
      check('A20','TTL simulasi 900 detik','401 INVALID_TOKEN',e.status+' '+e.code,'Aktif pada 899999 ms, ditolak pada 900000 ms.',active);
      return true;
    });
  } finally { Date.now = now; }
  const statuses = [];
  const startTime = Date.now();
  for (let i=0;i<6;i++) statuses.push(await login('pembaca','invalid'));
  check('U04','Batas login ke-6','429 TOO_MANY_ATTEMPTS',statuses[5],'Lima respons 401 lalu satu 429 dalam 60 detik.',statuses.slice(0,5).every(x=>x.status===401) && Date.now()-startTime<60000);
  assert.equal(rows.filter(x=>x.id.startsWith('U')).length,15);
  console.log('HASIL:',rows.length+'/'+rows.length,'PASS | 0 FAIL');
  if (process.argv.includes('--save')) {
    fs.mkdirSync('evidence',{recursive:true});
    fs.writeFileSync('evidence/hasil.json',JSON.stringify(rows,null,2)+'\n');
  }
}
main().catch(e=>{console.error('FAIL',e.message);process.exitCode=1;}).finally(stop);
