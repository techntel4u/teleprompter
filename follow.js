// Turns a script into words, and works out where in it the reader has got to.
{
const ones='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const tens='zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const num=n=>n<20?[ones[n]]:n<100?[tens[n/10|0],...(n%10?[ones[n%10]]:[])]:n<1000?[ones[n/100|0],'hundred',...(n%100?['and',...num(n%100)]:[])]:n<1e6?[...num(n/1000|0),'thousand',...(n%1000?num(n%1000):[])]:String(n).split('').flatMap(d=>num(+d));
const year=n=>n>=2010&&n<2100?['twenty',...num(n%100)]:n>=1900&&n<2000&&n%100>9?['nineteen',...num(n%100)]:num(n);
const spoken=w=>{
  const s=w.toLowerCase().replace(/[\u2018\u2019]/g,"'").replace(/(\d),(?=\d{3})/g,'$1');
  const out=[];
  for(const m of s.matchAll(/\d+|[a-z]+(?:'[a-z]+)*|%|&/g)){
    const t=m[0];
    if(/\d/.test(t))out.push(...(/^\d{4}$/.test(t)?year(+t):t.length>7?t.split('').flatMap(d=>num(+d)):num(+t)));
    else if(t==='%')out.push('percent');else if(t==='&')out.push('and');
    else out.push(t);
  }
  return out;
};
const parse=text=>{
  const words=[],toks=[];
  text.trim().split(/\n+/).filter(l=>l.trim()).forEach((line,p)=>line.trim().split(/\s+/).forEach(t=>{
    const w=words.length,s=spoken(t);words.push({t,p});s.forEach(x=>toks.push({x,w}));
  }));
  return{words,toks};
};
// Phrases the recogniser should expect: each sentence of the script, plus "anything else".
const phrases=text=>{
  const out=text.split(/[\n.!?;:]+/).map(s=>s.trim().split(/\s+/).flatMap(spoken).join(' ')).filter(Boolean);
  return JSON.stringify([...new Set(out),'[unk]']);
};
class Follower{
  constructor(toks){this.s=toks;this.pos=-1;this.base=[];}
  to(i){this.pos=i;this.base=[];this.skip=true;}
  // How many of the last words heard line up with the script ending at j (one slip allowed)
  fit(h,j){
    let i=h.length-1,k=j,n=0,slips=0;
    if(this.s[k]?.x!==h[i])return 0;
    while(i>=0&&k>=0&&n<6){
      if(this.s[k].x===h[i]){n++;i--;k--;}
      else if(slips++<1){if(this.s[k-1]?.x===h[i])k--;else if(h[i-1]===this.s[k].x)i--;else{i--;k--;}}
      else break;
    }
    return n;
  }
  hear(text){
    const all=text.split(/\s+/).filter(w=>w&&w!=='[unk]');
    for(let drop=0;drop<2;drop++){
      const h=all.slice(0,all.length-drop).slice(-8);
      if(!h.length)return false;
      let best=-1,bn=0,bs=-9;
      for(let j=Math.max(0,this.pos);j<=Math.min(this.s.length-1,this.pos+30);j++){
        const n=this.fit(h,j),d=j-this.pos;
        if(!n||n<(d<=2?1:d<=7?2:3))continue;
        const s=n-d*.12;if(s>bs){bs=s;bn=n;best=j;}
      }
      // Said a line again: go back to it, but only on a clear match
      let back=-1,kn=0;
      for(let j=this.pos-3;j>=Math.max(0,this.pos-150);j--){const n=this.fit(h,j);if(n>kn){kn=n;back=j;}}
      if(kn>=4&&kn>=bn+2){this.pos=back;return true;}
      if(best>=0){const moved=best!==this.pos;this.pos=best;return moved;}
    }
    return false;
  }
}
self.Follow={parse,phrases,Follower,spoken};
}
