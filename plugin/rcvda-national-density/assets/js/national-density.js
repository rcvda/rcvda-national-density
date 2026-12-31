/* RCVDA National VCFSE Density dashboard - front end. Hand-built, no external libraries.
 * GSS-keyed LAD choropleth + sortable league table of active based-in VCFSE organisations per
 * 10,000 people for every English local authority (2026 boundaries), with a year control that
 * scrubs across the State of the Sector anchor dates. Tees Valley located throughout. Data live
 * from jsDelivr with a bundled fallback. Sequential density ramp (floor anchored to the canvas
 * in both themes), fixed colour bands across years for comparability; theme-aware tooltips. */
(function(){
"use strict";
var NS="http://www.w3.org/2000/svg";
var TV=["E06000001","E06000002","E06000003","E06000004","E06000005"];
var TVSET={}; TV.forEach(function(c){TVSET[c]=1;});
var VRAMP_L=["#eef3f9","#a7c1d9","#4576b0","#033e8c"];
var VRAMP_D=["#0f1b30","#1d4e79","#3f86c4","#8fc3f0"];
var NCLASS=6;
var ALABEL={"2019-01-01":"2019","2022-01-01":"2022","2024-10-01":"2024","2026-03-01":"Mar 2026","2026-09-08":"Sep 2026","2026-12-27":"Now"};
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
function hover(node,get){node.addEventListener("mouseenter",function(e){tipShow(e,get());});node.addEventListener("mousemove",tipMove);node.addEventListener("mouseleave",tipHide);}
function loadJSON(src,fb){return fetch(src,{cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json();}).catch(function(){return fb?fetch(fb,{cache:"no-store"}).then(function(r){return r.json();}):Promise.reject();});}
function eachCoord(g,cb){function r(ring){ring.forEach(function(c){cb(c[0],c[1]);});}if(g.type==="Polygon")g.coordinates.forEach(r);else if(g.type==="MultiPolygon")g.coordinates.forEach(function(p){p.forEach(r);});}
function makeProj(geo,W,H,pad){var mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;geo.features.forEach(function(f){eachCoord(f.geometry,function(lo,la){if(lo<mnx)mnx=lo;if(lo>mxx)mxx=lo;if(la<mny)mny=la;if(la>mxy)mxy=la;});});var k=Math.cos((mny+mxy)/2*Math.PI/180),lonS=(mxx-mnx)*k,latS=(mxy-mny),iw=W-2*pad,ih=H-2*pad,s=Math.min(iw/lonS,ih/latS),ox=pad+(iw-lonS*s)/2,oy=pad+(ih-latS*s)/2;return function(lo,la){return[ox+(lo-mnx)*k*s,oy+(mxy-la)*s];};}
function pathD(g,proj){var d="";function r(ring){ring.forEach(function(c,i){var p=proj(c[0],c[1]);d+=(i?"L":"M")+p[0].toFixed(1)+" "+p[1].toFixed(1);});d+="Z";}if(g.type==="Polygon")g.coordinates.forEach(r);else if(g.type==="MultiPolygon")g.coordinates.forEach(function(p){p.forEach(r);});return d;}
function quantileBreaks(vals,n){var s=vals.slice().sort(function(a,b){return a-b;});var br=[];for(var i=1;i<n;i++)br.push(s[Math.floor(i/n*s.length)]);return br;}
function classOf(v,br){if(v==null)return -1;for(var i=0;i<br.length;i++)if(v<br[i])return i;return br.length;}
function rampCol(cls){var r=dark()?VRAMP_D:VRAMP_L;return cls<0?(dark()?"#243246":"#e9edf3"):lerp(r,cls/(NCLASS-1));}
function kpi(cls){var d=document.createElement("div");d.className="kpi";d.innerHTML='<span class="k"></span><span class="v"></span><span class="n"></span>';return d;}
function setkpi(d,k,v,n){d.children[0].textContent=k;d.children[1].innerHTML=v;d.children[2].textContent=n;}

function render(host,snap,geo,series){
  host.innerHTML="";
  var anchors=series?series.anchors.slice():["current"];
  var points=series?series.points:null;
  // fixed colour bands from the current (last) anchor, applied across all years
  var cur=anchors[anchors.length-1];
  var curLads=points?points[cur].lads:snap.lads.map(function(l){return{gss:l.gss,name:l.name,active_by_segment:l.active_by_segment,active_total:l.active_total,population:l.population_mid2025,per_10k:l.density_per_10k};});
  var breaks=quantileBreaks(curLads.filter(function(l){return l.per_10k!=null;}).map(function(l){return l.per_10k;}),NCLASS);
  var byGssName={}; curLads.forEach(function(l){byGssName[l.gss]=l.name;});

  var title=host.getAttribute("data-title");
  if(title){var h1=document.createElement("h1");h1.textContent=title;host.appendChild(h1);}
  var lede=document.createElement("p");lede.className="lede";
  lede.innerHTML="Active, based-in registered VCFSE organisations per 10,000 people for every English local authority, on the same four-register basis as RCVDA\u2019s State of the Sector. Organisations are placed by their registered-office postcode, so they count where they register. <b>Use the year control</b> to see how the picture has changed.";
  host.appendChild(lede);

  var kEng=kpi(),kTV=kpi(),kRank=kpi(),kN=kpi();
  var kw=document.createElement("div");kw.className="kpis";[kEng,kTV,kRank,kN].forEach(function(k){kw.appendChild(k);});host.appendChild(kw);

  // year control
  var yc=document.createElement("div");yc.className="yearctl";
  var lab=document.createElement("span");lab.className="yclab";lab.textContent="Year";yc.appendChild(lab);
  var ybtns={};
  anchors.forEach(function(a){var b=document.createElement("button");b.type="button";b.className="ybtn";b.textContent=ALABEL[a]||a;b.addEventListener("click",function(){apply(a);});yc.appendChild(b);ybtns[a]=b;});
  if(series)host.appendChild(yc);

  var grid=document.createElement("div");grid.className="grid";host.appendChild(grid);
  var mp=document.createElement("div");mp.className="panel";grid.appendChild(mp);
  mp.innerHTML='<h3>VCFSE density by local authority</h3><p class="sub" id="'+host.id+'-msub"></p>';
  var W=720,H=820,pad=8,proj=makeProj(geo,W,H,pad);
  var svg=el("svg",{viewBox:"0 0 "+W+" "+H,preserveAspectRatio:"xMidYMid meet",class:"chart",role:"img","aria-label":"English local authorities by VCFSE density per 10,000 people"});
  var paths={};
  geo.features.forEach(function(f){var gss=f.properties.LAD26CD;var p=el("path",{d:pathD(f.geometry,proj),stroke:(dark()?"#0b1526":"#ffffff"),"stroke-width":"0.4"});if(TVSET[gss]){p.setAttribute("stroke",cvar("--n-ink",dark()?"#e8eef6":"#0e1f40"));p.setAttribute("stroke-width","1.6");}paths[gss]=p;svg.appendChild(p);});
  mp.appendChild(svg);
  var leg=document.createElement("div");leg.className="legend";
  var row='<div class="declegend"><span class="leglab">lower</span>';for(var c=0;c<NCLASS;c++)row+='<i style="background:'+rampCol(c)+'"></i>';row+='<span class="leglab">higher</span></div>';
  var labs="bands (per 10,000, fixed to now): <"+num1(breaks[0]);for(var b=1;b<breaks.length;b++)labs+=", "+num1(breaks[b-1])+"\u2013"+num1(breaks[b]);labs+=", \u2265"+num1(breaks[breaks.length-1]);
  leg.innerHTML=row+'<div class="legsub">'+labs+'. Bands are held fixed to the current year so colour change over time is real change. A few central-London authorities run very high because organisations register there; the bands are equal-count so the rest stays readable.</div>';
  mp.appendChild(leg);
  mp.insertAdjacentHTML("beforeend",'<p class="src">'+srcLine()+'</p>');

  var tp=document.createElement("div");tp.className="panel";grid.appendChild(tp);
  tp.innerHTML='<h3>League table</h3><p class="sub" id="'+host.id+'-tsub"></p>';
  var bar=document.createElement("div");bar.className="tbar";
  bar.innerHTML='<input class="search" type="search" placeholder="Filter local authorities\u2026" aria-label="Filter local authorities"><button class="jumpbtn" type="button">Jump to Tees Valley</button>';
  tp.appendChild(bar);
  var wrap=document.createElement("div");wrap.className="tablewrap";tp.appendChild(wrap);
  tp.insertAdjacentHTML("beforeend",'<p class="src">Registered-office basis; placed-only. '+srcLine()+'</p>');
  var sh=document.createElement("div");sh.className="sents";host.appendChild(sh);

  var cols=[["rank","#","num"],["name","Local authority","txt"],["per_10k","per 10k","num"],["active_total","Orgs","num"],["population","Population","num"]];
  var sortKey="per_10k",sortDir=-1;

  function apply(key){
    var lads=points?points[key].lads:curLads;
    var rankable=lads.filter(function(l){return l.per_10k!=null;}).slice().sort(function(a,b){return b.per_10k-a.per_10k;});
    var rank={},i; for(i=0;i<rankable.length;i++)rank[rankable[i].gss]=i+1;
    var N=rankable.length, byGss={}; lads.forEach(function(l){byGss[l.gss]=l;});
    var engD=points?points[key].scopes.england.per_10k:snap.england.density_per_10k;
    var engTot=points?points[key].scopes.england.active_total:snap.england.active_total;
    var lbl=ALABEL[key]||key, isNow=(key===cur);
    // KPIs
    setkpi(kEng,"England density"+(isNow?"":" ("+lbl+")"),num1(engD),commas(engTot)+" active organisations");
    var tvv=TV.map(function(c){return byGss[c]&&byGss[c].per_10k;}).filter(function(x){return x!=null;});
    setkpi(kTV,"Tees Valley",num1(Math.min.apply(null,tvv))+"\u2013"+num1(Math.max.apply(null,tvv)),"all five boroughs below the England average");
    var tr=TV.map(function(c){return rank[c];}).filter(Boolean),rmin=Math.min.apply(null,tr),rmax=Math.max.apply(null,tr);
    setkpi(kRank,"Tees Valley rank",rmin+"\u2013"+rmax,"of "+N+" English LADs \u2014 the lowest fifth");
    setkpi(kN,"Local authorities",commas(N),"English LADs, 2026 boundaries");
    // year buttons
    for(var a in ybtns)ybtns[a].className="ybtn"+(a===key?" is-active":"");
    document.getElementById(host.id+"-msub").textContent="Each authority shaded by organisations per 10,000 people"+(isNow?"":" in "+lbl)+" \u2014 darker is denser. Tees Valley outlined.";
    document.getElementById(host.id+"-tsub").textContent="Every English local authority by VCFSE density"+(isNow?"":" ("+lbl+")")+". Click a heading to sort; filter to search. Tees Valley highlighted.";
    // map fills + tooltips
    geoKeys.forEach(function(gss){var p=paths[gss];if(!p)return;var rec=byGss[gss],v=rec?rec.per_10k:null;p.setAttribute("fill",rampCol(classOf(v,breaks)));
      p.__tip=rec?("<b>"+esc(rec.name)+"</b>"+(isNow?"":" \u2014 "+lbl)+"<br>"+commas(rec.active_total)+" organisations \u2014 "+num1(v)+" per 10,000<br>rank "+rank[gss]+" of "+N+(TVSET[gss]?" \u00b7 Tees Valley":"")):("<b>"+esc(byGssName[gss]||gss)+"</b><br>no data");});
    // table
    drawTable(lads,rank);
    // sentences
    sh.innerHTML="";
    TV.forEach(function(gss){var l=byGss[gss];if(!l||l.per_10k==null)return;
      var txt=l.name+" has "+commas(l.active_total)+" registered VCFSE organisations \u2014 "+num1(l.per_10k)+" per 10,000 people \u2014 against an England average of "+num1(engD)+", ranking "+rank[gss]+" of "+N+" English local authorities"+(isNow?"":" ("+lbl+")")+" (RCVDA, England VCFSE density by local authority; active based-in organisations on a registered-office basis).";
      var card=document.createElement("div");card.className="sent";card.innerHTML='<span class="sent-h">'+esc(l.name)+'</span><span class="sent-t">'+esc(txt)+'</span>';
      var btn=document.createElement("button");btn.className="copybtn";btn.type="button";btn.textContent="Copy";btn.addEventListener("click",function(){copy(txt,btn);});card.appendChild(btn);sh.appendChild(card);});
  }
  var geoKeys=Object.keys(paths);
  Object.keys(paths).forEach(function(gss){hover(paths[gss],function(){return paths[gss].__tip||"";});});

  function drawTable(lads,rank){
    var rows=lads.filter(function(l){return l.per_10k!=null;}).map(function(l){return{gss:l.gss,rank:rank[l.gss],name:l.name,per_10k:l.per_10k,active_total:l.active_total,population:l.population,tv:!!TVSET[l.gss]};});
    var q=(bar.querySelector(".search").value||"").toLowerCase();
    var view=q?rows.filter(function(r){return r.name.toLowerCase().indexOf(q)>=0;}):rows.slice();
    view.sort(function(a,b){var x=a[sortKey],y=b[sortKey];if(typeof x==="string")return sortDir*x.localeCompare(y);return sortDir*((x||0)-(y||0));});
    var tbl=document.createElement("table");tbl.className="ndtable";
    var thead=document.createElement("thead"),htr=document.createElement("tr");
    cols.forEach(function(cl){var th=document.createElement("th");th.textContent=cl[1];if(cl[2]==="txt")th.className="lft";if(cl[0]===sortKey)th.setAttribute("aria-sort",sortDir<0?"descending":"ascending");th.addEventListener("click",function(){if(sortKey===cl[0])sortDir=-sortDir;else{sortKey=cl[0];sortDir=(cl[2]==="txt")?1:-1;}drawTable(lads,rank);});htr.appendChild(th);});
    thead.appendChild(htr);tbl.appendChild(thead);
    var tb=document.createElement("tbody");
    view.forEach(function(r){var tr=document.createElement("tr");if(r.tv)tr.className="tv";
      function td(v,left){var c=document.createElement("td");if(left)c.className="lft";c.innerHTML=v;return c;}
      tr.appendChild(td(r.rank,0));tr.appendChild(td((r.tv?'<span class="dot"></span>':"")+esc(r.name),1));
      tr.appendChild(td(num1(r.per_10k),0));tr.appendChild(td(commas(r.active_total),0));tr.appendChild(td(commas(r.population),0));tb.appendChild(tr);});
    tbl.appendChild(tb);wrap.innerHTML="";wrap.appendChild(tbl);
  }
  bar.querySelector(".search").addEventListener("input",function(){apply(curKey);});
  bar.querySelector(".jumpbtn").addEventListener("click",function(){var r=wrap.querySelector("tr.tv");if(r)r.scrollIntoView({block:"center",behavior:"smooth"});});
  var curKey=cur;
  function applyAndRemember(k){curKey=k;apply(k);}
  // rebind buttons to remember current key for filter redraws
  anchors.forEach(function(a){ybtns[a].onclick=function(){applyAndRemember(a);};});
  applyAndRemember(cur);
}

function srcLine(){var a=[];SRC.forEach(function(s){a.push('<a href="'+s[1]+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>');});return "Sources: "+a.join(" \u00b7 ")+". Licence: CC BY 4.0 (register data OGL v3.0).";}
function copy(txt,btn){function ok(){var o=btn.textContent;btn.textContent="Copied";setTimeout(function(){btn.textContent=o;},1400);}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(ok,ok);}else{var ta=document.createElement("textarea");ta.value=txt;document.body.appendChild(ta);ta.select();try{document.execCommand("copy");}catch(e){}document.body.removeChild(ta);ok();}}

function boot(host){
  host.innerHTML='<div class="loading">Loading national VCFSE density\u2026</div>';
  Promise.all([
    loadJSON(host.getAttribute("data-src"),host.getAttribute("data-fallback")),
    loadJSON(host.getAttribute("data-geo"),host.getAttribute("data-geo-fallback")),
    loadJSON(host.getAttribute("data-series"),host.getAttribute("data-series-fallback")).catch(function(){return null;})
  ]).then(function(res){render(host,res[0],res[1],res[2]);}).catch(function(){host.innerHTML='<div class="loading">Sorry \u2014 the density data could not be loaded.</div>';});
}
function init(){var hs=document.querySelectorAll(".rcvda-national-density");for(var i=0;i<hs.length;i++)if(!hs[i].getAttribute("data-booted")){hs[i].setAttribute("data-booted","1");boot(hs[i]);}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
