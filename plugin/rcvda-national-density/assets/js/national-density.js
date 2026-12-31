/* RCVDA National VCFSE Density dashboard - front end. Hand-built, no external libraries.
 * GSS-keyed LAD choropleth of active based-in VCFSE organisations per 10,000 people for every
 * English local authority (2026 boundaries), a sortable league table with Tees Valley located,
 * KPI tiles and copy-ready sourced sentences for bids. Data live from jsDelivr with a bundled
 * fallback. Sequential density ramp (VCFSE density blue), floor anchored to the map background
 * in both light and dark mode; theme-aware tooltips via dedicated --tip-bg/--tip-ink tokens. */
(function(){
"use strict";
var NS="http://www.w3.org/2000/svg";
var TV=["E06000001","E06000002","E06000003","E06000004","E06000005"];
var TVSET={}; TV.forEach(function(c){TVSET[c]=1;});
var VRAMP_L=["#eef3f9","#a7c1d9","#4576b0","#033e8c"];
var VRAMP_D=["#0f1b30","#1d4e79","#3f86c4","#8fc3f0"];
var NCLASS=6;
var SRC=[
 ["Charity Commission for England & Wales","https://register-of-charities.charitycommission.gov.uk/en/register/full-register-download"],
 ["Companies House","https://download.companieshouse.gov.uk/en_output.html"],
 ["FCA Mutuals Public Register","https://mutuals.fca.org.uk/"],
 ["HMRC CASC register","https://www.gov.uk/government/publications/community-amateur-sports-clubs-casc-registered-with-hmrc"],
 ["ONS Postcode Directory","https://geoportal.statistics.gov.uk/"],
 ["ONS Local Authority Districts","https://geoportal.statistics.gov.uk/"],
 ["ONS mid-year population estimates","https://www.nomisweb.co.uk/"],
 ["RCVDA England VCFSE density","https://github.com/rcvda/england-vcse-density"]
];

function el(t,a){var e=document.createElementNS(NS,t);if(a)for(var k in a)e.setAttribute(k,a[k]);return e;}
function cvar(n,fb){var v="";try{v=getComputedStyle(document.documentElement).getPropertyValue(n).trim();}catch(e){}return v||fb;}
function dark(){var t=document.documentElement.getAttribute("data-theme");if(t)return t==="dark";return !!(window.matchMedia&&matchMedia("(prefers-color-scheme:dark)").matches);}
function esc(s){return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function commas(n){return n==null?"\u2014":Number(n).toLocaleString();}
function num1(v){return v==null?"\u2014":(Math.round(v*10)/10);}
function hx(h){h=h.replace("#","");return[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
function lerp(st,t){t=Math.max(0,Math.min(1,t));var x=t*(st.length-1),i=Math.min(st.length-2,Math.floor(x)),f=x-i,a=hx(st[i]),b=hx(st[i+1]);return"rgb("+Math.round(a[0]+(b[0]-a[0])*f)+","+Math.round(a[1]+(b[1]-a[1])*f)+","+Math.round(a[2]+(b[2]-a[2])*f)+")";}

var TIP;
function tipEl(){if(!TIP){TIP=document.createElement("div");TIP.className="letip";document.body.appendChild(TIP);}return TIP;}
function tipShow(e,h){var t=tipEl();t.innerHTML=h;t.style.opacity="1";tipMove(e);}
function tipMove(e){if(!TIP)return;var x=e.clientX+14,y=e.clientY+14,w=TIP.offsetWidth,h=TIP.offsetHeight;if(x+w>innerWidth)x=e.clientX-w-14;if(y+h>innerHeight)y=e.clientY-h-14;TIP.style.left=x+"px";TIP.style.top=y+"px";}
function tipHide(){if(TIP)TIP.style.opacity="0";}
function hover(node,h){node.addEventListener("mouseenter",function(e){tipShow(e,h);});node.addEventListener("mousemove",tipMove);node.addEventListener("mouseleave",tipHide);}
function loadJSON(src,fb){return fetch(src,{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return fb?fetch(fb,{cache:"no-store"}).then(function(r){return r.json();}):Promise.reject();});}

function eachCoord(g,cb){function r(ring){ring.forEach(function(c){cb(c[0],c[1]);});}if(g.type==="Polygon")g.coordinates.forEach(r);else if(g.type==="MultiPolygon")g.coordinates.forEach(function(p){p.forEach(r);});}
function makeProj(geo,W,H,pad){var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;geo.features.forEach(function(f){eachCoord(f.geometry,function(lo,la){if(lo<mnx)mnx=lo;if(lo>mxx)mxx=lo;if(la<mny)mny=la;if(la>mxy)mxy=la;});});var k=Math.cos((mny+mxy)/2*Math.PI/180),lonS=(mxx-mnx)*k,latS=(mxy-mny),iw=W-2*pad,ih=H-2*pad,s=Math.min(iw/lonS,ih/latS),ox=pad+(iw-lonS*s)/2,oy=pad+(ih-latS*s)/2;return function(lo,la){return[ox+(lo-mnx)*k*s,oy+(mxy-la)*s];};}
function pathD(g,proj){var d="";function r(ring){ring.forEach(function(c,i){var p=proj(c[0],c[1]);d+=(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1);});d+="Z";}if(g.type==="Polygon")g.coordinates.forEach(r);else if(g.type==="MultiPolygon")g.coordinates.forEach(function(p){p.forEach(r);});return d;}

function quantileBreaks(vals,n){var s=vals.slice().sort(function(a,b){return a-b;});var br=[];for(var i=1;i<n;i++){var q=s[Math.floor(i/n*s.length)];br.push(q);}return br;}
function classOf(v,br){if(v==null)return -1;for(var i=0;i<br.length;i++){if(v<br[i])return i;}return br.length;}
function rampCol(cls){var r=dark()?VRAMP_D:VRAMP_L;return cls<0?(dark()?"#243246":"#e9edf3"):lerp(r,cls/(NCLASS-1));}

function kpi(k,v,n){var d=document.createElement("div");d.className="kpi";d.innerHTML='<span class="k">'+esc(k)+'</span><span class="v">'+v+'</span><span class="n">'+n+'</span>';return d;}

function render(host,data,geo){
  host.innerHTML="";
  var lads=data.lads.filter(function(l){return l.density_per_10k!=null;});
  lads.sort(function(a,b){return b.density_per_10k-a.density_per_10k;});
  var rank={},i; for(i=0;i<lads.length;i++)rank[lads[i].gss]=i+1;
  var N=lads.length;
  var byGss={}; data.lads.forEach(function(l){byGss[l.gss]=l;});
  var engD=data.england.density_per_10k;
  var breaks=quantileBreaks(lads.map(function(l){return l.density_per_10k;}),NCLASS);

  var title=host.getAttribute("data-title");
  if(title){var h1=document.createElement("h1");h1.textContent=title;host.appendChild(h1);}
  var lede=document.createElement("p");lede.className="lede";
  lede.textContent="Active, based-in registered VCFSE organisations per 10,000 people for every English local authority, counted on the same four-register basis as RCVDA\u2019s State of the Sector. Organisations are placed by their registered-office postcode, so they count where they register. England averages "+num1(engD)+" per 10,000.";
  host.appendChild(lede);

  var kpis=document.createElement("div");kpis.className="kpis";
  kpis.appendChild(kpi("England density",num1(engD),commas(data.england.active_total)+" active organisations \u00f7 "+commas(data.england.population_mid2025)+" people"));
  var tvvals=TV.map(function(c){return byGss[c]&&byGss[c].density_per_10k;}).filter(function(x){return x!=null;});
  var tvmin=Math.min.apply(null,tvvals),tvmax=Math.max.apply(null,tvvals);
  kpis.appendChild(kpi("Tees Valley",num1(tvmin)+"\u2013"+num1(tvmax),"all five boroughs below the England average"));
  var tvranks=TV.map(function(c){return rank[c];}).filter(Boolean);
  var rmin=Math.min.apply(null,tvranks),rmax=Math.max.apply(null,tvranks);
  kpis.appendChild(kpi("Tees Valley rank",rmin+"\u2013"+rmax,"of "+N+" English LADs \u2014 the lowest fifth for VCFSE density"));
  kpis.appendChild(kpi("Local authorities",commas(N),"English LADs, 2026 boundaries (GSS-keyed)"));
  host.appendChild(kpis);

  var grid=document.createElement("div");grid.className="grid";host.appendChild(grid);

  /* ---- map panel ---- */
  var mp=document.createElement("div");mp.className="panel";grid.appendChild(mp);
  mp.innerHTML='<h3>VCFSE density by local authority</h3><p class="sub">Each authority shaded by organisations per 10,000 people \u2014 darker is denser. Tees Valley boroughs are outlined. Six equal-count bands (sextiles).</p>';
  var W=720,H=820,pad=8;
  var proj=makeProj(geo,W,H,pad);
  var svg=el("svg",{viewBox:"0 0 "+W+" "+H,preserveAspectRatio:"xMidYMid meet",class:"chart",role:"img","aria-label":"English local authorities by VCFSE density per 10,000 people"});
  geo.features.forEach(function(f){
    var gss=f.properties.LAD26CD,rec=byGss[gss],v=rec?rec.density_per_10k:null;
    var p=el("path",{d:pathD(f.geometry,proj),fill:rampCol(classOf(v,breaks)),stroke:(dark()?"#0b1526":"#ffffff"),"stroke-width":"0.4"});
    if(TVSET[gss]){p.setAttribute("stroke",cvar("--n-ink",dark()?"#e8eef6":"#0e1f40"));p.setAttribute("stroke-width","1.6");}
    var tip=rec?("<b>"+esc(rec.name)+"</b><br>"+commas(rec.active_total)+" registered organisations \u2014 "+num1(v)+" per 10,000<br>rank "+rank[gss]+" of "+N+(TVSET[gss]?" \u00b7 Tees Valley":"")):("<b>"+esc(f.properties.LAD26NM)+"</b><br>no data");
    hover(p,tip);
    svg.appendChild(p);
  });
  mp.appendChild(svg);
  var leg=document.createElement("div");leg.className="legend";
  var row='<div class="declegend"><span class="leglab">lower</span>';
  for(var c=0;c<NCLASS;c++){row+='<i style="background:'+rampCol(c)+'"></i>';}
  row+='<span class="leglab">higher</span></div>';
  var labs="bands (per 10,000): <"+num1(breaks[0]);
  for(var b=1;b<breaks.length;b++)labs+=", "+num1(breaks[b-1])+"\u2013"+num1(breaks[b]);
  labs+=", \u2265"+num1(breaks[breaks.length-1]);
  leg.innerHTML=row+'<div class="legsub">'+labs+'. A few central-London authorities run very high because organisations register there; the bands are equal-count so the rest of the country stays readable.</div>';
  mp.appendChild(leg);
  mp.insertAdjacentHTML("beforeend",'<p class="src">'+srcLine()+'</p>');

  /* ---- table panel ---- */
  var tp=document.createElement("div");tp.className="panel";grid.appendChild(tp);
  tp.innerHTML='<h3>League table</h3><p class="sub">Every English local authority by VCFSE density. Click a heading to sort; search to filter. Tees Valley highlighted.</p>';
  var bar=document.createElement("div");bar.className="tbar";
  bar.innerHTML='<input class="search" type="search" placeholder="Filter local authorities\u2026" aria-label="Filter local authorities"><button class="jumpbtn" type="button">Jump to Tees Valley</button>';
  tp.appendChild(bar);
  var wrap=document.createElement("div");wrap.className="tablewrap";tp.appendChild(wrap);
  var cols=[["rank","#",0,"num"],["name","Local authority",0,"txt"],["density_per_10k","per 10k",1,"num"],["active_total","Orgs",0,"num"],["population_mid2025","Population",0,"num"]];
  var sortKey="density_per_10k",sortDir=-1;
  var rowsData=lads.map(function(l){return{gss:l.gss,rank:rank[l.gss],name:l.name,density_per_10k:l.density_per_10k,active_total:l.active_total,population_mid2025:l.population_mid2025,tv:!!TVSET[l.gss]};});
  function draw(filter){
    var tbl=el2("table");tbl.className="ndtable";
    var thead=el2("thead"),htr=el2("tr");
    cols.forEach(function(cl){var th=el2("th");th.textContent=cl[1];if(cl[3]==="txt")th.className="lft";if(cl[0]===sortKey)th.setAttribute("aria-sort",sortDir<0?"descending":"ascending");th.addEventListener("click",function(){if(sortKey===cl[0])sortDir=-sortDir;else{sortKey=cl[0];sortDir=(cl[3]==="txt")?1:-1;}draw(bar.querySelector(".search").value);});htr.appendChild(th);});
    thead.appendChild(htr);tbl.appendChild(thead);
    var tb=el2("tbody");
    var rows=rowsData.slice();
    if(filter){var q=filter.toLowerCase();rows=rows.filter(function(r){return r.name.toLowerCase().indexOf(q)>=0;});}
    rows.sort(function(a,b){var x=a[sortKey],y=b[sortKey];if(typeof x==="string")return sortDir*x.localeCompare(y);return sortDir*((x||0)-(y||0));});
    rows.forEach(function(r){var tr=el2("tr");if(r.tv)tr.className="tv";
      tr.appendChild(td(r.rank,0));
      var nm=td((r.tv?'<span class="dot"></span>':"")+esc(r.name),1);nm.className="lft";nm.innerHTML=(r.tv?'<span class="dot"></span>':"")+esc(r.name);tr.appendChild(nm);
      tr.appendChild(td(num1(r.density_per_10k),0));
      tr.appendChild(td(commas(r.active_total),0));
      tr.appendChild(td(commas(r.population_mid2025),0));
      tb.appendChild(tr);});
    tbl.appendChild(tb);
    wrap.innerHTML="";wrap.appendChild(tbl);
  }
  function el2(t){return document.createElement(t);}
  function td(v,left){var c=document.createElement("td");if(left)c.className="lft";c.innerHTML=v;return c;}
  draw("");
  bar.querySelector(".search").addEventListener("input",function(){draw(this.value);});
  bar.querySelector(".jumpbtn").addEventListener("click",function(){var r=wrap.querySelector("tr.tv");if(r)r.scrollIntoView({block:"center",behavior:"smooth"});});
  tp.insertAdjacentHTML("beforeend",'<p class="src">Registered-office basis; placed-only. '+srcLine()+'</p>');

  /* ---- copy-ready sentences ---- */
  var sh=document.createElement("div");sh.className="sents";host.appendChild(sh);
  function sentence(gss){var l=byGss[gss];if(!l)return null;return l.name+" has "+commas(l.active_total)+" registered VCFSE organisations \u2014 "+num1(l.density_per_10k)+" per 10,000 people \u2014 against an England average of "+num1(engD)+", ranking "+rank[gss]+" of "+N+" English local authorities (RCVDA, England VCFSE density by local authority, "+(data.generated||"")+"; active based-in organisations on a registered-office basis).";}
  TV.forEach(function(gss){var txt=sentence(gss);if(!txt)return;var card=document.createElement("div");card.className="sent";card.innerHTML='<span class="sent-h">'+esc(byGss[gss].name)+'</span><span class="sent-t">'+esc(txt)+'</span>';var btn=document.createElement("button");btn.className="copybtn";btn.type="button";btn.textContent="Copy";btn.addEventListener("click",function(){copy(txt,btn);});card.appendChild(btn);sh.appendChild(card);});
}

function srcLine(){var a=[];SRC.forEach(function(s){a.push('<a href="'+s[1]+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>');});return "Sources: "+a.join(" \u00b7 ")+". Licence: CC BY 4.0 (register data OGL v3.0).";}
function copy(txt,btn){function ok(){var o=btn.textContent;btn.textContent="Copied";setTimeout(function(){btn.textContent=o;},1400);}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,ok);}else{var ta=document.createElement("textarea");ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}document.body.removeChild(ta);ok();}}

function boot(host){
  host.innerHTML='<div class="loading">Loading national VCFSE density\u2026</div>';
  Promise.all([
    loadJSON(host.getAttribute("data-src"),host.getAttribute("data-fallback")),
    loadJSON(host.getAttribute("data-geo"),host.getAttribute("data-geo-fallback"))
  ]).then(function(res){render(host,res[0],res[1]);}).catch(function(){host.innerHTML='<div class="loading">Sorry \u2014 the density data could not be loaded.</div>';});
}
function init(){var hs=document.querySelectorAll(".rcvda-national-density");for(var i=0;i<hs.length;i++)if(!hs[i].getAttribute("data-booted")){hs[i].setAttribute("data-booted","1");boot(hs[i]);}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
