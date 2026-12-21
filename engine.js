'use strict';
const Mashup = (() => {
  const norm = s => s.trim().toLowerCase();
  const profile = name => 'https://suno.com/@' + encodeURIComponent(name);
  const genres = {
    metal:/\b(?:metal|metalcore|deathcore|djent|nu[- ]metal|black metal|thrash)\b/i,
    rock:/\b(?:rock|punk|grunge|post-hardcore|emo)\b/i,
    rap:/\b(?:rap|hip[- ]?hop|trap|drill|808s?)\b/i,
    electronic:/\b(?:edm|electronic|techno|trance|psytrance|house|dubstep|hardstyle|dnb|happy hardcore|breakbeat|drum and bass)\b/i,
    pop:/\b(?:pop|synthpop|hyperpop|kpop)\b/i, soul:/\b(?:soul|r&b|funk|gospel)\b/i,
    acoustic:/\b(?:folk|acoustic|country|bluegrass)\b/i,
    cinematic:/\b(?:cinematic|orchestral|symphonic|classical)\b/i,
    jazz:/\b(?:jazz|swing|blues|bossa nova)\b/i, latin:/\b(?:latin|reggaeton|salsa|bachata)\b/i,
    reggae:/\b(?:reggae|dub|dancehall)\b/i, ambient:/\b(?:ambient|chill|lo-fi|lofi)\b/i
  };
  function features(tags) {
    const bpm = [...tags.matchAll(/\b(\d{2,3}(?:\.\d+)?)\s*bpm\b/gi)].map(m=>+m[1]).filter(n=>n>=40&&n<=300);
    const keys = [...tags.matchAll(/\b([A-G])([#♯b♭]?)\s*(major|minor|maj|min)\b/gi)];
    let key;
    if(keys.length===1){
      const [,note,acc,mode]=keys[0], minor=/^min/i.test(mode);
      const pitch='C D EF G A B'.indexOf(note.toUpperCase()) + (acc ? /[#♯]/.test(acc)?1:-1 : 0);
      key={label:keys[0][0],major:(pitch+(minor?3:0)+12)%12,minor};
    }
    const styles=Object.keys(genres).filter(k=>genres[k].test(tags));
    const details=[...new Set(norm(tags).match(/\b(?:piano|guitars?|synths?|strings|violin|choir|distorted|aggressive|melancholic|dark|euphoric|uplifting|atmospheric|industrial|dreamy|heavy|energetic|cinematic|orchestral|acoustic|funky|groovy|emotional|screams?|melodic|powerful|saxophone|breakdowns?|syncopated|driving|808s?|brass|bassline|anthemic|ethereal|haunting)\b/g)||[])];
    return {bpm:new Set(bpm).size===1&&!/\d\s*[-–/]\s*\d+\s*bpm/i.test(tags)?bpm[0]:null,key,styles,details};
  }
  function parse(html,owner){
    // Read JSON data only. Never execute scripts from profiles.
    const chunks=[...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)];
    if(!chunks.length) throw Error('Profile data unavailable');
    const data=chunks.map(m=>JSON.parse(m[1])).join('');
    const songs=new Map();
    function walk(x){
      if(!x||typeof x!=='object')return;
      if(x.is_public===true && typeof x.handle==='string' && norm(x.handle)===norm(owner) &&
         /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x.id) && x.metadata && typeof x.title==='string'){
        const m=x.metadata, tags=typeof m.tags==='string'&&!m.tags.startsWith('$')?m.tags:'';
        if(!songs.has(x.id)||tags.length>songs.get(x.id).tags.length)
          songs.set(x.id,{id:x.id,owner,title:x.title||'Untitled',tags,seconds:Number(m.duration)||0,
            remix:m.can_remix===true?'enabled':m.can_remix===false?'disabled':'unknown',
            instrumental:m.make_instrumental===true||/^instrumental\b/i.test(tags),...features(tags)});
        return;
      }
      for(const v of Object.values(x))walk(v);
    }
    for(const line of data.split('\n')){
      if(!line.includes('"is_public"'))continue;
      const start=line.match(/[a-f0-9]+:(?=[\[{])/i);
      if(!start)continue;
      try{walk(JSON.parse(line.slice(start.index+start[0].length)))}catch{}
    }
    return [...songs.values()];
  }
  function pair(a,b){
    let score=0;
    const why=[], common=a.styles.filter(k=>b.styles.includes(k)), detail=a.details.filter(k=>b.details.includes(k));
    if(common.length){score+=25+Math.min(10,(common.length-1)*5);why.push('Style overlap: '+common.join(', '))}
    if(detail.length){score+=Math.min(20,detail.length*5);why.push('Shared texture: '+detail.join(', '))}
    if(a.bpm&&b.bpm){
      const ratio=[1,.5,2].sort((x,y)=>Math.abs(a.bpm-b.bpm*x)-Math.abs(a.bpm-b.bpm*y))[0];
      const change=(a.bpm/(b.bpm*ratio)-1)*100, delta=Math.abs(change);
      score+=delta<=2?25:delta<=5?19:delta<=9?9:-12;
      why.push('B '+(ratio===1?'straight':ratio===2?'double-time':'half-time')+', tempo change '+change.toFixed(1)+'% to A');
    }
    if(a.key&&b.key){
      const d=(a.key.major-b.key.major+12)%12;
      score+=d===0?20:[5,7].includes(d)?12:-6;
      why.push(d===0?(a.key.minor===b.key.minor?'Same key':'Relative keys'):[5,7].includes(d)?'Adjacent on circle of fifths':'Check for harmonic clash');
    }
    if(a.instrumental!==b.instrumental){score+=5;why.push('One track marked instrumental')}
    if(a.seconds&&b.seconds&&Math.abs(a.seconds-b.seconds)<25){score+=3;why.push('Similar length')}
    return {a,b,score,why,qualified:score>=20 && (common.length>0||detail.length>=2||!!(a.bpm&&b.bpm)||!!(a.key&&b.key))};
  }
  function best(mine,theirs){
    let winner;
    for(const a of mine)for(const b of theirs){
      if(a.id===b.id)continue;
      const p=pair(a,b);
      if(p.qualified&&(!winner||p.score>winner.score))winner=p;
    }
    return winner;
  }
  const esc=s=>String(s).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/([\\\x60*_[\]<>|!#&~])/g,'\\$1');
  const person=h=>'[@'+esc(h)+']('+profile(h)+')';
  function song(s){
    const t=Math.round(s.seconds);
    return '['+esc(s.title)+'](https://suno.com/song/'+s.id+') · '+person(s.owner)+' · '+(t?Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'length unknown')+
      ' · '+(s.bpm?s.bpm+' BPM':'BPM unknown')+' · '+(s.key?esc(s.key.label):'key unknown')+' · remix '+s.remix+
      '\n  - Style: '+(esc(s.tags.slice(0,220))||'not listed');
  }
  function audition(a,b){
    const notes=[];
    if(a.remix==='disabled'||b.remix==='disabled')notes.push('Remix disabled on at least one song. Ask the creator before proceeding.');
    if(a.instrumental!==b.instrumental)notes.push('Try the hook from '+(a.instrumental?'B over A':'A over B')+' if a vocal stem is available.');
    else if(a.key&&b.key&&![0,5,7].includes((a.key.major-b.key.major+12)%12))notes.push('Bridge with drums only. Cut A’s chords before B enters.');
    else if(a.bpm&&b.bpm&&Math.max(a.bpm,b.bpm)/Math.min(a.bpm,b.bpm)>1.85)notes.push('Line up the snare backbeats. Play two bars of the faster song against one slower bar.');
    else if(a.styles.includes('metal')&&b.styles.includes('metal'))notes.push('Cut A at the breakdown and bring B’s riff in on the next downbeat. Keep one rhythm guitar layer at a time.');
    else if(a.styles.includes('electronic')&&b.styles.includes('electronic'))notes.push('Loop B’s percussion under A for 16 bars, then swap bass lines on the drop.');
    else notes.push('Try an eight-bar handoff from A into B. Swap the bass on beat one and keep lead vocals separate.');
    if(a.bpm)notes.push('At '+a.bpm+' BPM, eight bars of 4/4 take about '+(1920/a.bpm).toFixed(1)+' seconds.');
    if(!a.key||!b.key)notes.push('Check the keys before layering melodies.');
    return notes.join(' ');
  }
  function report(owner,mine,results,total){
    const matches=results.filter(r=>r.match).sort((x,y)=>y.match.score-x.match.score);
    const out=['# CC Suno Mashup Finder','By Cutthroat Carnivore · '+new Date().toISOString(),
      person(owner)+' · Your public tracks: '+mine.length+' · Mutual profiles attempted: '+results.length+'/'+total+' · Mutual tracks: '+results.reduce((n,r)=>n+r.count,0)+' · Candidates: '+matches.length,
      'One top pairing per creator from public profile selections. Higher scores mean more shared musical clues. BPM and key come from style descriptions. Confirm tempo, key, stems and permission before using audio.'];
    if(results.length<total)out.push('**Partial scan.** Some mutuals were not reached.');
    if(matches.length){
      out.push('## First listens',
        '| Rank | Your track | Mutual’s track | Creator | Points |\n| --- | --- | --- | --- | ---: |\n'+
        matches.slice(0,10).map(({match:{a,b,score}},i)=>'| '+(i+1)+' | ['+esc(a.title)+'](https://suno.com/song/'+a.id+') | ['+esc(b.title)+'](https://suno.com/song/'+b.id+') | '+person(b.owner)+' | '+score+' |').join('\n'));
    }
    out.push('## Ranked pairings');
    if(!matches.length)out.push('No pairing had enough shared evidence.');
    matches.forEach(({match:{a,b,score,why}},i)=>{
      const idea=audition(a,b);
      out.push('### '+(i+1)+'. '+esc(a.title)+' × '+esc(b.title)+' · '+score+' pts',
        '- **A** '+song(a)+'\n- **B** '+song(b)+'\n- **Fit** '+why.join('; ')+'.\n- **Audition** '+idea);
    });
    out.push('## Coverage',results.map(r=>'- '+person(r.name)+' · '+r.count+(r.count===1?' track · ':' tracks · ')+(r.error||(!r.count?'No readable public tracks':r.match?'Ranked':'Insufficient overlap'))).join('\n'));
    return out.join('\n\n')+'\n';
  }
  return {profile,features,parse,pair,best,report};
})();
if(typeof module!=='undefined')module.exports=Mashup;
