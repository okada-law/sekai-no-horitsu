// 地図データを作る。地図か対応表を変えたときだけ実行する。
// 使い方: node build-map.mjs <Natural Earthのgeojsonの置き場> <出力先>
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
import {topology} from 'topojson-server';import {presimplify,simplify,sphericalTriangleArea,quantile} from 'topojson-simplify';
import {quantize} from 'topojson-client';import {geoArea} from 'd3-geo';
const [src,out]=process.argv.slice(2),here=path.dirname(fileURLToPath(import.meta.url));
const rows=fs.readFileSync(path.join(here,'地図と法域の対応表.csv'),'utf8').replace(/^\ufeff/,'').trim().split(/\r?\n/).slice(1).map(l=>l.split(','));
const read=f=>JSON.parse(fs.readFileSync(path.join(src,f+'.geojson'),'utf8')).features;
const err=[];
// d3-geoは外周が時計回りの前提。向きが逆の輪を直す
const poly=c=>{const a=geoArea({type:'Polygon',coordinates:c});return a>2*Math.PI?c.map(r=>r.slice().reverse()):c};
const fix=g=>g.type==='Polygon'?{type:'Polygon',coordinates:poly(g.coordinates)}:{type:'MultiPolygon',coordinates:g.coordinates.map(poly)};
const kinds={'法域':'j','未収録':'u','帰属に争い':'d'};
function layer(name,feats,key){
  const map=new Map(rows.filter(r=>r[0]===name).map(r=>[r[1],r])),fs=[],used=new Set;
  for(const f of feats){const k=f.properties[key],r=map.get(k);if(!r){err.push(`対応表にない地図の地域: ${name} ${k}`);continue}
    used.add(k);if(r[3]==='描かない')continue;
    const props={t:kinds[r[3]],n:r[5]};if(!props.t)err.push('種別が不明: '+r);if(r[4])props.j=r[4];if(r[6])props.rel=r[6].split(' ');if(r[7])props.at=[+r[7],+r[8]];
    fs.push({type:'Feature',properties:props,geometry:fix(f.geometry)})}
  for(const k of map.keys())if(!used.has(k))err.push(`地図にない対応表の行: ${name} ${k}`);
  return{type:'FeatureCollection',features:fs}}
const c=layer('国',read('ne_50m_admin_0_countries'),'ADM0_A3'),d=layer('争い',read('ne_50m_admin_0_breakaway_disputed_areas'),'BRK_NAME');
const st=read('ne_50m_admin_1_states_provinces').filter(f=>f.properties.adm0_a3==='USA').map(f=>({...f,properties:{K:f.properties.iso_3166_2}}));
const un=read('ne_50m_admin_0_map_units').filter(f=>['ENG','WLS','SCT','NIR','TZZ'].includes(f.properties.GU_A3)).map(f=>({...f,properties:{K:f.properties.GU_A3}}));
const s=layer('下位',[...st,...un],'K');
if(err.length){console.error(err.join('\n'));process.exit(1)}
const points=rows.filter(r=>r[0]==='点').map(r=>({j:r[4],n:r[5],at:[+r[7],+r[8]]}));
const write=(f,objs,keep,q,extra)=>{let t=presimplify(topology(objs),sphericalTriangleArea);t=quantize(simplify(t,quantile(t,keep)),q);Object.assign(t,extra);
  delete t.bbox;fs.writeFileSync(path.join(out,f),JSON.stringify(t));console.log(f,fs.statSync(path.join(out,f)).size,'座標',t.arcs.reduce((a,b)=>a+b.length,0))};
write('globe-map-coarse.json',{c,d},.10,1e4,{points});
write('globe-map-fine.json',{c,d},.5,1e5,{points});
write('globe-map-sub.json',{s},.6,1e5);
