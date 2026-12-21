const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('./engine.js');
const song=(id,tags)=>({id,owner:id,title:'Track '+id,tags,seconds:180,remix:'unknown',...M.features(tags)});
test('public profile parser checks ownership, visibility and duplicate IDs',()=>{
  const clip={handle:'One',title:'Rain',is_public:true,id:'00000000-0000-0000-0000-000000000001',metadata:{tags:'Rock',duration:210}};
  const data='1a:'+JSON.stringify([clip,clip,{...clip,id:clip.id.replace(/1$/,'2'),is_public:false},{...clip,id:clip.id.replace(/1$/,'3'),handle:'two'}])+'\n';
  const html=data.match(/[\s\S]{1,70}/g).map(c=>'self.__next_f.push('+JSON.stringify([1,c])+')').join('');
  assert.deepEqual(M.parse(html,'one').map(s=>s.title),['Rain']);
  assert.throws(()=>M.parse('unavailable','one'));
});
test('tempo and key clues',()=>{
  assert.equal(M.features('140-160 BPM').bpm,null);
  assert.equal(M.features('130 BPM 140 BPM').bpm,null);
  assert.equal(M.features('A minor').key.major,M.features('C major').key.major);
  assert.equal(M.features('Db minor').key.major,M.features('C# minor').key.major);
  assert.equal(M.features('drop E').key,undefined);
});
test('half time and harmonic compatibility outrank weak suggestions',()=>{
  const a=song('a','rock 90 BPM A minor'), b=song('b','Rock 180 BPM C major'), c=song('c','rock 142 bpm F# major');
  const p=M.best([a],[c,b]);
  assert.equal(p.b,b);
  assert.match(p.why.join(' '),/half-time.*Relative keys/);
  assert.equal(M.best([a],[a]),undefined);
  assert.equal(M.best([a],[song('d','')]),undefined);
});
test('report escapes untrusted fields and lists coverage gaps',()=>{
  const a=song('a','rock'),b=song('b','rock');
  b.title='[spam](bad)\n<script>';
  const md=M.report('a',[a],[{name:'b',count:1,match:M.best([a],[b])},{name:'c',count:0,error:'HTTP 429'}],3);
  assert.doesNotMatch(md,/<script>|\[spam\]/);
  assert.match(md,/HTTP 429/);
  assert.match(md,/Partial scan/);
  assert.match(md,/BPM unknown/);
});
