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
  // Suno's React payload stores longer lyric fields as UTF-8 byte-counted text.
  function textReader(data){
    const refs=new Map(), encode=new TextEncoder(), decode=new TextDecoder();
    for(const match of data.matchAll(/([a-f\d]+):T([a-f\d]+),/gi)){
      const size=parseInt(match[2],16), at=match.index+match[0].length;
      if(size<=100000)refs.set('$'+match[1],decode.decode(encode.encode(data.slice(at,at+size)).subarray(0,size)));
    }
    return value=>typeof value!=='string'?'':refs.get(value)??(value.startsWith('$')?'':value);
  }
  const themes={
    'heartbreak and separation':'heartbreak heartbroken goodbye goodbyes breakup ex shattered leaving left empty alone lonely missing miss tears apart adios ruptura desamor extrano llorar soledad',
    'love and devotion':'love lover loving forever darling beloved romance adore kiss kisses heartbeat vows wedding soulmate married amor amar besos corazon siempre contigo',
    'betrayal and distrust':'betrayal betrayed lies liar lying cheated cheating trust deceit fake promises promise snake traicion mentiras mentiroso engano confianza',
    'control and escape':'cage chains chained strings puppet prison prisoner trapped escape freedom control locked leash captive jaula cadenas escapar libertad marioneta',
    'grief and remembrance':'grave funeral heaven ashes coffin mourn mourning grief buried goodbye memory memories remember ghost tumba cielo recuerdo recuerdos cenizas',
    'survival and recovery':'survive survivor scars healing heal recover recovery stronger rise rebuild wounds bruises overcome breathe alive broken sobrevivir heridas sanar cicatrices levantar',
    'anxiety and inner conflict':'anxiety panic voices mind demons nightmare nightmares fear afraid insomnia silence numb drowning breathless scream ansiedad miedo mente demonios pesadillas silencio',
    'anger and defiance':'rage anger angry fight fighting rebel rebellion defy furious hate revenge fury war fists enemies odio rabia lucha guerra venganza',
    'self-worth and identity':'mirror worth worthy identity myself enough reflection mask masks shame confidence pride crown espejo mascara orgullo suficiente reflejo',
    'temptation and addiction':'addiction addicted craving crave poison toxic drug drugs needle sober withdrawal bottle drunk vice sin temptation veneno droga adiccion tentacion borracho',
    'desire and intimacy':'desire lips skin touch body bodies bedroom passion sweat breath sheets lust naked piel labios deseo cuerpo cama pasion',
    'faith and redemption':'god lord prayer pray praying angels devil heaven hell grace faith mercy forgive sinner salvation dios senor rezar angeles fe perdon infierno',
    'nightlife and dancing':'club dance dancing dancefloor dj party rave bass beat rhythm neon disco bailar fiesta ritmo pista noche',
    'roads and distance':'road highway drive driving wheels miles headlights engine destination passenger distance hometown train carretera camino conducir distancia viaje tren',
    'digital connection':'screen phone text message messages call signal static virus glitch code online pixels machine wire digital pantalla telefono mensaje llamada senal',
    'time and nostalgia':'yesterday childhood memories rewind past years remember photograph pictures younger nostalgia ayer infancia pasado anos fotos recordar',
    'family and belonging':'family mother father daughter son mama daddy brother sister parents home children familia madre padre hijo hija hermano hermana hogar',
    'ambition and status':'money hustle grind fame riches rich success hustle grind winning champion throne crown king queen cash oro dinero exito rey reina',
    'apocalypse and ruin':'ruins rubble destruction collapse apocalypse destruction ashes burning flames chaos ruins apocalipsis ruinas fuego llamas caos',
    'ocean and storms':'ocean waves tide sea storm rain thunder lightning drown flood drowning mar lluvia tormenta olas trueno rayos',
    'light and darkness':'sunrise sunset darkness shadow shadows light moon stars midnight sunlight daylight dawn sombra sombras luz oscuridad luna estrellas amanecer',
    'holidays and winter':'christmas bells santa snow winter mistletoe holiday reindeer sleigh navidad nieve invierno campanas'
  };
  const lexicon=Object.entries(themes).map(([label,words])=>[label,new Set(words.split(' '))]);
  function lyrical(text){
    const lines=[...new Set(text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\[[^\]]*\]/g,' ')
      .split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!/^(verse|chorus|bridge|intro|outro|instrumental|style|bpm)\b/.test(l)))];
    const words=lines.join(' ').match(/\p{L}+/gu)||[];
    if(lines.length<3||words.length<15)return null;
    const set=new Set(words), topics={};
    for(const [topic,dictionary] of lexicon){
      const hits=[...dictionary].filter(w=>set.has(w));
      if(hits.length>=2)topics[topic]=hits;
    }
    const skip=/^(about|after|again|always|another|anything|because|before|being|believe|could|every|everything|feeling|gonna|gotta|having|inside|never|nothing|other|really|right|should|something|still|their|there|these|thing|things|think|those|through|under|until|wanna|where|which|while|without|would|yourself|quiero|tengo|cuando|donde|todos|ahora|estoy|puedo|porque|desde|sobre|entre|siempre|everybody|tonight)$/;
    return {topics,terms:new Set([...set].filter(w=>w.length>=5&&!skip.test(w)))};
  }
  function story(a,b){
    if(!a||!b)return null;
    const shared=Object.keys(a.topics).filter(t=>b.topics[t]).map(topic=>({
      topic,strength:Math.min(5,a.topics[topic].length,b.topics[topic].length),
      x:a.topics[topic].slice(0,3),y:b.topics[topic].slice(0,3)
    })).sort((x,y)=>y.strength-x.strength);
    const terms=[...a.terms].filter(w=>b.terms.has(w));
    if(!shared.length)return null;
    const points=Math.min(75,32+shared[0].strength*5+Math.min(2,shared.length-1)*7+Math.min(5,terms.length)*2);
    return {points,shared,terms:terms.slice(0,5)};
  }
  function parse(html,owner){
    // Read JSON data only. Never execute scripts from profiles.
    const chunks=[...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)];
    if(!chunks.length) throw Error('Profile data unavailable');
    const data=chunks.map(m=>JSON.parse(m[1])).join('');
    const songs=new Map(),resolve=textReader(data);
    function walk(x){
      if(!x||typeof x!=='object')return;
      if(x.is_public===true && typeof x.handle==='string' && norm(x.handle)===norm(owner) &&
         /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(x.id) && x.metadata && typeof x.title==='string'){
        const m=x.metadata, tags=resolve(m.tags);
        if(!songs.has(x.id)||tags.length>songs.get(x.id).tags.length)
          songs.set(x.id,{lyrics:m.make_instrumental?null:lyrical(resolve(m.prompt)),id:x.id,owner,title:x.title||'Untitled',tags,seconds:Number(m.duration)||0,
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
    const theme=story(a.lyrics,b.lyrics);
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
    const music=Math.min(25,Math.max(0,Math.round(score/4)));
    return {a,b,theme,music,score:(theme?.points||0)+music,why,qualified:!!theme};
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
  function plan(a,b,theme){
    const primary=theme.shared[0], secondary=theme.shared[1];
    const colors=s=>[...s.styles,...s.details].slice(0,4).join(', ')||'original groove and signature timbre';
    const questions={
      'heartbreak and separation':'Who actually said goodbye first?',
      'love and devotion':'What does each person promise to do tomorrow?',
      'betrayal and distrust':'What would it take to believe the other person again?',
      'control and escape':'What happens the moment the door opens?',
      'grief and remembrance':'Which small memory still brings the person back?',
      'survival and recovery':'What did each voice have to give up to survive?',
      'anxiety and inner conflict':'What does the second voice hear in the silence?',
      'anger and defiance':'What are they really fighting for?',
      'self-worth and identity':'Who is left when the mask comes off?',
      'temptation and addiction':'What changes if the second voice refuses?',
      'desire and intimacy':'What does each person want the other to say?',
      'faith and redemption':'Who asks for forgiveness and who offers it?',
      'nightlife and dancing':'What truth comes out when the music stops?',
      'roads and distance':'Are they travelling toward each other or away?',
      'digital connection':'Who is waiting for the unanswered message?',
      'time and nostalgia':'What does each person remember differently?',
      'family and belonging':'What makes a place feel like home?',
      'ambition and status':'What did the victory cost each person?',
      'apocalypse and ruin':'What would they salvage from the wreckage?',
      'ocean and storms':'Who stays when the storm comes?',
      'light and darkness':'What does daylight reveal?',
      'holidays and winter':'Who is missing from the gathering?'
    };
    const pivot=secondary?' Turn toward '+secondary.topic+' in the bridge.':' Let the last chorus answer the opening question.';
    const x=primary.x.join(', '), y=primary.y.join(', ');
    const concept='Ask “'+questions[primary.topic]+'” A introduces '+primary.topic+' through “'+x+'”. B answers with “'+y+'”.'+pivot;
    const hook=theme.terms[0]?' Use “'+theme.terms[0]+'” as a handoff cue.':'';
    const styles='Two original voices, equal lead time. A: '+colors(a)+'. B: '+colors(b)+'. Preserve both hooks, vocal phrasing and signature instruments. Theme: '+primary.topic+'.'+hook+' Target 3:10. Use CC nu-metal and industrial rap-rock accents for transitions. Punchy sub, clear mids, smooth highs. Silence before the final-third break: half-time syncopation then heavier stop-start hits. Bring back both hooks equally and resolve the ending.';
    return [
      '**Story.** '+concept+hook,
      '**Source 1 / A** '+person(a.owner)+' — '+esc(a.title)+'  \n**Source 2 / B** '+person(b.owner)+' — '+esc(b.title),
      '**Styles (both takes)**\n\n~~~text\n'+styles+'\n~~~',
      '**V1 · A opens, B drives the chorus**\n\n~~~text\nStart with A’s hook. Use “'+primary.x[0]+'” as A’s cue and “'+primary.y[0]+'” as B’s reply. Give A and B eight bars each, then let B sing the first four bars of the chorus and A answer for four. In the final third, strip to B’s motif, then hit a half-time breakdown with A’s rhythm beneath it. Final chorus trades two bars each. B closes alone.\n~~~',
      '**V2 · B opens, A drives the chorus**\n\n~~~text\nOpen on B’s exposed hook. Give B the cue “'+primary.y.at(-1)+'” and A the reply “'+primary.x.at(-1)+'”. Trade two four-bar statements each, B then A. Let A start the chorus and B finish it. In the final third, break to A’s isolated hook, then rebuild with B’s groove and A’s accents. Trade equal final lines. Let A close alone.\n~~~',
      '**Balance check.** Solo each hook mentally. Can you name both songs before the breakdown? If one disappears, give that artist the first exposed hook and remove the other backing for four bars. Keep both originals selected.'
    ].join('\n\n');
  }
  function report(owner,mine,results,total){
    const matches=results.filter(r=>r.match).sort((x,y)=>y.match.score-x.match.score);
    const out=['# CC Suno Mashup Finder','By Cutthroat Carnivore · '+new Date().toISOString(),
      person(owner)+' · Your public tracks: '+mine.length+' ('+mine.filter(s=>s.lyrics).length+' with lyrics)'+' · Mutual profiles attempted: '+results.length+'/'+total+' · Mutual tracks: '+results.reduce((n,r)=>n+r.count,0)+' · Mutual tracks with lyrics: '+results.reduce((n,r)=>n+(r.readable||0),0)+' · Candidates: '+matches.length,
      'One top pairing per creator from public profile selections. Lyric themes carry up to 75 points and musical clues up to 25. Shared words indicate possible themes. Read the lyrics in context. BPM and key come from style descriptions. Confirm tempo, key, stems and permission before using audio.'];
    if(results.length<total)out.push('**Partial scan.** Some mutuals were not reached.');
    if(matches.length){
      out.push('## First listens',
        '| Rank | Your track | Mutual’s track | Creator | Points |\n| --- | --- | --- | --- | ---: |\n'+
        matches.slice(0,10).map(({match:{a,b,score}},i)=>'| '+(i+1)+' | ['+esc(a.title)+'](https://suno.com/song/'+a.id+') | ['+esc(b.title)+'](https://suno.com/song/'+b.id+') | '+person(b.owner)+' | '+score+' |').join('\n'));
    }
    if(matches.length)out.push('## Cutthroat Carnivore mashup settings',
      'Keep your track in Source 1 (A) and the collaborator in Source 2 (B) for both takes. Check your collaboration album for that exact pair before starting. Work one pair at a time. Keep both takes as separate new versions.',
      '**First pass for both versions** · Weirdness 40% · Style Influence 95% · Audio Influence 80% · Mashup ON · Inspo OFF · Voice unselected · Variety OFF / Exact Style and Max Mode ON where available · Target 3:00–3:20.',
      '**Exclude Styles**\n\n~~~text\nsingle lead throughout, merged vocal identities, buried second hook, background-only guest, dominant backing track, continuous unison, unrelated third melody, harsh treble, muddy low end, rushed breakdown, abrupt ending, flat dynamics\n~~~',
      '**If the balance drifts.** If one voice disappears, retry at 40% Weirdness, 85% Style Influence and 80% Audio Influence. Restore the weaker song’s signature backing and give its lead an uninterrupted hook. If the break lacks impact, keep Audio Influence steady and describe the rests, kick pattern and second-stage riff more precisely. Listen for an audible pause before the drop and a resolved ending.\n\n**Workflow.** Paste the shared Styles and append one version block. Label your authorized lyrics [A] and [B] by section. Aim for equal lead time and equal hook exposure. Compare both takes at matched loudness. The sliders guide generation and do not set a guaranteed voice ratio.');
    out.push('## Ranked pairings');
    if(!matches.length)out.push('No pairing had enough shared evidence.');
    matches.forEach(({match:{a,b,score,why,theme,music}},i)=>{
      const idea=audition(a,b);
      const evidence=theme.shared.slice(0,3).map(t=>t.topic+' (A: '+t.x.join(', ')+' / B: '+t.y.join(', ')+')').join('; ');
      out.push('### '+(i+1)+'. '+esc(a.title)+' × '+esc(b.title)+' · '+score+' pts',
        '**Lyrical fit '+theme.points+'/75** · '+evidence+' · **Music '+music+'/25**',
        '- **A** '+song(a)+'\n- **B** '+song(b)+'\n- **Fit** '+(why.join('; ')||'No further musical clues')+'.\n- **Audition** '+idea,plan(a,b,theme));
    });
    out.push('## Coverage',results.map(r=>'- '+person(r.name)+' · '+r.count+(r.count===1?' track · ':' tracks · ')+(r.error||(!r.count?'No readable public tracks':r.match?'Ranked':!r.readable?'No readable lyrics':'No qualifying theme overlap'))).join('\n'));
    return out.join('\n\n')+'\n';
  }
  return {plan,lyrical,story,profile,features,parse,pair,best,report};
})();
if(typeof module!=='undefined')module.exports=Mashup;
