import fs from "node:fs/promises";
import path from "node:path";
import { Workbook, FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const [input, out, retrieved] = process.argv.slice(2);
const data = JSON.parse((await fs.readFile(input, "utf8")).replace(/^\uFEFF/, ""));
const asDate = d => new Date(d + "T00:00:00Z");
const clean = v => typeof v === "string" && /^[=+@-]/.test(v) ? "'" + v : v;
const ink = "#14243A", teal = "#00776B", pale = "#E6F4F1";
const font = (color=ink, bold=false, size=10) => ({name:"Helvetica Neue", color, bold, size});
const col = n => String.fromCharCode(66+n);

for (const [lang, items] of Object.entries(data)) {
  const tr = (es,en) => lang==="es" ? es : en;
  const wb = Workbook.create();
  const checks = [];
  const views = tr("Vistas","Page views"), sessions = tr("Sesiones","Sessions");
  const users = tr("Usuarios activos","Active users"), scope = tr("Contenido","Content");
  const share = tr("Participación","Share");
  const summary = tr("Resumen","Summary");
  const site = items[0];
  function sheet(name, heading, widths, end) {
    const sh = wb.worksheets.add(name);
    const r = a => sh.getRange(a);
    sh.showGridLines = false;
    const last = col(widths.length-1);
    r("A1").format.columnWidth = 2;
    widths.forEach((w,i)=>r(col(i)+"2").format.columnWidth=w);
    const body = r("B2:"+last+end);
    body.format.font = font();
    body.format.rowHeight = 20;
    body.format.verticalAlignment = "center";
    r("B2").values = [[heading]];
    r("B2").format.font = font(ink,true,14);
    r("B2").format.rowHeight = 31;
    r("B2:"+last+"2").format.borders = {bottom:{style:"thin",color:"#99C8C3"}};
    r("B3").values = [[name]];
    r("B3").format.font = font(teal,true);
    r("B4").format.rowHeight = 7;
    checks.push({name,range:"A1:"+last+Math.min(end,48)});
    return {r,sh,last};
  }
  function band(r, address, headers) {
    const row = r(address);
    row.values = [headers];
    row.format.fill = ink;
    row.format.font = font("#FFFFFF",true);
    row.format.horizontalAlignment = "center";
    row.format.rowHeight = 30;
    row.format.wrapText = true;
    const marker = r("A"+address.match(/\d+/)[0]);
    marker.values = [["x"]];
    marker.format.font = font("#CDDBDF");
  }
  function table(name, headers, rows, widths, formats, note, ratios=false) {
    if (!rows.length) return;
    const end = 6+rows.length;
    const {r,sh,last}=sheet(name,"CinePosta    /    GA4",widths,end);
    r("B5").values=[[note]];
    r("B5").format.font=font("#48586B");
    r("B6:"+last+end).values=[headers,...rows.map(row=>row.slice(0,widths.length).map(clean))];
    const t=sh.tables.add("B6:"+last+end,true,"Traffic"+checks.length);
    t.style="TableStyleLight1";
    t.showFilterButton=true;
    band(r,"B6:"+last+"6",headers);
    formats.forEach((fmt,i)=>{
      if(!fmt) return;
      const range=r(col(i)+"7:"+col(i)+end);
      range.setNumberFormat(fmt);
      range.format.horizontalAlignment="right";
    });
    if(ratios) {
      r("D7:D"+end).formulas=rows.map(row=>[row[5]]);
      const cells=r("E7:E"+end);
      cells.formulas=rows.map((_,i)=>['=IF(OR(COUNT(C'+(i+7)+':D'+(i+7)+')<2,D'+(i+7)+'=0),"n.a.",C'+(i+7)+'/D'+(i+7)+')']);
      cells.format.font=font(teal,true);
    }
    if(end>20) sh.freezePanes.freezeRows(6);
    checks.at(-1).rows=rows;
  }
  const n=items.length;
  const {r}=sheet(summary,tr("CinePosta    /    Audiencia web","CinePosta    /    Web audience"),[42,17,17,16,16,20],18+4*n);
  r("B5").values=[["Google Analytics 4     /     Buenos Aires     /     "+tr("Consulta del ","Retrieved ")+retrieved]];
  r("B5").format.font=font("#465B70");
  band(r,"B7:G7",[scope,tr("Desde","From"),tr("Hasta","Through"),views,sessions,users]);
  const textRows=[];
  items.forEach((a,i)=>{
    const j=8+i;
    r("B"+j+":G"+j).values=[[clean(a.title),...a.dates.map(asDate),...(a.totals??["—","—","—"])]];
    r("B"+j).format.wrapText=true;
    r("B"+j).format.rowHeight=32;
    const window=[];
    if(a.first30){
      const finish=new Date(asDate(a.published).getTime()+29*86400000).toISOString().slice(0,10);
      const days=1+(asDate(a.dates[1])-asDate(a.dates[0]))/86400000;
      window.push(tr("Primeros 30 días","First 30 days")+"    "+a.published+" – "+finish+"     "+days+tr(" días con medición"," days tracked"));
    }
    textRows.push([a.title,"https://www.cineposta.com.ar"+a.path,...window,...a.notes]);
  });
  r("C8:D"+(7+n)).setNumberFormat("yyyy-mm-dd");
  r("E8:G"+(7+n)).setNumberFormat("#,##0");
  r("C8:G"+(7+n)).format.horizontalAlignment="right";
  r("B8:G8").format.fill=pale;
  r("B8:G8").format.font=font(teal,true);
  let j=9+n;
  if(site.totals){
    band(r,"B"+j+":C"+j,[site.title,tr("Valor","Value")]);
    const ratio=(a,b)=>'=IF(OR(COUNT('+a+','+b+')<2,'+b+'=0),"n.a.",'+a+'/'+b+')';
    function metric(label,value,fmt){
      j++;
      r("B"+j).values=[[label]];
      const cell=r("C"+j);
      if(typeof value==="string")cell.formulas=[[value]];
      else cell.values=[[value]];
      cell.format.horizontalAlignment="right";
      cell.setNumberFormat(fmt);
    }
    metric(tr("Vistas por sesión","Views per session"),ratio("E8","F8"),"0.00");
    if(site.engaged!=null){
      metric(tr("Sesiones con interacción","Engaged sessions"),site.engaged,"#,##0");
      metric(tr("Tasa de interacción","Engagement rate"),ratio("C"+j,"F8"),"0.0%");
    }
    j+=2;
  }
  for(const [title,...lines] of textRows){
    r("B"+j+":G"+j).format.fill=pale;
    r("B"+j).values=[[clean(title)]];
    r("B"+j).format.font=font(teal,true);
    for(const line of lines){
      j++;
      r("B"+j+":G"+j).merge();
      r("B"+j).values=[[clean(line)]];
      r("B"+j).format.wrapText=true;
      r("B"+j).format.rowHeight=18*Math.ceil(line.length/95);
    }
    j+=2;
  }
  const period=site.dates.join(" – ");
  const count="#,##0";
  table(tr("Tráfico diario","Daily traffic"),[tr("Fecha","Date"),views,sessions],(site.daily??[]).map(([d,...v])=>[asDate(d),...v]),[44,27,27],["yyyy-mm-dd",count,count],
    tr("Usá el total de sesiones de GA4 para el período. La suma diaria puede diferir.","Use the GA4 period total for sessions. Daily counts may not add up to it."));
  for(const [key,name,dimension,measure,index] of [
    ["countries",tr("Países","Countries"),tr("País","Country"),views,0],
    ["channels",tr("Canales","Channels"),tr("Canal","Channel"),sessions,1],
    ["devices",tr("Dispositivos","Devices"),tr("Dispositivo","Device"),users,2],
    ["languages",tr("Idiomas","Languages"),tr("Idioma del dispositivo","Device language"),users,2],
    ["pages",tr("Páginas","Pages"),tr("Ruta","Path"),views,0]
  ]){
    const rows=items.flatMap((a,i)=>(a[key]??[]).map(([label,value])=>[label,value,null,null,a.title,"="+summary+"!$"+"EFG"[index]+"$"+(8+i)]));
    table(name,[dimension,measure,tr("Total del contenido","Content total"),share,scope],rows,
      [key==="pages"?62:31,20,23,20,42],[null,count,count,"0.0%",null],
      key==="pages"?tr("Selección de páginas por vistas","Selected pages by views")+"    "+period:
      tr("Porcentaje sobre el total de cada contenido en su período medido.","Share of each content total over its measured period."),true);
  }
  table(tr("Detalle","Details"),[scope,tr("Medida","Measure"),tr("Categoría","Category"),tr("Valor","Value")],
    items.flatMap(a=>[...(a.extra??[]),["GA4",a.kpis??[]]].flatMap(([name,rows])=>rows.map(([k,v])=>[a.title,name,k,v]))),
    [42,38,40,22],[],tr("Métricas adicionales","Additional metrics"));
  wb.recalculate();
  const file=path.join(out,"CinePosta-"+lang.toUpperCase()+".xlsx");
  await (await SpreadsheetFile.exportXlsx(wb)).save(file);
  const copy=await SpreadsheetFile.importXlsx(await FileBlob.load(file));
  for(const [i,check] of checks.entries()){
    const sh=copy.worksheets.getItemAt(i);
    if(sh.name!==check.name || sh.getRange("B3").values[0][0]!==check.name) throw Error(check.name);
    if(check.rows && sh.getRange("C7").values[0][0]!==clean(check.rows[0][1])) throw Error("Data mismatch "+check.name);
    if(process.env.CP_PREVIEW){
      const png=await wb.render({sheetName:check.name,range:check.range,scale:1,format:"png"});
      await fs.writeFile(path.join(process.env.CP_PREVIEW,lang+i+".png"),new Uint8Array(await png.arrayBuffer()));
    }
  }
  if(site.totals){
    const sh=copy.worksheets.getItemAt(0);
    if(sh.getRange("E8:G8").values[0].join()!==site.totals.join())throw Error("Totals mismatch");
    const result=sh.getRange("C"+(10+n));
    if(!result.formulas[0][0]) throw Error("Missing formula");
    for(const value of [0,2,null]){
      sh.getRange("F8").values=[[value]];
      copy.recalculate();
      if(result.values[0][0] !== (value?site.totals[0]/value:"n.a.")) throw Error("Recalculation error");
    }
  }
}
