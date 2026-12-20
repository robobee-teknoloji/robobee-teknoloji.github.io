'use strict';
const $=id=>document.getElementById(id);
const state={step:0,age:null,experience:new Set(),noExperience:false,slot:null,student:'',parent:'',phone:'',grade:'',consent:false,submitted:false,slotDate:null};
const bookingApi='https://robobee-ucretsiz-demo.zesty-crane-3335.chatgpt.site/api/demogorusme';
let availableSlots=null,slotsLoading=false,slotsError='',sending=false,lastPayload='',requestKey='';
const facts=[
'Kodlama etkinlikleri matematiksel ve mantıksal düşünme becerilerini destekler.',
'Canlı online derslerde çocuklar kendi kod bloklarını yazarak bağımsız üretmeyi öğrenir.',
'Oyun oynamak kadar oyun üretmek de eğlenceli! Kodlama verimli ekran kullanımını destekler.'
];
const hints=['Her yaş için keşfedilecek yeni bir şey var.','Herkesin başlangıç noktası farklı. Deneyimin olmasa da sorun değil!','15–20 dakikada seni ve ilgi alanlarını tanıyalım.','Bir adım daha: görüşme talebini tamamla.'];
const topics=[{name:'Scratch',image:'coding.webp',alt:'Blok kodlama ile oyun geliştirme'},{name:'PictoBlox',image:'ai.webp',alt:'Yapay zekâ kodlama ve algılama'},{name:'Tinkercad',image:'design.webp',alt:'3 boyutlu modelleme'},{name:'Arduino',image:'arduino.webp',alt:'Arduino robotik devreler'}];
const slots=[{day:'Pazartesi',dow:1,time:'18:30'},{day:'Salı',dow:2,time:'18:30'},{day:'Perşembe',dow:4,time:'18:30'},{day:'Cumartesi',dow:6,time:'15:00'},{day:'Cumartesi',dow:6,time:'16:00'},{day:'Cumartesi',dow:6,time:'16:30'}];
const dateISO=d=>d.toISOString().slice(0,10);
function nextDate(slot){
 const now=new Date();
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const d=new Date(today+'T12:00:00Z');
 d.setUTCDate(d.getUTCDate()+((slot.dow-d.getUTCDay()+7)%7));
 if(Date.parse(dateISO(d)+'T'+slot.time+':00+03:00')<=+now)d.setUTCDate(d.getUTCDate()+7);
 return dateISO(d);
}
const dateLabel=date=>new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'long',timeZone:'Europe/Istanbul'}).format(new Date(date+'T12:00:00+03:00'));
const names=['Yaş','Deneyim','Demo seçimi','Bilgiler'];
const colors=['#ffce4f','#59dca6','#55b7fa','#ff9266'];
const htmlEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function fetchSlots(){
 if(slotsLoading)return;
 slotsLoading=true;slotsError='';availableSlots=null;state.slot=null;state.slotDate=null;
 if(state.step===2)render();
 try{
  const r=await fetch(bookingApi+'/slots',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error();
  const p=await r.json();
  if(!Array.isArray(p.slots)||p.slots.length!==slots.length||p.slots.some((item,i)=>item.index!==i||item.start!==slots[i].time||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(item.date)||typeof item.available!=='boolean'))throw Error();
  availableSlots=p.slots;
 }catch{slotsError='Görüşme saatlerine şu anda ulaşılamıyor. Lütfen tekrar deneyin.';}
 finally{slotsLoading=false;if(state.step===2)render();}
}
function chosenDate(s){return state.slotDate||nextDate(s)}
function updateProgress(){
 $('progress').innerHTML=names.map((name,i)=>'<li class="'+(state.step>i?'done':state.step===i?'current':'')+'" style="--stepcolor:'+colors[i]+'"><button type="button" data-jump="'+i+'" '+(i>=state.step||sending?'disabled':'')+' aria-label="'+name+'" '+(i===state.step?'aria-current="step"':'')+'><div class="bar"></div>'+ (state.step>i?'✓ ':'')+name+'</button></li>').join('');
 $('stepCount').textContent=state.step>=4?'Tamamlandı':(state.step+1)+' / 4';
 $('sideHint').textContent=hints[Math.min(state.step,3)];
 document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{if(!state.submitted&&!sending){captureForm();state.step=+b.dataset.jump;render();if(state.step===2&&!availableSlots&&!slotsLoading)fetchSlots();}});
}
function basicActions(nextEnabled=true,label='İleri'){
 return '<div class="actions"><button type="button" class="secondary" id="backBtn" '+(state.step===0?'hidden':'')+'>Geri</button><span></span><button type="button" class="primary" id="nextBtn" '+(nextEnabled?'':'disabled')+'>'+label+'</button></div>';
}
function render(){
 updateProgress();const win=$('wizard');
 if(state.step===0){
  win.innerHTML='<div class="stage-label">Yaş seçimi</div><h2>Öğrencinin yaşı kaç?</h2><p class="sub">Çocuğunuza uygun keşif yolculuğunu birlikte planlayalım.</p><div class="hex-grid" role="group" aria-label="Öğrencinin yaşını seçin">'+Array.from({length:12},(_,i)=>i+6).map(age=>'<button type="button" class="hex '+(state.age===age?'selected':'')+'" data-age="'+age+'" aria-label="'+age+' yaş" aria-pressed="'+(state.age===age)+'"><span>'+age+'</span></button>').join('')+'</div><p class="note"><span>🐝</span> Yaş seçeneğine dokunarak maceraya başlayın.</p>';
  win.querySelectorAll('[data-age]').forEach(b=>b.onclick=()=>{state.age=+b.dataset.age;transition(1);});
 }else if(state.step===1){
  win.innerHTML='<div class="stage-label">Deneyim seçimi</div><h2>Daha önce kodlama yaptınız mı?</h2><p class="sub">Öğrencinin daha önce kullandığı veya eğitim aldığı uygulamalara dokunun. Birden fazlasını seçebilirsiniz.</p><div class="choices">'+topics.map((t,i)=>'<button class="choice '+(state.experience.has(t.name)?'selected':'')+'" data-topic="'+i+'" aria-pressed="'+state.experience.has(t.name)+'"><img src="'+t.image+'" alt="'+t.alt+'"><span class="choice-label">'+t.name+'<span class="check">✓</span></span></button>').join('')+'</div><button class="none '+(state.noExperience?'selected':'')+'" id="noneBtn" aria-pressed="'+state.noExperience+'"><span class="check">✓</span> Hiçbirini kullanmadı / eğitim almadı</button>'+basicActions(state.noExperience||state.experience.size>0);
  win.querySelectorAll('[data-topic]').forEach(b=>b.onclick=()=>{let n=topics[+b.dataset.topic].name;state.experience.has(n)?state.experience.delete(n):state.experience.add(n);state.noExperience=false;render()});
  $('noneBtn').onclick=()=>{state.noExperience=!state.noExperience;if(state.noExperience)state.experience.clear();render()};
 }else if(state.step===2){
  win.innerHTML='<div class="stage-label">Ücretsiz bireysel demo görüşmesi</div><h2>Demo görüşmeniz için gün ve saat seçin.</h2><div class="demo-banner"><div class="demo-symbol" aria-hidden="true">🐝</div><div><strong>15–20 dakika · Bireysel online görüşme</strong><p>Öğrencinin ön yeterliliğini ve ilgisini keşfediyor; eğitim planını anlattıktan sonra veliye kişiye özel dönüt veriyoruz.</p></div></div><p class="sub">Tercih ettiğiniz gün ve saati seçin (Türkiye saati). Randevu onayı için sizinle iletişime geçilecek.</p><div class="slots" role="group" aria-label="Demo randevusu gün ve saati">'+slots.map((s,i)=>'<button class="slot '+(state.slot===i?'selected':'')+'" data-slot="'+i+'" '+(availableSlots?.[i]?.available?'':'disabled')+' aria-pressed="'+(state.slot===i)+'"><span>'+s.day+'</span><strong>'+s.time.replace(':','.')+'</strong><small>'+(availableSlots?.[i]?.available?dateLabel(availableSlots[i].date):slotsLoading?'Kontrol ediliyor…':'Uygun değil')+'</small></button>').join('')+'</div>'+(slotsError?'<p class="form-error">'+slotsError+'</p><button type="button" class="secondary" id="retrySlots">Saatleri yeniden kontrol et</button>':'')+(availableSlots&&!availableSlots.some(s=>s.available)?'<p class="form-error">Şu an uygun görüşme saati bulunamadı.</p>':'')+basicActions(state.slot!==null&&!!state.slotDate);
  if($('retrySlots'))$('retrySlots').onclick=fetchSlots;
  win.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{state.slot=+b.dataset.slot;state.slotDate=availableSlots[state.slot].date;render()});
 }else if(state.step===3){
  const s=slots[state.slot];
  win.innerHTML='<div class="stage-label">Görüşme talebi</div><h2>Tanışmak için son bir adım!</h2><p class="sub">Öğrenci ve veli bilgilerini doldurun.</p><div class="summary-box"><b>'+s.day+' · '+dateLabel(chosenDate(s))+' · '+s.time.replace(':','.')+'</b><span>'+state.age+' yaş</span></div><form id="requestForm"><input name="website" type="text" value="" tabindex="-1" autocomplete="off" hidden aria-hidden="true"><div class="form-grid"><label class="field">Öğrenci adı soyadı<input name="student" autocomplete="off" required maxlength="100" value="'+htmlEsc(state.student)+'" placeholder="Öğrencinin adı soyadı"></label><label class="field">Öğrencinin sınıfı<input name="grade" autocomplete="off" required maxlength="30" value="'+htmlEsc(state.grade)+'" placeholder="Örn. 3. sınıf"></label><label class="field">Veli adı soyadı<input name="parent" autocomplete="name" maxlength="100" required value="'+htmlEsc(state.parent)+'" placeholder="Veli adı soyadı"></label><label class="field">Veli telefon numarası<input name="phone" type="tel" autocomplete="tel" inputmode="tel" required maxlength="22" value="'+htmlEsc(state.phone)+'" placeholder="05XX XXX XX XX"></label></div><label class="consent"><input type="checkbox" name="consent" '+(state.consent?'checked':'')+' required><span>Öğrencinin velisi olarak, demo görüşmesi için bu bilgilerin kullanılmasına ve randevu hakkında benimle iletişim kurulmasına izin veriyorum.</span></label><p class="form-error" id="formError" role="alert"></p><div class="actions"><button type="button" class="secondary" id="backBtn">Geri</button><button type="submit" class="primary" id="sendBtn">Talebimi gönder</button></div></form>';
  $('requestForm').addEventListener('submit',submit);
 }else{
  const s=slots[state.slot];
  win.innerHTML='<div class="success"><span class="success-icon">🎉</span><span class="status-pill">Onay bekliyor</span><h2>Demo talebiniz bize ulaştı!</h2><p><b>'+s.day+' · '+dateLabel(chosenDate(s))+' · '+s.time.replace(':','.')+'</b><br>Talebiniz RoboBee eğitim ekibine iletildi. Görüşmeniz ekibimizin onayı ve telefonla yapacağı bilgilendirme sonrasında kesinleşecektir.</p><button class="primary" id="discoverCourses">Atölyeleri ve eğitim fiyatlarını keşfet</button><button class="text-button" id="resetBtn">Yeniden dene</button></div>';
  $('discoverCourses').onclick=openCourses;
  $('resetBtn').onclick=()=>{Object.assign(state,{step:0,age:null,experience:new Set(),noExperience:false,slot:null,student:'',parent:'',phone:'',grade:'',consent:false,submitted:false,slotDate:null});availableSlots=null;lastPayload='';requestKey='';render()};
 }
 if($('backBtn'))$('backBtn').onclick=()=>{if(sending)return;captureForm();state.step--;render();if(state.step===2&&!availableSlots&&!slotsLoading)fetchSlots()};
 if($('nextBtn'))$('nextBtn').onclick=()=>transition(state.step+1);
}
let switching=false;
function transition(next){
 if(switching)return;switching=true;const stage=state.step;const win=$('wizard');
 win.innerHTML='<div class="load-state"><img src="brand-bee.png" alt="RoboBee"><h2>Bir sonraki keşfe hazırlanıyoruz!</h2><div class="fact">💡 '+facts[stage%facts.length]+'</div><div class="loading-track" aria-label="Yükleniyor"><i></i></div></div>';
 setTimeout(()=>{state.step=next;switching=false;render();if(next===2)fetchSlots();if(innerWidth<680)win.scrollIntoView({block:'nearest',behavior:'smooth'});},1750);
}
function captureForm(){
 const f=$('requestForm');if(!f)return;
 const d=new FormData(f);for(const k of ['student','parent','phone','grade'])state[k]=String(d.get(k)||'').trim();state.consent=d.get('consent')==='on';
}
async function submit(event){
 event.preventDefault();if(sending)return;captureForm();
 const phone=state.phone.replace(/[\s().-]/g,'').replace(/^(?:\+90|0090|90|0)(?=5\d{9}$)/,'');
 const error=$('formError');const button=$('sendBtn');const form=$('requestForm');
 if(!/^5\d{9}$/.test(phone)){error.textContent='Lütfen geçerli bir Türkiye cep telefonu numarası girin.';return;}
 if(state.student.length<2||state.parent.length<2||state.grade.length<1||!state.consent||!state.slotDate){error.textContent='Lütfen zorunlu bilgileri kontrol edin.';return;}
 const payload={student:state.student,parent:state.parent,phone:'+90'+phone,classLevel:state.grade,age:state.age,date:state.slotDate,start:slots[state.slot].time,topics:[...state.experience],consent:true,website:String(new FormData(form).get('website')||'')};
 const fingerprint=JSON.stringify(payload);
 if(fingerprint!==lastPayload){lastPayload=fingerprint;requestKey=crypto.randomUUID();}
 sending=true;button.disabled=true;button.textContent='Talep gönderiliyor…';$('backBtn').disabled=true;updateProgress();error.textContent='';
 try{
  const response=await fetch(bookingApi+'/request',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({...payload,idempotencyKey:requestKey}),signal:AbortSignal.timeout(15000)});
  const result=await response.json();
  if(!response.ok||result.ok!==true){
   if(response.status===409){availableSlots=null;error.textContent='Bu saat artık uygun değil. Geri dönüp başka bir saat seçin.';return;}
   error.textContent=result.error||'Talep kaydedilemedi. Lütfen tekrar deneyin.';return;
  }
  if(result.date!==payload.date||result.start!==payload.start){error.textContent='Talep sonucu doğrulanamadı. Lütfen tekrar deneyin.';return;}
  state.submitted=true;state.step=4;state.student=state.parent=state.phone=state.grade='';state.consent=false;lastPayload='';requestKey='';sending=false;render();
 }catch{error.textContent='Bağlantı kurulamadı. Talebinizi aynı bilgilerle yeniden gönderebilirsiniz.';}
 finally{
  sending=false;
  if(state.step===3){button.disabled=false;button.textContent='Talebimi gönder';$('backBtn').disabled=false;updateProgress();}
 }
}
function openCourses(){const c=$('courses');c.hidden=false;$('learnToggle').setAttribute('aria-expanded','true');$('learnToggle').querySelector('.chevron').textContent='−';$('learn').scrollIntoView({behavior:'smooth',block:'start'})}
$('courseTop').onclick=openCourses;
$('learnToggle').onclick=()=>{const c=$('courses');if(c.hidden){openCourses()}else{c.hidden=true;$('learnToggle').setAttribute('aria-expanded','false');$('learnToggle').querySelector('.chevron').textContent='＋'}};
document.querySelectorAll('.plan-detail-toggle').forEach(b=>b.onclick=()=>{const p=$(b.getAttribute('aria-controls'));p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));b.querySelector('.expand').textContent=p.hidden?'＋':'−'});
document.querySelectorAll('.book-again').forEach(b=>b.onclick=()=>{if(sending)return;captureForm();if(state.submitted){state.submitted=false;state.step=0;state.slot=null;state.slotDate=null;availableSlots=null;state.student=state.parent=state.phone=state.grade='';state.consent=false}render();$('mission').scrollIntoView({behavior:'smooth',block:'start'})});
render();

// Native scroll-snap supports touch, trackpad, keyboard and button navigation.
document.querySelectorAll('.scroll-track').forEach(track=>{
  const buttons=[...document.querySelectorAll('[data-track="'+track.id+'"]')];
  const update=()=>{
    const max=track.scrollWidth-track.clientWidth;
    buttons.forEach(b=>b.disabled=Number(b.dataset.direction)<0?track.scrollLeft<=3:track.scrollLeft>=max-3);
  };
  buttons.forEach(b=>b.addEventListener('click',()=>{
    const item=track.firstElementChild;
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    if(item)track.scrollBy({left:Number(b.dataset.direction)*(item.getBoundingClientRect().width+gap),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }));
  track.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  update();
});
const parentVideos=[...document.querySelectorAll('.video-card video')];
parentVideos.forEach(video=>video.addEventListener('play',()=>parentVideos.forEach(other=>{if(other!==video)other.pause()})));
