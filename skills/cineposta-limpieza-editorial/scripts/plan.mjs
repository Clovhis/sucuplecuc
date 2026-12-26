import { execFileSync } from 'node:child_process';
import { readFileSync, lstatSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

const git = (args, input) => execFileSync('git', args, { encoding: 'utf8', input, maxBuffer: 64 * 1024 ** 2 });
if (resolve(git(['rev-parse','--show-toplevel']).trim()) !== process.cwd()) throw Error('Ejecutar desde la raíz del repo');
const head = git(['rev-parse','HEAD']).trim();
const files = git(['ls-files','-z']).split('\0').filter(Boolean);
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());
const age = date => (Date.parse(today) - Date.parse(date)) / 86400000;
const read = file => readFileSync(file,'utf8');
const notes = files.filter(f => /^src\/data\/editorials\/[^/]+\.json$/.test(f)).map(file => {
  const raw = read(file);
  const {slug,date,content,movieSlug,featured} = JSON.parse(raw);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || file !== 'src/data/editorials/'+slug+'.json' ||
      !/^\d{4}-\d\d-\d\d$/.test(date) || new Date(date).toISOString().slice(0,10)!==date ||
      !Array.isArray(content)) throw Error(file);
  return {file,slug,date,featured,raw,linked: Boolean(movieSlug || content.some(b=>b.type==='movieLink') || /(?:cineposta\.com\.ar|["(\s])\/peliculas?\//i.test(raw))};
}).sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
if (!notes.length) throw Error('No hay editoriales');
const visible = new Set([...notes.filter(n=>age(n.date)>=0 && age(n.date)<30).slice(0,6),
  ...[...notes].sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)).slice(0,6)]);
const pool = notes.filter(n=>age(n.date)>=20 && !n.linked);
const receipts = new Set(files.filter(f=>/^reports\/daily-editorial\/[^/]+\.json$/.test(f)).map(f=>JSON.parse(read(f)).slug));
const refs = new Map(pool.map(n=>[n.slug,[]]));
if (pool.length) {
  let matches = '';
  try {
    matches = git(['grep','-I','-i','-F','-l','-z','-f','-','--','.',':(exclude)reports/**',':(exclude)docs/reports/**'],
      pool.map(n=>n.slug).join('\n')+'\n');
  } catch (e) { if (e.status!==1) throw e; }
  for (const f of matches.split('\0').filter(Boolean)) {
    const text = read(f).toLowerCase();
    for (const n of pool) if (f!==n.file && text.includes(n.slug)) refs.get(n.slug).push(f);
  }
}
const candidates = [], blocked = [];
for (const n of pool) {
  const reasons = refs.get(n.slug);
  if (visible.has(n)) reasons.push('Home/Radar');
  if (receipts.has(n.slug)) reasons.push('Recibo de revisión');
  const prefix = 'public/assets/editorial/'+n.slug+'/';
  const media = files.filter(f=>f.startsWith(prefix) && /^[a-z0-9_-]+\.(webp|avif|jpg|jpeg|png|mp4|webm|mov)$/i.test(f.slice(prefix.length)) && n.raw.includes(f.slice(7)));
  const paths = [n.file,...media];
  const bytes = paths.reduce((total,f)=>total+lstatSync(f).size,0);
  const row = {slug:n.slug,date:n.date,bytes};
  if (reasons.length) blocked.push({...row,reasons});
  else candidates.push({...row,paths});
}
const plan = {today,head,total:notes.length,eligible:pool.length,bytes:candidates.reduce((s,n)=>s+n.bytes,0),candidates,blocked};
const id = createHash('sha256').update(JSON.stringify(plan)).digest('hex');
const [mode,token,report,...slugs] = process.argv.slice(2);
if (!mode) console.log(JSON.stringify({id,...plan},null,2));
else {
  if (mode!=='--apply' || token!==id || !slugs.length || new Set(slugs).size!==slugs.length ||
      slugs.some(s=>!candidates.some(n=>n.slug===s))) throw Error('Plan vencido o selección inválida');
  const ga = JSON.parse(read(report));
  const ago = days => new Date(Date.parse(today)-days*86400000).toISOString().slice(0,10);
  if (ga.property !== '568018423' || ga.start !== ago(20) || ga.end !== ago(1) ||
      ga.complete !== true || !Array.isArray(ga.paths) || !ga.paths.length ||
      ga.paths.some(p=>typeof p !== 'string' || !p.startsWith('/editorial/')) ||
      slugs.some(s=>ga.paths.some(p=>decodeURIComponent(p).toLowerCase().split(/[/?#]/).includes(s))))
    throw Error('Audiencia sin verificar o con visitas');
  if (git(['status','--porcelain','--untracked-files=all']) || git(['branch','--show-current']).trim() === 'main' ||
      !git(['branch','--show-current']).trim()) throw Error('Usar una rama de trabajo limpia');
  const paths = candidates.filter(n=>slugs.includes(n.slug)).flatMap(n=>n.paths);
  for (const f of paths) {
    let path = '';
    for (const part of f.split('/')) {
      path = path ? path+'/'+part : part;
      if (lstatSync(path).isSymbolicLink()) throw Error(path);
    }
    if (!lstatSync(f).isFile()) throw Error(f);
  }
  console.log(git(['--literal-pathspecs','rm','--pathspec-from-file=-','--pathspec-file-nul'],paths.join('\0')+'\0'));
}
