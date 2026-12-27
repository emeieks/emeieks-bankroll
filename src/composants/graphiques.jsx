// Courbe de bankroll et bougies
import React from "react";
import { CUR, CURS, _maxDe, _minDe, localYMD } from "../logique/calculs.js";

// Bankroll Chart 
export function BankrollChart({points,h=150,unit:unit0}){const unit=unit0||(CUR==="€"?"€":"$");
 if(!points||points.length<2)return(
 <div style={{height:h,display:"flex",alignItems:"center",justifyContent:"center",color:"#6B7280",fontSize:13}}>Pas assez de données</div>
 );
 const W=400,H=h,pad={t:12,b:24,l:56,r:36};
 const vals=points.map(p=>p.v);
 const min=_minDe(vals),max=_maxDe(vals);
 const range=max-min||1;
 const yMin=min-range*0.04;
 const yMax=max+range*0.12;
 const yRange=yMax-yMin;
 const cx=W-pad.l-pad.r,cy=H-pad.t-pad.b;
 const px=i=>pad.l+i/(points.length-1)*cx;
 const py=v=>pad.t+cy-(v-yMin)/yRange*cy;
 const linePath="M"+points.map((p,i)=>px(i)+","+py(p.v)).join(" L");
 const fillPath="M"+px(0)+","+py(points[0].v)+" "+points.map((p,i)=>"L"+px(i)+","+py(p.v)).join(" ")+" L"+px(points.length-1)+","+(pad.t+cy)+" L"+px(0)+","+(pad.t+cy)+" Z";
 const up=points[points.length-1].v>=points[0].v;
 const color=up?"#22C55E":"#EF4444";
 const glowId="glow_"+Math.abs(points[0].v|0);
 // Smart y-ticks: 5 levels with nice round numbers
 const tickStep=(()=>{const raw=range/4;const mag=Math.pow(10,Math.floor(Math.log10(Math.abs(raw))||0));const nice=[1,2,2.5,5,10];for(const n of nice){if(raw<=n*mag)return n*mag;}return nice[nice.length-1]*mag;})();
 const tickStart=Math.ceil(yMin/tickStep)*tickStep;
 const dec=tickStep<1?(tickStep<0.1?2:1):0;
 const yTicks=[];for(let t=tickStart;t<=yMax+tickStep*0.1;t+=tickStep){if(yTicks.length<8)yTicks.push(dec?Math.round(t*Math.pow(10,dec))/Math.pow(10,dec):Math.round(t));}
 const xSamples=[0,Math.floor((points.length-1)/3),Math.floor((points.length-1)*2/3),points.length-1];
 // ATH = max val and its position
 const athIdx=vals.indexOf(max);
 const athVal=max;
 const athX=px(athIdx);
 const athY=py(athVal);
 const currentVal=points[points.length-1].v;
 const currentX=px(points.length-1);
 const currentY=py(currentVal);
 const distFromATH=athVal-currentVal;
 const isAtATH=distFromATH<(unit==="$"||unit==="€"?0.5:0.05);
 return(
 <svg width="100%" viewBox={"0 0 "+W+" "+H} preserveAspectRatio="none" style={{overflow:"visible"}}>
 <defs>
 <linearGradient id="cf" x1="0" y1="0" x2="0" y2="1">
 <stop offset="0%" stopColor={color} stopOpacity="0.52"/>
 <stop offset="45%" stopColor={color} stopOpacity="0.18"/>
 <stop offset="100%" stopColor={color} stopOpacity="0.02"/>
 </linearGradient>
 <filter id={glowId} x="-20%" y="-60%" width="140%" height="220%">
 <feGaussianBlur stdDeviation="2" result="blur1"/>
 <feGaussianBlur stdDeviation="5" result="blur2"/>
 <feMerge><feMergeNode in="blur2"/><feMergeNode in="blur1"/><feMergeNode in="SourceGraphic"/></feMerge>
 </filter>
 <filter id={glowId+"pt"} x="-400%" y="-400%" width="900%" height="900%">
 <feGaussianBlur stdDeviation="7" result="blur"/>
 <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
 </filter>
 <filter id={glowId+"ath"} x="-500%" y="-500%" width="1100%" height="1100%">
 <feGaussianBlur stdDeviation="8" result="blur"/>
 <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
 </filter>
 </defs>
 {yTicks.filter(v=>py(v)>pad.t&&py(v)<pad.t+cy).map((v,i)=>(
 <g key={i}>
 <line x1={pad.l} y1={py(v)} x2={W-pad.r} y2={py(v)} stroke={v===0?"rgba(255,255,255,.12)":"rgba(255,255,255,.05)"} strokeWidth={v===0?"1":"0.8"} strokeDasharray={v===0?"none":"3,6"}/>
 <text x={pad.l-3} y={py(v)+3.5} textAnchor="end" fontSize="11" fill={v===0?"rgba(255,255,255,.6)":v>0?"rgba(134,239,172,.85)":"rgba(252,165,165,.85)"} fontWeight="700">{v>0?"+":v<0?"−":""}{Math.abs(v)>=1000?(Math.abs(v)/1000).toFixed(Math.abs(v)%1000?1:0).replace(/\.0$/,"")+"k":Math.abs(v).toFixed(dec)}{unit}</text>
 </g>
 ))}
 {xSamples.filter(i=>points[i]&&points[i].dt).map((i,k)=><text key={k} x={px(i)} y={H-2} textAnchor="middle" fontSize="10.5" fill="rgba(255,255,255,.55)" fontWeight="600">{points[i].dt.slice(5,10).replace("-","/")}</text>)}
 {/* Gradient fill */}
 <path d={fillPath} fill="url(#cf)"/>
 {/* Soft underline for depth */}
 <path d={linePath} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.18"/>
 {/* Main glow line */}
 <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
 {/* ATH dashed line */}
 <line x1={pad.l} y1={athY} x2={W-pad.r} y2={athY} stroke="rgba(255,215,80,.22)" strokeWidth="0.8" strokeDasharray="4,5"/>
 <text x={W-pad.r+3} y={athY+4} textAnchor="start" fontSize="10" fill="rgba(255,215,80,.8)" fontWeight="800">ATH</text>
 {/* ATH halo point */}
 {!isAtATH&&<>
 <circle cx={athX} cy={athY} r="14" fill="rgba(255,215,80,.04)" filter={"url(#"+glowId+"ath)"}/>
 <circle cx={athX} cy={athY} r="5" fill="rgba(255,215,80,.18)" filter={"url(#"+glowId+"ath)"}/>
 <circle cx={athX} cy={athY} r="3" fill="rgba(255,215,80,.55)"/>
 <circle cx={athX} cy={athY} r="1.2" fill="rgba(255,240,150,.9)"/>
 </>}
 {/* Current point */}
 <circle cx={currentX} cy={currentY} r="12" fill={color} opacity="0.07" filter={"url(#"+glowId+"pt)"}/>
 <circle cx={currentX} cy={currentY} r="6" fill={color} opacity="0.22" filter={"url(#"+glowId+"pt)"}/>
 <circle cx={currentX} cy={currentY} r="4" fill={color}/>
 <circle cx={currentX} cy={currentY} r="1.8" fill="#fff" opacity="0.95"/>
 {distFromATH>((unit==="$"||unit==="€")?1:0.1)&&(()=>{const gap=currentY-athY;const ly=gap<24?Math.min(H-pad.b-2,currentY+18):Math.max(athY+14,(currentY+athY)/2+4);return(
 <g>
 {gap>=12&&<line x1={currentX} y1={currentY-7} x2={currentX} y2={athY+4} stroke="rgba(255,255,255,.12)" strokeWidth="1" strokeDasharray="2,3"/>}
 <text x={currentX-6} y={ly} textAnchor="end" fontSize="10.5" fill="rgba(255,255,255,.7)" fontWeight="700">{"−"+((unit==="$"||unit==="€")?Math.round(distFromATH).toLocaleString("fr-CA"):distFromATH.toFixed(distFromATH<10?2:1))+unit}</text>
 </g>);})()}
 </svg>
 );
}

// CandleChart — graphique style bourse 
export function CandleChart({points,h=155,tf="day"}){
 if(!points||points.length<2)return(
 <div style={{height:h,display:"flex",alignItems:"center",justifyContent:"center",color:"#6B7280",fontSize:13}}>Pas assez de données</div>
 );
 // Group points into candles by time frame
 function groupCandles(pts,tfKey){
 const groups={};
 pts.forEach((p,i)=>{
 const dt=p.dt||"";
 let key=dt;
 if(tfKey==="week"&&dt){const d=new Date(dt);const day=d.getDay();const diff=d.getDate()-day+(day===0?-6:1);d.setDate(diff);key=localYMD(d);}
 else if(tfKey==="month"&&dt)key=dt.slice(0,7);
 else key=dt||String(i);
 if(!groups[key])groups[key]={open:p.v,high:p.v,low:p.v,close:p.v,date:key};
 else{groups[key].high=Math.max(groups[key].high,p.v);groups[key].low=Math.min(groups[key].low,p.v);groups[key].close=p.v;}
 });
 return Object.values(groups).sort((a,b)=>a.date.localeCompare(b.date));
 }
 const candles=groupCandles(points,tf);
 if(candles.length<2)return(<div style={{height:h,display:"flex",alignItems:"center",justifyContent:"center",color:"#6B7280",fontSize:13}}>Pas assez de données</div>);
 const W=400,H=h,pad={t:10,b:22,l:44,r:10};
 const allVals=candles.flatMap(c=>[c.high,c.low]);
 const vMin=_minDe(allVals),vMax=_maxDe(allVals);
 const vRange=(vMax-vMin)||1;
 const yMin=vMin-vRange*0.06,yMax=vMax+vRange*0.1;
 const yRange=yMax-yMin;
 const cx=W-pad.l-pad.r,cy=H-pad.t-pad.b;
 const py=v=>pad.t+cy-(v-yMin)/yRange*cy;
 const cw=Math.max(2,Math.floor(cx/candles.length)-2);
 const tickStep=(()=>{const raw=vRange/4;const mag=Math.pow(10,Math.floor(Math.log10(Math.abs(raw))||0));const nice=[1,2,2.5,5,10];for(const n of nice){if(raw<=n*mag)return n*mag;}return nice[nice.length-1]*mag;})();
 const tickStart=Math.ceil(yMin/tickStep)*tickStep;
 const yTicks=[];for(let t=tickStart;t<=yMax+tickStep*0.1;t+=tickStep){if(yTicks.length<7)yTicks.push(Math.round(t));}
 return(
 <svg width="100%" viewBox={"0 0 "+W+" "+H} preserveAspectRatio="none" style={{overflow:"visible"}}>
 {/* Grid */}
 {yTicks.filter(v=>py(v)>pad.t&&py(v)<pad.t+cy).map((v,i)=>(
 <g key={i}>
 <line x1={pad.l} y1={py(v)} x2={W-pad.r} y2={py(v)} stroke={v===0?"rgba(255,255,255,.12)":"rgba(255,255,255,.05)"} strokeWidth={v===0?"1":"0.7"} strokeDasharray={v===0?"none":"3,6"}/>
 <text x={pad.l-3} y={py(v)+3.5} textAnchor="end" fontSize="11" fill={v===0?"rgba(255,255,255,.6)":v>0?"rgba(134,239,172,.85)":"rgba(252,165,165,.85)"} fontWeight="700">{v>0?"+":""}{v.toFixed(0)}{CURS()}</text>
 </g>
 ))}
 {/* Candles */}
 {candles.map((c,i)=>{
 const up=c.close>=c.open;
 const col=up?"#22C55E":"#EF4444";
 const x=pad.l+i*(cx/candles.length)+cx/candles.length/2;
 const bodyTop=py(Math.max(c.open,c.close));
 const bodyBot=py(Math.min(c.open,c.close));
 const bodyH=Math.max(1.5,bodyBot-bodyTop);
 const hw=Math.max(1.5,cw/2-1);
 return(
 <g key={i}>
 {/* Wick */}
 <line x1={x} y1={py(c.high)} x2={x} y2={bodyTop} stroke={col} strokeWidth="1.2" opacity="0.8"/>
 <line x1={x} y1={bodyBot} x2={x} y2={py(c.low)} stroke={col} strokeWidth="1.2" opacity="0.8"/>
 {/* Body */}
 <rect x={x-hw} y={bodyTop} width={hw*2} height={bodyH} fill={up?"rgba(34,197,94,.7)":"rgba(239,68,68,.7)"} stroke={col} strokeWidth="0.8" rx="0.5"/>
 </g>
 );
 })}
 {/* X date labels */}
 {[0,Math.floor(candles.length/3),Math.floor(candles.length*2/3),candles.length-1].filter(i=>candles[i]).map((i,k)=>(
 <text key={k} x={pad.l+i*(cx/candles.length)+cx/candles.length/2} y={H-2} textAnchor="middle" fontSize="10.5" fill="rgba(255,255,255,.55)" fontWeight="600">{(candles[i].date||"").slice(5,10).replace("-","/")}</text>
 ))}
 </svg>
 );
}
