(() => {
  'use strict';
  const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
  const el=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
  let running=false, job, url, host;
  function view(){
    const d=document.querySelector('[role="dialog"]');
    if(!d || !/^\/@[^/]+$/.test(location.pathname))return;
    const owner=decodeURIComponent(location.pathname.slice(2));
    if(!d.textContent.toLowerCase().startsWith(owner.toLowerCase()+"'s circle"))return;
    const buttons=[...document.querySelectorAll('button')];
    if(!buttons.some(b=>b.textContent.trim()==='Edit'))return;
    const count=buttons.map(b=>b.textContent.trim().match(/^([\d,]+) followers?$/i)).find(Boolean);
    const tab=[...d.querySelectorAll('.border-b')].find(t=>t.textContent.trim()==='Followers');
    const scroll=tab?.parentElement.parentElement.querySelector('.overflow-y-auto');
    if(scroll&&count)return {scroll,owner,n:Number(count[1].replaceAll(',',''))};
  }
  async function mutuals(v,signal,status){
    let previous=-1,stalls=0;
    while(stalls<20){
      signal.throwIfAborted();
      const next=view();
      if(next?.scroll!==v.scroll||next.n!==v.n)throw Error('Reopen your Followers list and retry.');
      const rows=[...v.scroll.querySelectorAll(':scope > .space-y-2 > .justify-between.p-3')];
      const all=new Map();
      for(const row of rows){
        const name=row.querySelector('.text-xs.text-foreground-inactive')?.textContent.trim();
        const state=row.querySelector(':scope > button')?.textContent.trim();
        if(/^@\S+$/.test(name)&&['Following','Follow','Follow Back','Follow back','Unfollow'].includes(state))
          all.set(name.slice(1).toLowerCase(),state==='Following'||state==='Unfollow');
      }
      status.textContent='Checking followers '+all.size+' / '+v.n;
      if(all.size===v.n&&rows.length===v.n){
        v.scroll.scrollTop=0;
        return [...all].filter(([,yes])=>yes).map(([name])=>name);
      }
      stalls=previous===all.size?stalls+1:0;
      previous=all.size;
      v.scroll.scrollTop=v.scroll.scrollHeight;
      await wait(600);
    }
    throw Error('Could not verify every follower. Refresh and retry.');
  }
  async function read(name,signal){
    const response=await fetch(Mashup.profile(name),{credentials:'omit',signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),redirect:'error'});
    if(!response.ok)throw Error('HTTP '+response.status);
    return Mashup.parse(await response.text(),name);
  }
  async function scan(v,signal,status,save){
    const names=await mutuals(v,signal,status);
    if(!names.length)throw Error('No mutuals found.');
    status.textContent='Reading your public songs…';
    const mine=await read(v.owner,signal);
    if(!mine.length)throw Error('No public tracks readable on your profile.');
    const results=[];
    const began=Date.now();
    for(const name of names){
      if(signal.aborted)break;
      const seconds=results.length>2?Math.ceil((Date.now()-began)*(names.length-results.length)/results.length/1000):0;
      status.textContent='Matching '+(results.length+1)+' / '+names.length+' · @'+name+
        (seconds?' · ~'+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')+' left':'');
      await wait(750);
      try{
        const tracks=await read(name,signal);
        results.push({name,count:tracks.length,readable:tracks.filter(t=>t.lyrics).length,match:Mashup.best(mine,tracks)});
      }catch(e){
        if(signal.aborted)break;
        const error=/^HTTP \d+$/.test(e.message)?e.message:'Profile unavailable';
        results.push({name,count:0,error});
        if(['HTTP 429','HTTP 403','HTTP 401'].includes(error))break;
      }
    }
    if(!results.length)throw Error('Stopped');
    const report=Mashup.report(v.owner,mine,results,names.length);
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(new Blob([report],{type:'text/markdown;charset=utf-8'}));
    save.href=url;
    save.download='CC-Suno-Mashups-'+v.owner.replace(/[^\w-]/g,'_')+'-'+new Date().toISOString().slice(0,10)+'.md';
    save.hidden=false;
    status.textContent=results.filter(r=>r.match).length+' picks · '+results.length+'/'+names.length+' scanned · '+results.filter(r=>r.error).length+' errors';
    if(!signal.aborted)save.click();
  }
  function mount(){
    const v=view();
    if(!v){if(!running)host?.remove();return}
    if(host?.isConnected||running)return;
    if(url){URL.revokeObjectURL(url);url=null;}
    host=el('div','');
    host.style.cssText='flex:none;margin:6px 0';
    const root=host.attachShadow({mode:'open'});
    const style=el('style',':host{color:#fff;font:12px system-ui}section{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;background:#17151c;border-radius:12px;border-left:3px solid #ff3359}div{flex:1;min-width:145px;overflow-wrap:anywhere}b{font-size:13px}small{color:#ff7891;display:block;font:700 10px system-ui;letter-spacing:1px}span{display:block;color:#ddd;margin-top:3px}button,a{cursor:pointer;background:#ff4266;color:#160809;font:700 12px system-ui;border:none;padding:8px 12px;border-radius:18px;text-decoration:none}a{background:#f7ebee}');
    const box=el('section',''), info=el('div',''), status=el('span','Match lyrics and plan two balanced versions');
    const start=el('button','Find mashups'),save=el('a','Save .md');
    save.hidden=true;
    info.append(el('small','CUTTHROAT CARNIVORE'),el('b','CC Suno Mashup Finder'),status);
    box.append(info,start,save);
    root.append(style,box);
    v.scroll.before(host);
    start.onclick=async e=>{
      if(!e.isTrusted)return;
      if(running){job.abort();return}
      const fresh=view();
      if(!fresh)return;
      running=true;
      job=new AbortController();
      start.textContent='Stop';
      save.hidden=true;
      try{await scan(fresh,job.signal,status,save)}
      catch(err){status.textContent=job.signal.aborted?'Stopped':err.message}
      finally{running=false;start.textContent='Scan again'}
    };
  }
  setInterval(mount,900);
  mount();
})();
