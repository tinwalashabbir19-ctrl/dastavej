'use strict';
/* IntelliFit web core — offline, vanilla JS. Data files load before this file. */
var FOODS = Array.isArray(window.IF_FOODS) ? window.IF_FOODS : [
 {id:'roti',name:'Roti / Chapati',hindi:'रोटी',cat:'Grains',diet:'veg',unit:'piece',grams:30,kcal:90,protein:3,carbs:18,fat:0.5,fibre:2},
 {id:'dal',name:'Dal Tadka',hindi:'दाल',cat:'Dals',diet:'veg',unit:'katori',grams:150,kcal:180,protein:9,carbs:24,fat:5,fibre:6},
 {id:'rice',name:'Cooked Rice',hindi:'चावल',cat:'Grains',diet:'veg',unit:'katori',grams:150,kcal:195,protein:4,carbs:43,fat:0.5,fibre:1},
 {id:'paneer',name:'Paneer Sabzi',hindi:'पनीर',cat:'Vegetables',diet:'veg',unit:'katori',grams:150,kcal:260,protein:14,carbs:10,fat:18,fibre:2},
 {id:'egg',name:'Boiled Egg',hindi:'अंडा',cat:'Eggs',diet:'nonveg',unit:'piece',grams:50,kcal:78,protein:6.3,carbs:0.6,fat:5.3,fibre:0},
 {id:'milk',name:'Milk',hindi:'दूध',cat:'Dairy',diet:'veg',unit:'glass',grams:200,kcal:122,protein:6.4,carbs:9.6,fat:6.4,fibre:0},
 {id:'apple',name:'Apple',hindi:'सेब',cat:'Fruits',diet:'jain',unit:'piece',grams:150,kcal:78,protein:0.4,carbs:21,fat:0.2,fibre:3.6},
 {id:'banana',name:'Banana',hindi:'केला',cat:'Fruits',diet:'jain',unit:'piece',grams:100,kcal:89,protein:1.1,carbs:23,fat:0.3,fibre:2.6}
];
var QUOTES = Array.isArray(window.IF_QUOTES) && window.IF_QUOTES.length ? window.IF_QUOTES : [
 {text:'Small steps, done daily, become a strong life.',cat:'Motivation'},
 {text:'Your body hears everything your mind says. Speak kindly.',cat:'Mind'},
 {text:'Rest is not quitting. Rest is part of training.',cat:'Recovery'},
 {text:'Health is built in ordinary days, not perfect days.',cat:'Health'}
];
var PROGRAMS = Array.isArray(window.IF_PROGRAMS) ? window.IF_PROGRAMS : [
 {id:'walk-easy',title:'Gentle Walk and Breathe',cat:'Cardio',durMin:15,level:'Easy',intensity:'Gentle',desc:'A calm walk with steady breathing. Stop and rest whenever you need.',steps:[{name:'Warm up walk',detail:'Walk slowly and breathe through your nose.',seconds:180,reps:0,sets:1,restSec:30,cue:'Shoulders relaxed, look ahead.',easier:'Walk indoors at your own pace.'},{name:'Steady walk',detail:'Walk a little faster, still able to talk.',seconds:420,reps:0,sets:1,restSec:30,cue:'Swing your arms gently.',easier:'Slow down and take breaks.'},{name:'Cool down',detail:'Slow walk and deep breaths.',seconds:180,reps:0,sets:1,restSec:0,cue:'Let your breathing settle.',easier:'Sit and breathe slowly.'}]},
 {id:'chair-strength',title:'Chair Strength Basics',cat:'Strength',durMin:15,level:'Easy',intensity:'Gentle',desc:'Simple strength moves using a sturdy chair for support.',steps:[{name:'Sit to stand',detail:'Stand up from the chair and sit back slowly.',seconds:0,reps:8,sets:2,restSec:45,cue:'Feet flat, push through your heels.',easier:'Use your hands on the chair arms.'},{name:'Wall press',detail:'Press your palms into a wall and push away.',seconds:0,reps:10,sets:2,restSec:45,cue:'Keep your body in one line.',easier:'Stand closer to the wall.'}]},
 {id:'mobility-morning',title:'Morning Mobility Flow',cat:'Mobility',durMin:10,level:'Easy',intensity:'Gentle',desc:'Loosen joints gently to start the day well.',steps:[{name:'Neck and shoulders',detail:'Slow circles and shoulder rolls.',seconds:120,reps:0,sets:1,restSec:15,cue:'Move slowly, no forcing.',easier:'Make the circles smaller.'},{name:'Arm reaches',detail:'Reach one arm up, then the other.',seconds:120,reps:0,sets:1,restSec:15,cue:'Breathe out as you reach.',easier:'Reach only as high as comfortable.'}]}
];
var MEDITATIONS = Array.isArray(window.IF_MEDITATIONS) ? window.IF_MEDITATIONS : [
 {id:'calm-breath',title:'Calm Breathing',durMin:5,desc:'Slow breathing to settle the mind.',script:['Sit comfortably and relax your shoulders.','Breathe in slowly.','Breathe out slowly, a little longer.','Notice the cool air coming in and warm air going out.','If thoughts come, let them pass and return to the breath.','Open your eyes gently when you are ready.']},
 {id:'body-scan',title:'Body Scan Rest',durMin:10,desc:'Relax each part of the body, one by one.',script:['Lie or sit comfortably.','Bring attention to your feet and let them relax.','Move slowly up through your legs.','Relax your back, shoulders and arms.','Soften your face and jaw.','Rest in quiet breathing for a while.']}
];

var KEY = 'intellifit_v1';
function defaultState(){return {
 profile:null, goals:null,
 settings:{theme:'system',units:'metric',language:'en',fontSize:'normal',haptics:true,introSound:true,voice:true,stepSource:'auto',sleepBed:'22:30',sleepWake:'06:30',sleepTargetH:8,waterTargetMl:0,quietStart:'22:00',quietEnd:'07:00',watchNotify:{Readiness:true,Hydration:true,Workout:true,Meditation:true,Meals:true,Supplements:true,Sleep:true,Quote:true,Custom:true}},
 logs:{food:[],water:{},weight:[],sleep:[],workouts:[],supplements:[],suppLog:{},meditation:[],heart:[],steps:{}},
 reminders:null, favourites:[], customFoods:[], recipes:[], quoteFavs:[],
 devicePrefs:{lastSync:null,healthStatus:'Not checked yet',bleDevices:[],bleStatus:'Not connected',liveHeart:null,stepsToday:null,stepsSource:null},
 onboarded:false, lastProgramme:null, unfinished:null
};}
function seedReminders(){return [
 {id:'r-readiness',title:'Morning Readiness',body:'Check how you slept and how you feel today.',hour:7,minute:30,days:[0,1,2,3,4,5,6],sound:true,vibrate:true,snoozeMin:10,enabled:true,cat:'Custom'},
 {id:'r-hydration',title:'Morning Hydration',body:'Have a glass of water to start the day.',hour:10,minute:0,days:[0,1,2,3,4,5,6],sound:true,vibrate:true,snoozeMin:10,enabled:true,cat:'Hydration'},
 {id:'r-workout',title:'Scheduled Workout',body:'Time for your planned movement session.',hour:17,minute:0,days:[0,1,2,3,4,5,6],sound:true,vibrate:true,snoozeMin:15,enabled:true,cat:'Workout'},
 {id:'r-winddown',title:'Evening Wind-Down',body:'Dim the lights and prepare for sleep.',hour:21,minute:30,days:[0,1,2,3,4,5,6],sound:true,vibrate:true,snoozeMin:10,enabled:true,cat:'Sleep'},
 {id:'r-quote',title:'Morning Quote',body:'Your quote for today is ready in IntelliFit.',hour:7,minute:0,days:[0,1,2,3,4,5,6],sound:true,vibrate:false,snoozeMin:10,enabled:true,cat:'Quote'}
];}
var S = defaultState();
try{ var raw = localStorage.getItem(KEY); if(raw){ var p = JSON.parse(raw); S = Object.assign(defaultState(), p);
 S.settings = Object.assign(defaultState().settings, p.settings||{});
 S.settings.watchNotify = Object.assign(defaultState().settings.watchNotify, (p.settings&&p.settings.watchNotify)||{});
 S.logs = Object.assign(defaultState().logs, p.logs||{});
 S.devicePrefs = Object.assign(defaultState().devicePrefs, p.devicePrefs||{});
}}catch(e){}
if(!S.reminders) S.reminders = seedReminders();
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){ toast('Could not save. Storage may be full.'); } }
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function uid(p){return (p||'id')+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);}
function todayKey(d){ d=d||new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function addDays(key,n){ var d=new Date(key+'T12:00:00'); d.setDate(d.getDate()+n); return todayKey(d); }
function fmtDate(key){ try{return new Date(key+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'});}catch(e){return key;} }
function fmtTime(h,m){ var ap=h>=12?'PM':'AM'; var hh=h%12; if(hh===0)hh=12; return hh+':'+String(m).padStart(2,'0')+' '+ap; }
function round(n,d){ var f=Math.pow(10,d||0); return Math.round(n*f)/f; }
function toast(msg){ var t=$('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._h); t._h=setTimeout(function(){t.classList.remove('show');},3200); }
function haptic(ms){ if(!S.settings.haptics) return; try{ if(window.AndroidBridge&&AndroidBridge.vibrate) AndroidBridge.vibrate(ms||25); else if(navigator.vibrate) navigator.vibrate(ms||25);}catch(e){} }
function bridge(name){ try{ if(window.AndroidBridge && typeof AndroidBridge[name]==='function'){ return AndroidBridge[name].apply(AndroidBridge, Array.prototype.slice.call(arguments,1)); } }catch(e){} return undefined; }
function hasBridge(){ return !!window.AndroidBridge; }
function speak(text){ if(!S.settings.voice) return; try{ if(window.speechSynthesis){ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(text); u.rate=0.95; speechSynthesis.speak(u);} }catch(e){} }
function speakAlways(text){ try{ if(window.speechSynthesis){ speechSynthesis.cancel(); var u=new SpeechSynthesisUtterance(text); u.rate=0.95; speechSynthesis.speak(u);} else toast('Read aloud is not available on this device.'); }catch(e){ toast('Read aloud is not available on this device.'); } }

/* i18n: main nav + headings */
var I18N = {
 en:{today:'Today',progress:'Progress',training:'Training',wellness:'Wellness',profile:'Profile',nutrition:'Nutrition',quotes:'Daily Quote',devices:'Connected Devices',reminders:'Notifications and Reminders',settings:'App Settings',about:'About IntelliFit'},
 hi:{today:'आज',progress:'प्रगति',training:'प्रशिक्षण',wellness:'कल्याण',profile:'प्रोफ़ाइल',nutrition:'पोषण',quotes:'आज का विचार',devices:'जुड़े उपकरण',reminders:'सूचनाएँ और अनुस्मारक',settings:'ऐप सेटिंग',about:'IntelliFit के बारे में'},
 mr:{today:'आज',progress:'प्रगती',training:'प्रशिक्षण',wellness:'आरोग्य',profile:'प्रोफाइल',nutrition:'पोषण',quotes:'आजचा विचार',devices:'जोडलेली उपकरणे',reminders:'सूचना आणि स्मरणपत्रे',settings:'अ‍ॅप सेटिंग्ज',about:'IntelliFit बद्दल'}
};
function t(k){ var d=I18N[S.settings.language]||I18N.en; return d[k]||I18N.en[k]||k; }

/* Derived health numbers */
var ACT = {'Sedentary':1.2,'Lightly Active':1.375,'Moderately Active':1.55,'Very Active':1.725};
function calcTargets(p,goals){
 if(!p) return {bmi:0,kcal:2000,protein:80,waterMl:2400};
 var h=p.heightCm/100, bmi=h>0?p.weightKg/(h*h):0;
 var bmr = p.sex==='Female' ? 10*p.weightKg+6.25*p.heightCm-5*p.age-161 : 10*p.weightKg+6.25*p.heightCm-5*p.age+5;
 var kcal = Math.round(bmr*(ACT[p.activity]||1.375));
 var strength = goals && ((goals.primary||'').indexOf('Strength')>=0 || (goals.secondary||[]).indexOf('Improve Strength')>=0);
 return {bmi:round(bmi,1), kcal:kcal, protein:Math.round(p.weightKg*(strength?1.6:1.2)), waterMl:Math.round(p.weightKg*35/100)*100};
}
function targets(){ var tg=calcTargets(S.profile,S.goals); if(S.settings.waterTargetMl>0) tg.waterMl=S.settings.waterTargetMl; return tg; }
function latestWeight(){ var w=S.logs.weight; if(w.length) return w[w.length-1].kg; return S.profile?S.profile.weightKg:null; }
function weightDisp(kg){ if(kg==null) return '—'; return S.settings.units==='imperial' ? round(kg*2.20462,1)+' lb' : round(kg,1)+' kg'; }
function heightDisp(cm){ if(!cm) return '—'; if(S.settings.units==='imperial'){ var inch=cm/2.54; return Math.floor(inch/12)+' ft '+round(inch%12,1)+' in'; } return cm+' cm'; }
function waterDisp(ml){ if(S.settings.units==='imperial') return round(ml/29.5735,1)+' fl oz'; return ml>=1000? round(ml/1000,2)+' L ('+ml+' ml)' : ml+' ml'; }
function allFoods(){ return FOODS.concat(S.customFoods||[]); }
function foodById(id){ var f=allFoods(); for(var i=0;i<f.length;i++) if(f[i].id===id) return f[i]; return null; }
function dayFood(key){ return S.logs.food.filter(function(e){return e.date===key;}); }
function dayTotals(key){ var t2={kcal:0,protein:0,carbs:0,fat:0,fibre:0}; dayFood(key).forEach(function(e){ t2.kcal+=e.kcal; t2.protein+=e.protein; t2.carbs+=e.carbs; t2.fat+=e.fat; t2.fibre+=e.fibre; }); return t2; }
function quoteOfDay(){ var now=new Date(); var seed=now.getFullYear()*372+(now.getMonth()+1)*31+now.getDate(); return QUOTES[Math.abs(seed)%QUOTES.length]; }
function lastSleep(){ var s=S.logs.sleep; return s.length?s[s.length-1]:null; }
function sleepHours(e){ if(!e) return 0; if(e.hours) return e.hours; return 0; }
function todaySteps(){ var k=todayKey(); if(S.logs.steps && S.logs.steps[k]!=null) return S.logs.steps[k]; if(S.devicePrefs.stepsToday!=null && S.devicePrefs.stepsDate===k) return S.devicePrefs.stepsToday; return null; }

/* Theme + font */
function applyTheme(){ var mode=S.settings.theme; var dark = mode==='dark' || (mode==='system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
 document.documentElement.setAttribute('data-theme', dark?'dark':'light');
 document.documentElement.setAttribute('data-font', S.settings.fontSize||'normal');
 var mc=document.querySelector('meta[name="theme-color"]'); if(mc) mc.setAttribute('content', dark?'#071422':'#f4f7f5');
}
if(window.matchMedia){ try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); }catch(e){} }

/* Intro tone: heartbeat thump x2 + rising chime, oscillators only */
var audioCtx=null, introTonePlayed=false, introDone=false;
function playIntroTone(){
 if(introTonePlayed || !S.settings.introSound) return;
 try{ if(window.__ifReady && hasBridge() && bridge('isSilent')) return; }catch(e){}
 try{
  audioCtx = audioCtx || new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended'){ audioCtx.resume(); }
  var t0=audioCtx.currentTime+0.05;
  function thump(at){ var o=audioCtx.createOscillator(), g=audioCtx.createGain(); o.type='sine';
    o.frequency.setValueAtTime(72,at); o.frequency.exponentialRampToValueAtTime(42,at+0.22);
    g.gain.setValueAtTime(0.0001,at); g.gain.exponentialRampToValueAtTime(0.55,at+0.03); g.gain.exponentialRampToValueAtTime(0.0001,at+0.30);
    o.connect(g); g.connect(audioCtx.destination); o.start(at); o.stop(at+0.35); }
  thump(t0); thump(t0+0.34);
  [523.25,659.25,783.99].forEach(function(f,i){ var at=t0+0.75+i*0.28; var o=audioCtx.createOscillator(), g=audioCtx.createGain();
    o.type='sine'; o.frequency.value=f;
    g.gain.setValueAtTime(0.0001,at); g.gain.exponentialRampToValueAtTime(0.16,at+0.06); g.gain.exponentialRampToValueAtTime(0.0001,at+0.85);
    o.connect(g); g.connect(audioCtx.destination); o.start(at); o.stop(at+0.9); });
  introTonePlayed=true;
 }catch(e){ /* autoplay blocked: will retry on first tap */ }
}
function finishIntro(){
 if(introDone) return; introDone=true;
 var el=$('intro'); if(el) el.style.display='none';
 $('shell').hidden=false;
 go(S.onboarded && S.profile ? 'today' : 'onboarding');
}
function initIntro(){
 applyTheme(); renderNav('today');
 playIntroTone();
 var el=$('intro');
 function tap(){ if(!introTonePlayed) playIntroTone(); finishIntro(); }
 el.addEventListener('click', tap);
 $('introSkip').addEventListener('click', function(ev){ ev.stopPropagation(); finishIntro(); });
 setTimeout(finishIntro, 3600);
}

/* Navigation / routing */
var route={name:'today',param:null};
var NAV=[['today','🏠'],['progress','📈'],['training','🏃'],['wellness','🌿'],['profile','👤']];
function renderNav(active){
 $('bottomNav').innerHTML = NAV.map(function(n){
  return '<button type="button" class="nav-btn'+(active===n[0]?' active':'')+'" data-nav="'+n[0]+'"><span class="ic">'+n[1]+'</span><span>'+esc(t(n[0]))+'</span></button>';
 }).join('');
 Array.prototype.forEach.call(document.querySelectorAll('[data-nav]'), function(b){
  b.addEventListener('click', function(){ haptic(15); go(b.getAttribute('data-nav')); });
 });
}
var timers=[];
function clearTimers(){ timers.forEach(function(x){clearInterval(x);}); timers=[]; try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){} }
var navStack=[]; var navBack=false; var scrollPos={};
function go(name,param){
 clearTimers();
 try{ var _sc=$('app'); if(_sc && route.name) scrollPos[route.name]=_sc.scrollTop; }catch(e){}
 if(!navBack && route.name && route.name!==name) navStack.push({name:route.name,param:route.param});
 route={name:name,param:param||null};
 try{ if(navBack) history.replaceState({screen:name},'','#'+name); else history.pushState({screen:name},'','#'+name); }catch(e){}
 var main = NAV.map(function(n){return n[0];});
 renderNav(main.indexOf(name)>=0?name:(name==='onboarding'?'today':route._tab||'today'));
 if(main.indexOf(name)>=0) route._tab=name;
 var fn = SCREENS[name] || SCREENS.today;
 $('app').innerHTML = fn(param);
 bindCommon(); if(BIND[name]) BIND[name](param);
 try{ $('app').scrollTop = scrollPos[name]||0; }catch(e){}
}
/* One-step-back: exits only from Today (home dashboard). Returns true if handled. */
window.IFBack=function(){
 var modal=$('modalRoot');
 if(modal && modal.innerHTML){ modal.innerHTML=''; return true; }
 if(navStack.length){ var prev=navStack.pop(); navBack=true; go(prev.name,prev.param); navBack=false; return true; }
 if(route.name!=='today' && route.name!=='onboarding'){ navBack=true; go('today'); navBack=false; return true; }
 return false;
};
window.addEventListener('popstate',function(){ if(!window.IFBack()){ try{history.pushState({screen:route.name},'','#'+route.name);}catch(e){} } });
/* Horizontal swipe between main screens, both directions; vertical scroll untouched. */
(function(){
 var sx=0,sy=0,st=0;
 document.addEventListener('touchstart',function(e){
  if(e.touches.length!==1) return;
  var t=e.target;
  if(t.closest && t.closest('input,select,textarea,canvas,.modal-back,#bottomNav,.chips')){ sx=0; return; }
  sx=e.touches[0].clientX; sy=e.touches[0].clientY; st=Date.now();
 },{passive:true});
 document.addEventListener('touchend',function(e){
  if(!sx) return;
  var dx=e.changedTouches[0].clientX-sx, dy=e.changedTouches[0].clientY-sy;
  sx=0;
  if(Date.now()-st>700) return;
  if(Math.abs(dx)<72 || Math.abs(dy)>48) return;
  var main=NAV.map(function(n){return n[0];});
  var i=main.indexOf(route.name);
  if(i<0) return;
  var j=dx<0?i+1:i-1;
  if(j<0||j>=main.length) return;
  haptic(12); go(main[j]);
 },{passive:true});
})();
function topbar(sub){ return '<div class="topbar"><img class="logo" src="logo.png" alt="IntelliFit logo"><div><div class="brand">IntelliFit</div><div class="sub">'+esc(sub||'Quiet intelligence. Your health. Your progress. One place.')+'</div></div></div>'; }
function backHead(title,sub,backTo){ return '<div class="topbar"><button type="button" class="back-btn" data-go="'+esc(backTo||'today')+'" aria-label="Back">‹</button><div><div class="brand" style="font-size:1.35rem">'+esc(title)+'</div>'+(sub?'<div class="sub">'+esc(sub)+'</div>':'')+'</div></div>'; }
function badge(label,kind){ return '<span class="badge '+(kind||'')+'">'+esc(label)+'</span>'; }
function ringSVG(pct,centre,sub){
 var r=56,c=2*Math.PI*r,off=c*(1-Math.max(0,Math.min(1,pct)));
 return '<svg class="ring" viewBox="0 0 138 138" role="img" aria-label="'+esc(centre+' '+sub)+'"><circle class="track" cx="69" cy="69" r="'+r+'" fill="none" stroke-width="13"/><circle class="prog" cx="69" cy="69" r="'+r+'" fill="none" stroke-width="13" stroke-dasharray="'+c+'" stroke-dashoffset="'+off+'" transform="rotate(-90 69 69)"/><text x="69" y="66" text-anchor="middle" font-size="24">'+esc(centre)+'</text><text x="69" y="88" text-anchor="middle" font-size="12" fill="var(--muted)">'+esc(sub)+'</text></svg>';
}
function barRow(label,val,target,unit){
 var pct=target>0?Math.min(100,val/target*100):0;
 return '<div class="macro-row"><span>'+esc(label)+'</span><b>'+round(val,1)+' / '+round(target,0)+' '+esc(unit)+'</b></div><div class="bar"><i style="width:'+pct+'%"></i></div>';
}
function emptyState(icon,title,text,btnLabel,btnGo){
 return '<div class="empty"><span class="ic">'+icon+'</span><h3>'+esc(title)+'</h3><p class="muted" style="margin:8px 0 14px">'+esc(text)+'</p>'+(btnLabel?'<button type="button" class="btn primary" data-go="'+esc(btnGo)+'">'+esc(btnLabel)+'</button>':'')+'</div>';
}
function bindCommon(){
 Array.prototype.forEach.call(document.querySelectorAll('.back-btn'), function(b){
  b.addEventListener('click', function(ev){ ev.stopPropagation(); haptic(15); if(!window.IFBack()) go(b.getAttribute('data-go')||'today'); });
 });
 Array.prototype.forEach.call(document.querySelectorAll('[data-share-app]'), function(b){
  b.addEventListener('click', function(){ haptic(15); shareApp(b.getAttribute('data-share-app')); });
 });
 Array.prototype.forEach.call(document.querySelectorAll('[data-go]'), function(b){
  if(b.classList.contains('back-btn')) return;
  b.addEventListener('click', function(){ haptic(15); go(b.getAttribute('data-go'), b.getAttribute('data-param')); });
 });
}
function confirmModal(title,text,okLabel,onOk){
 $('modalRoot').innerHTML='<div class="modal-back"><div class="modal"><h2>'+esc(title)+'</h2><p class="muted" style="margin:10px 0 16px">'+esc(text)+'</p><div class="btn-row"><button type="button" class="btn" id="mCancel">Cancel</button><button type="button" class="btn danger" id="mOk">'+esc(okLabel||'Yes, continue')+'</button></div></div></div>';
 $('mCancel').onclick=function(){$('modalRoot').innerHTML='';};
 $('mOk').onclick=function(){$('modalRoot').innerHTML=''; onOk();};
}
function shareText(text){
 if(hasBridge() && bridge('shareText',text)!==undefined) return;
 if(navigator.share){ navigator.share({text:text}).catch(function(){}); return; }
 if(navigator.clipboard){ navigator.clipboard.writeText(text).then(function(){toast('Copied. You can paste it anywhere.');}); return; }
 toast(text);
}
var IPHONE_LINK='https://tinwalashabbir19-ctrl.github.io/intellifit/';
function shareApp(kind){
 if(kind==='android'){
  if(hasBridge() && bridge('shareApk')!==undefined){ toast('Choose WhatsApp or any app to send the IntelliFit Android file.'); return; }
  shareText('IntelliFit for Android: please ask for the IntelliFit-v1.0.5.apk file, shared from inside the IntelliFit Android app (Profile, App Settings, Share IntelliFit, Share Android APK). Download the file on the Android phone, tap it, and tap Install. If the phone asks, allow installing from that app once.');
  return;
 }
 shareText('IntelliFit for iPhone: open this link in Safari: '+IPHONE_LINK+' then tap Share, tap Add to Home Screen, and open IntelliFit from the Home Screen. Quiet intelligence. Your health. Your progress. One place.');
}
function shareSectionHTML(){
 return '<div class="card"><h2>📤 Share IntelliFit</h2>'+
 '<p class="muted">Send IntelliFit to family and friends. Android and iPhone versions are shared separately, please choose the right one for their phone.</p>'+
 '<div class="btn-row" style="flex-direction:column;align-items:stretch">'+
 '<button type="button" class="btn primary" data-share-app="android" style="min-height:64px;font-size:1.08rem;width:100%;flex:none">🤖 Share Android APK</button>'+
 '<button type="button" class="btn" data-share-app="iphone" style="min-height:64px;font-size:1.08rem;width:100%;flex:none">🍎 Share iPhone version</button></div>'+
 '<p class="muted small" style="margin-top:10px">'+(hasBridge()?'Share Android APK sends the actual IntelliFit install file from this phone. Share iPhone version sends the iPhone install link with simple steps.':'Share iPhone version sends the iPhone install link with simple steps. Share Android APK sends simple instructions for getting the Android install file.')+'</p></div>';
}
function downloadFile(name,content,mime){
 if(hasBridge()){ var r=bridge('saveFile',name,content,mime||'text/plain'); if(r!==undefined){ toast('Saved '+name); return; } }
 var blob=new Blob([content],{type:mime||'text/plain'}); var a=document.createElement('a');
 a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href); a.remove();},400);
}

/* ---------- Screens ---------- */
var SCREENS={}, BIND={};
var SECONDARY=['Improve Mobility','Flexibility','Build Endurance','Improve Strength','Balance','Posture','Core Stability','Cardiovascular Fitness','Movement Quality','Coordination','Recovery','General Fitness'];
var PRIMARY=['General Fitness','Lose Weight','Gain Weight','Improve Strength','Improve Mobility','Better Heart Health','Better Sleep and Recovery','Build Endurance'];
var obDraft=null;
SCREENS.onboarding=function(){
 var p=S.profile||{}; var g=S.goals||{};
 obDraft={photo:p.photo||null, secondary:(g.secondary||[]).slice()};
 return topbar('Welcome. Let us set up your health profile.')+
 '<h1 class="screen-title">Your profile</h1><p class="screen-sub">This helps IntelliFit calculate your daily calorie, protein and water targets. You can change everything later.</p>'+
 '<div class="card"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">'+
 '<img id="obPhoto" class="avatar" alt="Your photo" src="'+(p.photo?esc(p.photo):'logo.png')+'">'+
 '<div style="flex:1;min-width:200px"><h3>Your photo (optional)</h3><p class="muted small">Kept only on this device.</p><div class="btn-row"><label class="btn" style="flex:1 1 130px">Choose photo<input id="obFile" type="file" accept="image/*" hidden></label><button type="button" class="btn" id="obRemovePhoto">Remove</button></div></div></div>'+
 '<label class="f" for="obName">Full name</label><input id="obName" type="text" autocomplete="name" value="'+esc(p.name||'')+'" placeholder="Your name">'+
 '<div class="grid2"><div><label class="f" for="obAge">Age (years)</label><input id="obAge" type="number" min="5" max="110" value="'+esc(p.age||'')+'"></div>'+
 '<div><label class="f" for="obSex">Sex</label><select id="obSex">'+['Male','Female','Other'].map(function(x){return '<option'+(p.sex===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select></div>'+
 '<div><label class="f" for="obHeight">Height (cm)</label><input id="obHeight" type="number" min="80" max="250" value="'+esc(p.heightCm||'')+'"></div>'+
 '<div><label class="f" for="obWeight">Weight (kg)</label><input id="obWeight" type="number" step="0.1" min="20" max="350" value="'+esc(p.weightKg||'')+'"></div></div>'+
 '<label class="f" for="obActivity">Activity level</label><select id="obActivity">'+Object.keys(ACT).map(function(x){return '<option'+(p.activity===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select>'+
 '<label class="f" for="obPrimary">Primary goal</label><select id="obPrimary">'+PRIMARY.map(function(x){return '<option'+(g.primary===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select>'+
 '<label class="f">Secondary goals (tap to choose)</label><div class="chips" id="obSecondary">'+SECONDARY.map(function(x){return '<button type="button" class="chip'+(obDraft.secondary.indexOf(x)>=0?' active':'')+'" data-sec="'+esc(x)+'">'+esc(x)+'</button>';}).join('')+'</div>'+
 '<label class="f" for="obFood">Food preference</label><select id="obFood">'+['Veg','Jain','Non-Veg','Eggetarian'].map(function(x){return '<option'+(p.foodPref===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select>'+
 '<label class="f" for="obEquip">Equipment you have</label><select id="obEquip">'+['None','Home basics','Gym'].map(function(x){return '<option'+(p.equipment===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select>'+
 '<label class="f" for="obLimits">Any limitations we should respect? (optional)</label><textarea id="obLimits" placeholder="For example: knee pain, avoid jumping">'+esc(p.limitations||'')+'</textarea>'+
 '<div id="obSummary" style="margin-top:16px"></div>'+
 '<button type="button" class="btn primary block" id="obSave" style="margin-top:16px">Save and start</button></div>';
};
function obRead(){
 return {photo:obDraft.photo, name:$('obName').value.trim(), age:+$('obAge').value, sex:$('obSex').value,
 heightCm:+$('obHeight').value, weightKg:+$('obWeight').value, activity:$('obActivity').value,
 foodPref:$('obFood').value, equipment:$('obEquip').value, limitations:$('obLimits').value.trim()};
}
function obSummary(){
 var p=obRead(); var box=$('obSummary'); if(!box) return;
 if(!(p.age>0&&p.heightCm>0&&p.weightKg>0)){ box.innerHTML='<div class="notice">Fill age, height and weight to see your calculated targets.</div>'; return; }
 var tg=calcTargets(p,{primary:$('obPrimary').value,secondary:obDraft.secondary});
 box.innerHTML='<div class="notice good"><h3>Your calculated targets</h3>'+
 '<div class="kv"><span>Body Mass Index (BMI)</span><b>'+tg.bmi+'</b></div>'+
 '<div class="kv"><span>Daily calorie need</span><b>'+tg.kcal+' kcal</b></div>'+
 '<div class="kv"><span>Protein target</span><b>'+tg.protein+' g a day</b></div>'+
 '<div class="kv"><span>Water target</span><b>'+waterDisp(tg.waterMl)+' a day</b></div>'+
 '<p class="muted small" style="margin-top:8px">Calculated estimate from your age, sex, height, weight and activity. Adjust with your clinician if needed.</p></div>';
}
BIND.onboarding=function(){
 $('obFile').addEventListener('change',function(){ var f=this.files[0]; if(!f)return;
  var r=new FileReader(); r.onload=function(){ obDraft.photo=r.result; $('obPhoto').src=r.result; }; r.readAsDataURL(f); });
 $('obRemovePhoto').onclick=function(){ obDraft.photo=null; $('obPhoto').src='logo.png'; };
 Array.prototype.forEach.call(document.querySelectorAll('[data-sec]'),function(b){ b.onclick=function(){
  var v=b.getAttribute('data-sec'); var i=obDraft.secondary.indexOf(v);
  if(i>=0) obDraft.secondary.splice(i,1); else obDraft.secondary.push(v);
  b.classList.toggle('active'); obSummary(); };});
 ['obAge','obHeight','obWeight','obSex','obActivity','obPrimary'].forEach(function(id){ $(id).addEventListener('input',obSummary); $(id).addEventListener('change',obSummary); });
 obSummary();
 $('obSave').onclick=function(){
  var p=obRead();
  if(!p.name){ toast('Please enter your name.'); return; }
  if(!(p.age>0&&p.heightCm>0&&p.weightKg>0)){ toast('Please fill age, height and weight.'); return; }
  S.profile=p; S.goals={primary:$('obPrimary').value, secondary:obDraft.secondary.slice()}; S.onboarded=true;
  if(!S.logs.weight.length || S.logs.weight[S.logs.weight.length-1].kg!==p.weightKg)
    S.logs.weight.push({date:todayKey(),kg:p.weightKg,source:'You logged'});
  save(); toast('Welcome, '+p.name.split(' ')[0]+'. Your profile is saved.'); go('today');
 };
};

/* Readiness: only from real logged data */
function readiness(){
 var parts=[], score=0, used=0;
 var sl=lastSleep();
 if(sl && sl.date>=addDays(todayKey(),-1)){ var h=sleepHours(sl); used++; var s1=h>=7.5?100:h>=7?85:h>=6?65:h>=5?45:25; score+=s1; parts.push('Sleep last night: '+round(h,1)+' hours ('+(sl.source||'You logged')+')'); }
 var st=todaySteps();
 if(st!=null){ used++; score+= st>=8000?100:st>=5000?80:st>=3000?60:40; parts.push('Steps so far today: '+st.toLocaleString()); }
 var wk=S.logs.workouts.filter(function(w){return w.date>=addDays(todayKey(),-2);});
 if(S.logs.workouts.length){ used++; score+= wk.length?90:60; parts.push(wk.length?'You trained in the last 2 days.':'No workout logged in the last 2 days. Rest also matters.'); }
 if(used<2) return null;
 var avg=Math.round(score/used);
 var label=avg>=80?'Good readiness':avg>=60?'Moderate readiness':'Take it gently today';
 return {score:avg,label:label,parts:parts};
}
function suggestedProgramme(){
 var goals=((S.goals&&S.goals.secondary)||[]).concat(S.goals?[S.goals.primary]:[]);
 var want=null;
 if(goals.join(' ').indexOf('Mobility')>=0) want='Mobility';
 else if(goals.join(' ').indexOf('Strength')>=0) want='Strength';
 else if(goals.join(' ').indexOf('Balance')>=0) want='Balance';
 else if(goals.join(' ').indexOf('Endurance')>=0||goals.join(' ').indexOf('Heart')>=0) want='Cardio';
 var list=PROGRAMS.filter(function(p){return !want||p.cat===want;});
 if(!list.length) list=PROGRAMS;
 var day=new Date().getDate();
 return list[day%list.length];
}
function nextReminder(){
 var now=new Date(); var best=null;
 S.reminders.filter(function(r){return r.enabled;}).forEach(function(r){
  for(var d=0;d<8;d++){ var dt=new Date(now.getFullYear(),now.getMonth(),now.getDate()+d,r.hour,r.minute);
   if(dt>now && r.days.indexOf(dt.getDay())>=0){ if(!best||dt<best.dt) best={r:r,dt:dt}; break; } }
 });
 return best;
}
SCREENS.today=function(){
 var p=S.profile||{name:'Friend'}; var hr=new Date().getHours();
 var greet=hr<12?'Good morning':hr<17?'Good afternoon':'Good evening';
 var q=quoteOfDay(); var isFav=S.quoteFavs.indexOf(q.text)>=0;
 var tg=targets(); var tot=dayTotals(todayKey()); var remain=Math.max(0,tg.kcal-tot.kcal);
 var water=S.logs.water[todayKey()]||0;
 var rd=readiness(); var sl=lastSleep(); var st=todaySteps();
 var heart=S.logs.heart.length?S.logs.heart[S.logs.heart.length-1]:null;
 var prog=suggestedProgramme(); var nr=nextReminder();
 var due=S.logs.supplements; var taken=S.logs.suppLog[todayKey()]||{};
 var html=topbar()+'<h1 class="screen-title">'+greet+', '+esc((p.name||'Friend').split(' ')[0])+'</h1>'+
 '<p class="screen-sub">'+esc(new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))+'</p>';
 html+='<div class="card"><h2>💬 '+esc(t('quotes'))+'</h2><p class="quote-text">“'+esc(q.text)+'”</p><p class="muted small" style="margin-top:6px">'+esc(q.cat)+'</p>'+
 '<div class="btn-row"><button type="button" class="btn" id="qFav">'+(isFav?'❤️ Saved':'🤍 Save')+'</button><button type="button" class="btn" id="qShare">Share</button><button type="button" class="btn" id="qRead">🔊 Read aloud</button><button type="button" class="btn" data-go="quotes">More quotes</button></div></div>';
 html+='<div class="card"><h2>🌅 Readiness today</h2>';
 if(rd){ html+='<div class="ring-wrap">'+ringSVG(rd.score/100,rd.score,'out of 100')+'<div style="flex:1;min-width:200px"><h3>'+esc(rd.label)+'</h3>'+rd.parts.map(function(x){return '<p class="muted">• '+esc(x)+'</p>';}).join('')+'<p class="muted small" style="margin-top:6px">Calculated only from data you logged or your device measured.</p></div></div>'; }
 else html+='<p class="muted"><b>Not enough data yet.</b> Log last night\'s sleep and today\'s steps, and IntelliFit will show a readiness score from your real data. Nothing is guessed.</p><div class="btn-row"><button type="button" class="btn primary" data-go="sleep">Log sleep</button><button type="button" class="btn" data-go="devices">Connect device</button></div>';
 html+='</div>';
 html+='<div class="grid2">'+
 '<div class="card"><h3>👟 Steps today</h3>'+(st!=null?'<div class="metric">'+st.toLocaleString()+'</div>'+badge(S.devicePrefs.stepsSource==='device'?'Measured':'You logged','good'):'<p class="muted">No steps yet today.</p>')+'<div class="btn-row"><button type="button" class="btn" id="logSteps">Log steps</button></div></div>'+
 '<div class="card"><h3>😴 Sleep last night</h3>'+(sl?'<div class="metric">'+round(sleepHours(sl),1)+' h</div>'+badge(sl.source||'You logged','good')+'<p class="muted small">'+esc(fmtDate(sl.date))+'</p>':'<p class="muted">Not logged yet.</p>')+'<div class="btn-row"><button type="button" class="btn" data-go="sleep">Sleep details</button></div></div>'+
 '<div class="card"><h3>❤️ Heart rate</h3>'+(heart?'<div class="metric">'+heart.bpm+' <span class="small">bpm</span></div>'+badge(heart.source||'You logged','good'):'<p class="muted">No reading yet.</p>')+'<div class="btn-row"><button type="button" class="btn" data-go="heart">Heart details</button></div></div>'+
 '<div class="card"><h3>⚖️ Weight</h3><div class="metric">'+esc(weightDisp(latestWeight()))+'</div>'+badge('You logged','good')+'<div class="btn-row"><button type="button" class="btn" id="logWeight">Log weight</button></div></div></div>';
 if(prog) html+='<div class="card"><h2>🏃 Suggested workout today</h2><h3>'+esc(prog.title)+'</h3><p class="muted">'+esc(prog.desc)+'</p><p style="margin-top:8px">'+badge(prog.cat)+badge(prog.durMin+' minutes')+badge(prog.level)+badge(prog.intensity)+'</p><p class="muted small">Chosen from your goals. Listen to your body and stop if anything hurts.</p><div class="btn-row"><button type="button" class="btn primary" data-go="programme" data-param="'+esc(prog.id)+'">View programme</button><button type="button" class="btn" data-go="training">All training</button></div></div>';
 html+='<div class="card"><h2>🍽️ Food today</h2><div class="ring-wrap">'+ringSVG(tg.kcal?tot.kcal/tg.kcal:0,Math.round(remain),'kcal left')+
 '<div style="flex:1;min-width:210px"><p class="muted">Eaten <b>'+Math.round(tot.kcal)+' kcal</b> of '+tg.kcal+' kcal target. '+badge('Calculated estimate','warn')+'</p>'+
 barRow('Protein',tot.protein,tg.protein,'g')+barRow('Carbs',tot.carbs,Math.round(tg.kcal*0.5/4),'g')+barRow('Fat',tot.fat,Math.round(tg.kcal*0.3/9),'g')+
 '</div></div><div class="btn-row"><button type="button" class="btn primary" data-go="nutrition">Open nutrition</button><button type="button" class="btn" data-go="addfood" data-param="Breakfast">Add food</button></div></div>';
 html+='<div class="card"><h2>💧 Water today</h2><div class="ring-wrap">'+ringSVG(tg.waterMl?water/tg.waterMl:0,Math.round(tg.waterMl?water/tg.waterMl*100:0)+'%','of target')+
 '<div style="flex:1;min-width:200px"><div class="metric">'+esc(waterDisp(water))+'</div><p class="muted">Target '+esc(waterDisp(tg.waterMl))+' a day. '+badge('You logged','good')+'</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" data-water="250">+ 250 ml</button><button type="button" class="btn" data-water="500">+ 500 ml</button><button type="button" class="btn" data-go="hydration">Details</button></div></div></div></div>';
 html+='<div class="card"><h2>💊 Supplements due today</h2>';
 if(!due.length) html+='<p class="muted">No supplements added yet. IntelliFit only tracks what you take, it never prescribes.</p><div class="btn-row"><button type="button" class="btn" data-go="supplements">Add supplement</button></div>';
 else html+=due.map(function(s){ return '<label class="check-row"><input type="checkbox" data-supp="'+esc(s.id)+'"'+(taken[s.id]?' checked':'')+'><span><b>'+esc(s.name)+'</b> — '+esc(s.dose)+' · '+esc(s.timing)+'</span></label>'; }).join('')+'<div class="btn-row"><button type="button" class="btn" data-go="supplements">All supplements</button></div>';
 html+='</div>';
 html+='<div class="grid2"><div class="card"><h3>⏰ Next reminder</h3>'+(nr?'<p><b>'+esc(nr.r.title)+'</b></p><p class="muted">'+esc(fmtDate(todayKey(nr.dt)))+' at '+esc(fmtTime(nr.r.hour,nr.r.minute))+'</p>':'<p class="muted">No reminders switched on.</p>')+'<div class="btn-row"><button type="button" class="btn" data-go="reminders">Reminders</button></div></div>'+
 '<div class="card"><h3>⌚ Device sync</h3><p class="muted">'+(S.devicePrefs.lastSync?'Last synced '+esc(new Date(S.devicePrefs.lastSync).toLocaleString()):'Not synced yet.')+'</p><p class="muted small">'+esc(S.devicePrefs.healthStatus||'')+'</p><div class="btn-row"><button type="button" class="btn" data-go="devices">Connected devices</button></div></div></div>';
 return html;
};
BIND.today=function(){
 var q=quoteOfDay();
 $('qFav').onclick=function(){ var i=S.quoteFavs.indexOf(q.text); if(i>=0)S.quoteFavs.splice(i,1); else S.quoteFavs.push(q.text); save(); go('today'); };
 $('qShare').onclick=function(){ shareText('“'+q.text+'” — IntelliFit'); };
 $('qRead').onclick=function(){ speakAlways(q.text); };
 Array.prototype.forEach.call(document.querySelectorAll('[data-water]'),function(b){ b.onclick=function(){
  var k=todayKey(); S.logs.water[k]=(S.logs.water[k]||0)+(+b.getAttribute('data-water')); save(); haptic(20); go('today'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-supp]'),function(c){ c.onchange=function(){
  var k=todayKey(); S.logs.suppLog[k]=S.logs.suppLog[k]||{}; S.logs.suppLog[k][c.getAttribute('data-supp')]=c.checked; save(); toast(c.checked?'Marked as taken.':'Unmarked.'); };});
 $('logSteps').onclick=function(){ promptModal('Steps today','How many steps have you walked today?','number',todaySteps()||'',function(v){
  var n=parseInt(v,10); if(!(n>=0)){toast('Please enter a number.');return;}
  S.logs.steps=S.logs.steps||{}; S.logs.steps[todayKey()]=n; S.devicePrefs.stepsSource='manual'; save(); go('today'); }); };
 $('logWeight').onclick=function(){ promptModal('Log weight','Your weight in kg','number',latestWeight()||'',function(v){
  var n=parseFloat(v); if(!(n>0)){toast('Please enter your weight in kg.');return;}
  S.logs.weight.push({date:todayKey(),kg:n,source:'You logged'}); if(S.profile)S.profile.weightKg=n; save(); go('today'); }); };
};
function promptModal(title,label,type,value,onOk){
 $('modalRoot').innerHTML='<div class="modal-back"><div class="modal"><h2>'+esc(title)+'</h2><label class="f">'+esc(label)+'</label><input id="pmVal" type="'+type+'" value="'+esc(value)+'" step="any"><div class="btn-row"><button type="button" class="btn" id="pmCancel">Cancel</button><button type="button" class="btn primary" id="pmOk">Save</button></div></div></div>';
 $('pmCancel').onclick=function(){$('modalRoot').innerHTML='';};
 $('pmOk').onclick=function(){ var v=$('pmVal').value; $('modalRoot').innerHTML=''; onOk(v); };
 setTimeout(function(){ var i=$('pmVal'); if(i)i.focus(); },60);
}

/* Progress */
var progRange=30;
function series(days,fn){ var out=[]; for(var i=days-1;i>=0;i--){ var k=addDays(todayKey(),-i); out.push({date:k,value:fn(k)}); } return out; }
function drawChart(id,data,color,unit){
 var c=$(id); if(!c) return;
 var dpr=window.devicePixelRatio||1; var W=c.clientWidth||320,H=190;
 c.width=W*dpr; c.height=H*dpr; var x=c.getContext('2d'); x.scale(dpr,dpr);
 var dark=document.documentElement.getAttribute('data-theme')==='dark';
 var vals=data.map(function(d){return d.value;}).filter(function(v){return v!=null;});
 x.fillStyle=dark?'#a9bfd2':'#4c6478'; x.font='12px sans-serif';
 if(!vals.length){ x.fillText('No data in this period yet.',14,40); return; }
 var max=Math.max.apply(null,vals), min=Math.min.apply(null,vals);
 if(max===min){max+=1;min=Math.max(0,min-1);}
 var padL=44,padR=10,padT=16,padB=30, iw=W-padL-padR, ih=H-padT-padB;
 x.strokeStyle=dark?'#1e3a56':'#d5e2da';
 for(var g=0;g<=3;g++){ var y=padT+ih*g/3; x.beginPath();x.moveTo(padL,y);x.lineTo(W-padR,y);x.stroke();
  x.fillText(String(round(max-(max-min)*g/3,1)),4,y+4); }
 var bw=iw/data.length;
 data.forEach(function(d,i){ if(d.value==null) return;
  var h=(d.value-min)/(max-min)*ih; if(h<3)h=3;
  x.fillStyle=color; var bx=padL+i*bw+bw*0.18;
  x.beginPath(); if(x.roundRect)x.roundRect(bx,padT+ih-h,bw*0.64,h,4); else x.rect(bx,padT+ih-h,bw*0.64,h); x.fill(); });
 x.fillStyle=dark?'#a9bfd2':'#4c6478';
 x.fillText(fmtDate(data[0].date),padL,H-8);
 var last=fmtDate(data[data.length-1].date); x.fillText(last,W-padR-x.measureText(last).width,H-8);
 x.fillText(unit||'',padL,12);
}
SCREENS.progress=function(){
 var days=progRange;
 var wByDate={}; S.logs.weight.forEach(function(w){wByDate[w.date]=w.kg;});
 var sByDate={}; S.logs.sleep.forEach(function(s){sByDate[s.date]=sleepHours(s);});
 var from=addDays(todayKey(),-(days-1));
 var workouts=S.logs.workouts.filter(function(w){return w.date>=from;});
 var weeks=Math.max(1,days/7); var adherence=Math.min(100,Math.round(workouts.length/(weeks*3)*100));
 var html=topbar()+ '<h1 class="screen-title">'+esc(t('progress'))+'</h1><p class="screen-sub">Your real logged data, shown plainly. Empty charts mean nothing logged yet, never invented numbers.</p>';
 html+='<div class="chips">'+[[7,'7 days'],[30,'30 days'],[90,'90 days'],[365,'1 year']].map(function(r){
  return '<button type="button" class="chip'+(progRange===r[0]?' active':'')+'" data-range="'+r[0]+'">'+r[1]+'</button>'; }).join('')+'</div>';
 function chartCard(title,id,emptyText,goTo,btn){
  return '<div class="card"><h2>'+title+'</h2><canvas class="chart" id="'+id+'"></canvas><p class="muted small">'+emptyText+'</p>'+(goTo?'<div class="btn-row"><button type="button" class="btn" data-go="'+goTo+'">'+btn+'</button></div>':'')+'</div>';
 }
 html+=chartCard('⚖️ Weight trend','chWeight',S.logs.weight.length?'Latest: '+weightDisp(latestWeight())+'.':'No weight logged yet.','today','Log weight on Today');
 html+=chartCard('😴 Sleep duration (hours)','chSleep',S.logs.sleep.length?'':'No sleep logged yet.','sleep','Log sleep');
 html+=chartCard('👟 Steps','chSteps','','devices','Connect or log steps');
 html+=chartCard('🍽️ Calories eaten (kcal)','chCal','Estimated values from your food log.','nutrition','Open nutrition');
 html+=chartCard('💧 Hydration (ml)','chWater','','hydration','Open hydration');
 html+='<div class="card"><h2>🏃 Workout adherence</h2><div class="ring-wrap">'+ringSVG(adherence/100,adherence+'%','of 3 a week')+
 '<div style="flex:1;min-width:200px"><p class="muted">'+workouts.length+' workout'+(workouts.length===1?'':'s')+' logged in this period. The guide is 3 sessions a week, adjust to your body and advice.</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" data-go="training">Go to training</button></div></div></div></div>';
 /* Milestones */
 var ms=[];
 if(S.logs.workouts.length>=1)ms.push('First workout logged 🎉');
 if(S.logs.workouts.length>=10)ms.push('10 workouts logged 💪');
 if(S.logs.workouts.length>=25)ms.push('25 workouts logged 🌟');
 if(S.logs.sleep.length>=7)ms.push('7 nights of sleep logged 😴');
 if(S.logs.food.length>=20)ms.push('20 foods logged 🍽️');
 if(S.logs.meditation.length>=5)ms.push('5 meditation sessions 🧘');
 var waterDays=Object.keys(S.logs.water).filter(function(k){return S.logs.water[k]>=targets().waterMl;}).length;
 if(waterDays>=7)ms.push('Water target met on 7 days 💧');
 html+='<div class="card"><h2>🏅 Milestones</h2>'+(ms.length?ms.map(function(m){return '<p style="padding:7px 0">• '+esc(m)+'</p>';}).join(''):'<p class="muted">Your first milestone is waiting. Log a workout, a meal or a night of sleep to begin.</p>')+'</div>';
 /* Intelligence report from actual logs */
 html+='<div class="card"><h2>🧠 Your plain-language report</h2>'+reportHTML(days)+'</div>';
 return html;
};
function reportHTML(days){
 var from=addDays(todayKey(),-(days-1)); var lines=[];
 var sleeps=S.logs.sleep.filter(function(s){return s.date>=from;});
 if(sleeps.length>=3){ var avg=sleeps.reduce(function(a,s){return a+sleepHours(s);},0)/sleeps.length;
  lines.push('You logged '+sleeps.length+' nights of sleep, averaging '+round(avg,1)+' hours. '+(avg>=7?'That is a healthy range for most adults.':'Most adults do best with 7 to 9 hours, so a slightly earlier bedtime may help.')); }
 var wts=S.logs.weight.filter(function(w){return w.date>=from;});
 if(wts.length>=2){ var diff=round(wts[wts.length-1].kg-wts[0].kg,1);
  lines.push('Your weight moved '+(diff>0?'up '+diff+' kg':diff<0?'down '+Math.abs(diff)+' kg':'stayed steady')+' in this period, from '+wts.length+' weigh-ins.'); }
 var wk=S.logs.workouts.filter(function(w){return w.date>=from;});
 if(wk.length) lines.push('You completed '+wk.length+' training session'+(wk.length===1?'':'s')+', totalling about '+wk.reduce(function(a,w){return a+(w.minutes||0);},0)+' minutes.');
 var foodDays={}; S.logs.food.forEach(function(e){ if(e.date>=from) foodDays[e.date]=true; });
 var fd=Object.keys(foodDays).length;
 if(fd){ var totK=Object.keys(foodDays).reduce(function(a,k){return a+dayTotals(k).kcal;},0);
  lines.push('You logged food on '+fd+' day'+(fd===1?'':'s')+', averaging about '+Math.round(totK/fd)+' kcal on those days (estimated values). Your target is '+targets().kcal+' kcal.'); }
 var wd=Object.keys(S.logs.water).filter(function(k){return k>=from&&S.logs.water[k]>0;});
 if(wd.length){ var avgW=Math.round(wd.reduce(function(a,k){return a+S.logs.water[k];},0)/wd.length);
  lines.push('On days you logged water, you averaged '+waterDisp(avgW)+' against a target of '+waterDisp(targets().waterMl)+'.'); }
 if(!lines.length) return '<p class="muted">Not enough logged data yet for a report. Log sleep, food, water or a workout for a few days and this report will describe your real patterns. IntelliFit never invents health data.</p><div class="btn-row"><button type="button" class="btn primary" data-go="today">Start on Today</button></div>';
 return lines.map(function(l){return '<p class="muted" style="margin-bottom:10px">• '+esc(l)+'</p>';}).join('')+'<p class="muted small">Based only on what you logged or your device measured. This is general information, not medical advice.</p>';
}
BIND.progress=function(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-range]'),function(b){ b.onclick=function(){ progRange=+b.getAttribute('data-range'); go('progress'); };});
 var days=Math.min(progRange,90); /* chart density cap; report uses full range */
 var wByDate={}; S.logs.weight.forEach(function(w){wByDate[w.date]=w.kg;});
 var sByDate={}; S.logs.sleep.forEach(function(s){sByDate[s.date]=round(sleepHours(s),1);});
 drawChart('chWeight',series(days,function(k){return wByDate[k]!=null?wByDate[k]:null;}),'#f5b544','kg');
 drawChart('chSleep',series(days,function(k){return sByDate[k]!=null?sByDate[k]:null;}),'#818cf8','hours');
 drawChart('chSteps',series(days,function(k){return (S.logs.steps&&S.logs.steps[k]!=null)?S.logs.steps[k]:null;}),'#34d399','steps');
 drawChart('chCal',series(days,function(k){var v=dayTotals(k).kcal;return v>0?Math.round(v):null;}),'#fb923c','kcal');
 drawChart('chWater',series(days,function(k){return S.logs.water[k]>0?S.logs.water[k]:null;}),'#38bdf8','ml');
};

/* Training */
var trainCat='All';
var TRAIN_CATS=['Cardio','Strength','Tai Chi','Mobility','Balance','Posture','Core','Flexibility','Recovery'];
var CAT_ICON={'Cardio':'❤️','Strength':'💪','Tai Chi':'☯️','Mobility':'🤸','Balance':'⚖️','Posture':'🧍','Core':'🎯','Flexibility':'🌿','Recovery':'🌙'};
SCREENS.training=function(){
 var cont=null;
 if(S.unfinished) cont=PROGRAMS.filter(function(p){return p.id===S.unfinished;})[0];
 if(!cont && S.lastProgramme) cont=PROGRAMS.filter(function(p){return p.id===S.lastProgramme;})[0];
 if(!cont) cont=suggestedProgramme();
 var list=PROGRAMS.filter(function(p){return trainCat==='All'||p.cat===trainCat;});
 var html=topbar()+'<h1 class="screen-title">'+esc(t('training'))+'</h1><p class="screen-sub">Gentle, guided movement. Warm up, breathe, and stop if anything hurts.</p>';
 if(cont) html+='<div class="card"><h2>▶️ Continue training</h2><h3>'+esc(cont.title)+'</h3><p class="muted">'+esc(cont.desc)+'</p><p style="margin-top:8px">'+badge(cont.cat)+badge(cont.durMin+' minutes')+badge(cont.level)+'</p><div class="btn-row"><button type="button" class="btn primary" data-go="programme" data-param="'+esc(cont.id)+'">Continue</button></div></div>';
 html+='<div class="grid3">'+TRAIN_CATS.map(function(c){
  var n=PROGRAMS.filter(function(p){return p.cat===c;}).length;
  return '<button type="button" class="tile" data-cat="'+esc(c)+'"><span class="ic">'+CAT_ICON[c]+'</span><b>'+esc(c)+'</b><span>'+n+' programme'+(n===1?'':'s')+'</span></button>'; }).join('')+'</div>';
 html+='<div class="chips"><button type="button" class="chip'+(trainCat==='All'?' active':'')+'" data-cat="All">All programmes</button></div>';
 html+='<div class="card"><h2>'+esc(trainCat==='All'?'All programmes':trainCat+' programmes')+'</h2>';
 if(!list.length) html+=emptyState('🌱','No programme here yet','Try another category. New programmes can be added in a future update.','See all',null)+'<div class="btn-row"><button type="button" class="btn" data-cat="All">See all programmes</button></div>';
 else html+=list.map(function(p){ return '<button type="button" class="list-item" data-go="programme" data-param="'+esc(p.id)+'"><span style="font-size:1.5rem">'+(CAT_ICON[p.cat]||'🏃')+'</span><span class="grow"><b>'+esc(p.title)+'</b><br><span class="muted small">'+esc(p.cat)+' · '+p.durMin+' minutes · '+esc(p.level)+' · '+esc(p.intensity)+'</span></span><span>›</span></button>'; }).join('');
 html+='</div>';
 /* Heart-rate guidance from age */
 var age=S.profile?S.profile.age:0;
 if(age>0){ var maxHr=220-age;
  html+='<div class="card"><h2>❤️ Your heart-rate guide</h2><p class="muted">Based on your age ('+age+'), your estimated maximum heart rate is about <b>'+maxHr+' beats per minute</b>. This is a general estimate, not a medical measure.</p>'+
  '<div class="kv"><span>Gentle zone (warm up, recovery)</span><b>'+Math.round(maxHr*0.5)+'–'+Math.round(maxHr*0.6)+' bpm</b></div>'+
  '<div class="kv"><span>Steady zone (can still talk)</span><b>'+Math.round(maxHr*0.6)+'–'+Math.round(maxHr*0.7)+' bpm</b></div>'+
  '<div class="kv"><span>Brisk zone (short phrases only)</span><b>'+Math.round(maxHr*0.7)+'–'+Math.round(maxHr*0.8)+' bpm</b></div>'+
  '<div class="notice">Stay in the gentle and steady zones unless your clinician has advised otherwise. IntelliFit does not push high-intensity training. Stop and rest if you feel dizzy, chest pain, or unusual breathlessness, and seek medical help if it continues.</div></div>';
 }
 return html;
};
BIND.training=function(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-cat]'),function(b){ b.onclick=function(){ trainCat=b.getAttribute('data-cat'); go('training'); };});
};
function progById(id){ return PROGRAMS.filter(function(p){return p.id===id;})[0]||PROGRAMS[0]; }
SCREENS.programme=function(id){
 var p=progById(id); if(!p) return emptyState('🌱','Programme not found','Please choose another programme.','Training','training');
 return backHead(p.title,p.cat+' · '+p.durMin+' minutes','training')+
 '<div class="card"><p class="muted">'+esc(p.desc)+'</p><p style="margin-top:10px">'+badge(p.level)+badge(p.intensity)+badge(p.steps.length+' steps')+'</p>'+
 '<div class="notice">Move at your own pace. Mild effort is good, sharp pain is a signal to stop. Keep water nearby.</div>'+
 '<button type="button" class="btn primary block" data-go="player" data-param="'+esc(p.id)+'">Start guided session</button></div>'+
 '<div class="card"><h2>What you will do</h2>'+p.steps.map(function(s,i){
  return '<div class="kv"><span><b>'+(i+1)+'. '+esc(s.name)+'</b><br><span class="muted small">'+esc(s.detail)+'</span></span><b>'+(s.seconds?Math.round(s.seconds/60*10)/10+' min':s.reps+' reps')+(s.sets>1?' × '+s.sets+' sets':'')+'</b></div>'; }).join('')+'</div>';
};

/* Guided session player */
var player=null;
SCREENS.player=function(id){
 var p=progById(id);
 player={prog:p,step:0,set:1,phase:'work',left:0,paused:false,started:Date.now(),done:false};
 return backHead(p.title,'Guided session','programme')+'<div id="playerBox"></div>';
};
function playerStep(){ return player.prog.steps[player.step]; }
function renderPlayer(){
 var box=$('playerBox'); if(!box||!player) return;
 var p=player.prog, s=playerStep();
 if(player.done){ renderPlayerFinish(); return; }
 var total=p.steps.length;
 var head='<div class="card"><p class="muted">Step '+(player.step+1)+' of '+total+(s.sets>1?' · Set '+player.set+' of '+s.sets:'')+'</p>'+
 '<div class="bar" style="margin-top:10px"><i style="width:'+Math.round(player.step/total*100)+'%"></i></div>';
 if(player.phase==='rest'){
  box.innerHTML=head+'<h2 style="text-align:center">🌿 Rest</h2><div class="timer-big" id="pTimer">'+player.left+'</div>'+
  '<p class="muted" style="text-align:center">Breathe slowly. Next: '+esc(s.name)+'</p>'+
  '<div class="btn-row"><button type="button" class="btn" id="pPause">'+(player.paused?'Resume':'Pause')+'</button><button type="button" class="btn primary" id="pSkip">Skip rest</button></div></div>';
 } else {
  box.innerHTML=head+'<h2>'+esc(s.name)+'</h2><p class="muted" style="font-size:1.08rem">'+esc(s.detail)+'</p>'+
  (s.seconds?'<div class="timer-big" id="pTimer">'+fmtClock(player.left)+'</div>':'<div class="timer-big">'+s.reps+' <span style="font-size:1.2rem">reps</span></div>')+
  '<div class="notice good"><b>Form cue:</b> '+esc(s.cue||'Move slowly and breathe.')+'</div>'+
  '<div class="notice"><b>Easier alternative:</b> '+esc(s.easier||'Make the movement smaller or rest.')+'</div>'+
  '<label class="check-row"><input type="checkbox" id="pVoice"'+(S.settings.voice?' checked':'')+'><span>Voice guidance</span></label>'+
  '<div class="btn-row">'+(s.seconds?'<button type="button" class="btn" id="pPause">'+(player.paused?'Resume':'Pause')+'</button>':'')+
  '<button type="button" class="btn primary" id="pNext">'+(s.sets>1&&player.set<s.sets?'Done set':'Done step')+'</button>'+
  '<button type="button" class="btn" id="pSkipStep">Skip step</button></div>'+
  '<div class="btn-row"><button type="button" class="btn danger" id="pEnd">End session</button></div></div>';
 }
 var pb=$('pPause'); if(pb) pb.onclick=function(){ player.paused=!player.paused; renderPlayer(); };
 var sk=$('pSkip'); if(sk) sk.onclick=function(){ player.phase='work'; startStepTimer(); renderPlayer(); };
 var nx=$('pNext'); if(nx) nx.onclick=advancePlayer;
 var ss=$('pSkipStep'); if(ss) ss.onclick=function(){ nextStep(); };
 var en=$('pEnd'); if(en) en.onclick=function(){ S.unfinished=p.id; save(); toast('Session saved as unfinished. You can continue later.'); go('training'); };
 var vc=$('pVoice'); if(vc) vc.onchange=function(){ S.settings.voice=vc.checked; save(); if(!vc.checked&&window.speechSynthesis)speechSynthesis.cancel(); };
}
function fmtClock(sec){ sec=Math.max(0,sec); return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'); }
function startStepTimer(){
 var s=playerStep(); player.left=s.seconds||0;
 if(S.settings.voice) speak(s.name+'. '+s.detail);
}
function advancePlayer(){
 var s=playerStep();
 if(s.sets>1 && player.set<s.sets){
  player.set++;
  if(s.restSec>0){ player.phase='rest'; player.left=s.restSec; if(S.settings.voice)speak('Rest for '+s.restSec+' seconds.'); }
  else startStepTimer();
  renderPlayer(); return;
 }
 nextStep();
}
function nextStep(){
 player.set=1; player.phase='work';
 if(player.step>=player.prog.steps.length-1){ player.done=true; renderPlayer(); return; }
 player.step++; startStepTimer(); renderPlayer();
}
function renderPlayerFinish(){
 var box=$('playerBox'); var p=player.prog;
 var mins=Math.max(1,Math.round((Date.now()-player.started)/60000));
 box.innerHTML='<div class="card"><h2>🎉 Session complete</h2><p class="muted">Well done. You finished '+esc(p.title)+' in about '+mins+' minutes.</p>'+
 '<label class="f">How hard did it feel? (1 very easy, 10 very hard)</label><div class="chips" id="effortChips">'+
 [1,2,3,4,5,6,7,8,9,10].map(function(n){return '<button type="button" class="chip" data-effort="'+n+'">'+n+'</button>';}).join('')+'</div>'+
 '<label class="f">Any pain during the session?</label><div class="chips"><button type="button" class="chip" id="painNo">No pain</button><button type="button" class="chip" id="painYes">Yes, some pain</button></div>'+
 '<div id="painNote"></div>'+
 '<button type="button" class="btn primary block" id="pSave" style="margin-top:14px">Save session</button></div>';
 var effort=null,pain=null;
 Array.prototype.forEach.call(document.querySelectorAll('[data-effort]'),function(b){ b.onclick=function(){
  effort=+b.getAttribute('data-effort');
  Array.prototype.forEach.call(document.querySelectorAll('[data-effort]'),function(x){x.classList.remove('active');});
  b.classList.add('active'); };});
 $('painNo').onclick=function(){ pain=false; $('painNo').classList.add('active'); $('painYes').classList.remove('active'); $('painNote').innerHTML=''; };
 $('painYes').onclick=function(){ pain=true; $('painYes').classList.add('active'); $('painNo').classList.remove('active');
  $('painNote').innerHTML='<div class="notice">Thank you for saying so. Please stop this movement for now, rest, and let the area settle. If pain continues, gets worse, or worries you, please speak with your clinician or physiotherapist before repeating it. Gentle rest is part of progress.</div>'; };
 $('pSave').onclick=function(){
  S.logs.workouts.push({id:uid('wk'),date:todayKey(),programmeId:p.id,title:p.title,cat:p.cat,minutes:mins,effort:effort,pain:!!pain,source:'You logged'});
  S.lastProgramme=p.id; S.unfinished=null; save(); toast('Session saved. Well done!'); go('training');
 };
}
BIND.player=function(){
 S.unfinished=player.prog.id; S.lastProgramme=player.prog.id; save();
 startStepTimer(); renderPlayer();
 var iv=setInterval(function(){
  if(!player||player.done||player.paused) return;
  var s=playerStep();
  if(player.phase==='rest'||s.seconds){
   player.left--;
   var el=$('pTimer'); if(el) el.textContent=player.phase==='rest'?player.left:fmtClock(player.left);
   if(player.left<=0){ haptic(120);
    if(player.phase==='rest'){ player.phase='work'; startStepTimer(); renderPlayer(); }
    else advancePlayer();
   }
  }
 },1000);
 timers.push(iv);
};

/* Wellness hub */
SCREENS.wellness=function(){
 var tiles=[['sleep','😴','Sleep','Last night, target and consistency'],['supplements','💊','Supplements','Track what you take, tick off daily'],['heart','❤️','Heart','Heart rate readings and trend'],['nutrition','🍽️','Nutrition','Indian food diary and targets'],['hydration','💧','Hydration','Water ring and quick add'],['meditation','🧘','Meditation','Guided calm and breathing'],['quotes','💬','Daily Quote','Motivation for today'],['devices','⌚','Connected Devices','Watch, phone and Bluetooth gear']];
 return topbar()+'<h1 class="screen-title">'+esc(t('wellness'))+'</h1><p class="screen-sub">Everything for rest, recovery and daily health, in one place.</p>'+
 '<div class="grid2">'+tiles.map(function(x){return '<button type="button" class="tile" data-go="'+x[0]+'"><span class="ic">'+x[1]+'</span><b>'+esc(x[2])+'</b><span>'+esc(x[3])+'</span></button>';}).join('')+'</div>';
};

/* Sleep */
SCREENS.sleep=function(){
 var sl=lastSleep(); var last7=S.logs.sleep.slice(-7);
 var cons=null;
 if(S.logs.sleep.length>=3){ var hrs=S.logs.sleep.slice(-7).map(sleepHours);
  var mean=hrs.reduce(function(a,b){return a+b;},0)/hrs.length;
  var sd=Math.sqrt(hrs.reduce(function(a,b){return a+(b-mean)*(b-mean);},0)/hrs.length);
  cons=Math.max(0,Math.min(100,Math.round(100-sd*25))); }
 return backHead('Sleep','Rest is where recovery happens','wellness')+
 '<div class="card"><h2>😴 Last night</h2>'+(sl?'<div class="metric">'+round(sleepHours(sl),1)+' hours</div><p class="muted">'+esc(fmtDate(sl.date))+' · '+(sl.bed?'Bed '+esc(sl.bed)+' · Wake '+esc(sl.wake)+' · ':'')+badge(sl.source||'You logged','good')+'</p>':'<p class="muted">No sleep logged yet.</p>')+
 '<h3 style="margin-top:16px">Log last night</h3><div class="grid2"><div><label class="f">Bedtime</label><input id="slBed" type="time" value="'+esc(S.settings.sleepBed)+'"></div><div><label class="f">Wake time</label><input id="slWake" type="time" value="'+esc(S.settings.sleepWake)+'"></div></div>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="slSave">Save sleep</button></div>'+
 '<p class="muted small" style="margin-top:10px">Data truth: IntelliFit shows sleep from your watch or phone when connected, or what you log here. It never invents sleep.</p></div>'+
 '<div class="card"><h2>🎯 Your sleep target</h2><div class="grid2"><div><label class="f">Target bedtime</label><input id="tgBed" type="time" value="'+esc(S.settings.sleepBed)+'"></div><div><label class="f">Target wake time</label><input id="tgWake" type="time" value="'+esc(S.settings.sleepWake)+'"></div></div>'+
 '<label class="f">Target duration (hours)</label><input id="tgHours" type="number" step="0.5" min="5" max="11" value="'+esc(S.settings.sleepTargetH)+'">'+
 '<div class="btn-row"><button type="button" class="btn" id="tgSave">Save target</button></div>'+
 (cons!=null?'<p style="margin-top:14px"><b>Consistency score: '+cons+' / 100</b></p><p class="muted">Based on how steady your sleep duration has been over your last '+Math.min(7,S.logs.sleep.length)+' logged nights. Steadier sleep usually means better energy.</p>':'<p class="muted" style="margin-top:14px">Log at least 3 nights to see your consistency score.</p>')+'</div>'+
 '<div class="card"><h2>📊 Last 7 nights</h2><canvas class="chart" id="chSleep7"></canvas>'+
 (last7.length?'':'<p class="muted">Nothing logged yet. Your chart will appear here.</p>')+'</div>'+
 '<div class="card"><h2>🌙 Circadian insight</h2><p class="muted">Your body clock loves regularity. Going to bed and waking at similar times each day, getting morning daylight, and dimming lights in the last hour before bed all help sleep come more easily. Your wind-down reminder is set for the evening, you can change it in Reminders.</p>'+
 '<div class="btn-row"><button type="button" class="btn" data-go="reminders">Evening reminder</button></div></div>';
};
BIND.sleep=function(){
 var last7=S.logs.sleep.slice(-7);
 drawChart('chSleep7',last7.map(function(s){return {date:s.date,value:round(sleepHours(s),1)};}),'#818cf8','hours');
 $('slSave').onclick=function(){
  var bed=$('slBed').value,wake=$('slWake').value; if(!bed||!wake){toast('Please choose bedtime and wake time.');return;}
  var b=bed.split(':'),w=wake.split(':');
  var mins=(+w[0]*60+ +w[1])-(+b[0]*60+ +b[1]); if(mins<=0)mins+=1440;
  S.logs.sleep=S.logs.sleep.filter(function(s){return s.date!==todayKey();});
  S.logs.sleep.push({date:todayKey(),bed:bed,wake:wake,hours:round(mins/60,2),source:'You logged'});
  S.logs.sleep.sort(function(a,b2){return a.date<b2.date?-1:1;}); save(); toast('Sleep saved: '+round(mins/60,1)+' hours.'); go('sleep');
 };
 $('tgSave').onclick=function(){ S.settings.sleepBed=$('tgBed').value; S.settings.sleepWake=$('tgWake').value; S.settings.sleepTargetH=+$('tgHours').value||8; save(); toast('Sleep target saved.'); go('sleep'); };
};

/* Supplements */
SCREENS.supplements=function(){
 var taken=S.logs.suppLog[todayKey()]||{};
 var list=S.logs.supplements;
 var done=list.filter(function(s){return taken[s.id];}).length;
 return backHead('Supplements','Track only. IntelliFit never prescribes.','wellness')+
 '<div class="card"><h2>💊 Today</h2><div class="ring-wrap">'+ringSVG(list.length?done/list.length:0,done+'/'+list.length,'taken today')+
 '<div style="flex:1;min-width:200px"><p class="muted">'+(list.length?'Tick each supplement as you take it.':'Add the supplements you already take, as advised by your clinician.')+'</p></div></div>'+
 (list.length?list.map(function(s){return '<div class="list-item"><input type="checkbox" data-supp-tick="'+esc(s.id)+'"'+(taken[s.id]?' checked':'')+' aria-label="Taken"><button type="button" class="grow" style="background:none;border:0;text-align:left;color:inherit;min-height:52px" data-go="supplement" data-param="'+esc(s.id)+'"><b>'+esc(s.name)+'</b><br><span class="muted small">'+esc(s.dose)+' · '+esc(s.timing)+'</span></button><span>›</span></div>';}).join(''):'')+'</div>'+
 '<div class="card"><h2>Add a supplement</h2><label class="f">Name</label><input id="supName" type="text" placeholder="For example: Vitamin D">'+
 '<label class="f">Dose</label><input id="supDose" type="text" placeholder="For example: 1 tablet, 1000 IU">'+
 '<label class="f">Timing</label><select id="supTiming"><option>Morning</option><option>With breakfast</option><option>Afternoon</option><option>With lunch</option><option>Evening</option><option>With dinner</option><option>Before bed</option></select>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="supAdd">Add supplement</button><button type="button" class="btn" data-go="reminders">Set a reminder</button></div>'+
 '<div class="notice">IntelliFit only helps you track supplements you and your clinician have chosen. It does not recommend, prescribe, or make health claims about any supplement.</div></div>';
};
BIND.supplements=function(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-supp-tick]'),function(c){ c.onchange=function(){
  var k=todayKey(); S.logs.suppLog[k]=S.logs.suppLog[k]||{}; S.logs.suppLog[k][c.getAttribute('data-supp-tick')]=c.checked; save(); go('supplements'); };});
 $('supAdd').onclick=function(){ var n=$('supName').value.trim(); if(!n){toast('Please enter a name.');return;}
  S.logs.supplements.push({id:uid('sup'),name:n,dose:$('supDose').value.trim()||'As directed',timing:$('supTiming').value}); save(); toast('Supplement added.'); go('supplements'); };
};
SCREENS.supplement=function(id){
 var s=S.logs.supplements.filter(function(x){return x.id===id;})[0];
 if(!s) return backHead('Supplement','','supplements')+'<div class="card">'+emptyState('💊','Not found','This supplement was removed.','Back to supplements','supplements')+'</div>';
 var days=[]; for(var i=6;i>=0;i--) days.push(addDays(todayKey(),-i));
 var taken=S.logs.suppLog[todayKey()]||{};
 return backHead(s.name,s.dose+' · '+s.timing,'supplements')+
 '<div class="card"><h2>Last 7 days</h2><div class="dots">'+days.map(function(d){
   var done=S.logs.suppLog[d]&&S.logs.suppLog[d][s.id];
   return '<span style="text-align:center"><span class="dot'+(done?' done':'')+'" style="display:block"></span><span class="tiny muted">'+esc(fmtDate(d).split(' ')[0])+'</span></span>'; }).join('')+'</div>'+
 '<p class="muted small" style="margin-top:10px">Filled dot means taken that day.</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="supLogDose">'+(taken[s.id]?'Taken today ✓':'Log dose taken now')+'</button>'+
 '<button type="button" class="btn" data-go="reminders">Reminder</button></div>'+
 '<div class="btn-row"><button type="button" class="btn danger" id="supDelete">Delete supplement</button></div>'+
 '<div class="notice">Tracking only. Follow your clinician\'s advice for dose and timing.</div></div>';
};
BIND.supplement=function(id){
 $('supLogDose').onclick=function(){ var k=todayKey(); S.logs.suppLog[k]=S.logs.suppLog[k]||{}; S.logs.suppLog[k][id]=true; save(); toast('Dose logged.'); go('supplement',id); };
 $('supDelete').onclick=function(){ confirmModal('Delete supplement?','This removes it and its tick history.','Delete',function(){
  S.logs.supplements=S.logs.supplements.filter(function(x){return x.id!==id;}); save(); go('supplements'); }); };
};

/* Heart */
SCREENS.heart=function(){
 var h=S.logs.heart; var latest=h.length?h[h.length-1]:null;
 return backHead('Heart','Heart rate, in plain words','wellness')+
 '<div class="card"><h2>❤️ Latest heart rate</h2>'+(latest?'<div class="metric">'+latest.bpm+' bpm</div><p class="muted">'+esc(fmtDate(latest.date))+' · '+badge(latest.source||'You logged','good')+'</p>':'<p class="muted">No reading yet. Connect a watch or Bluetooth heart-rate gear, or log a reading below.</p>')+
 (S.devicePrefs.liveHeart?'<p style="margin-top:10px"><b>Live reading: '+S.devicePrefs.liveHeart+' bpm</b> '+badge('Measured','good')+'</p>':'')+
 '<label class="f">Log a reading (beats per minute)</label><input id="hrVal" type="number" min="30" max="220" placeholder="For example: 72">'+
 '<div class="btn-row"><button type="button" class="btn primary" id="hrSave">Save reading</button><button type="button" class="btn" data-go="devices">Connect device</button></div></div>'+
 '<div class="card"><h2>📈 Resting trend</h2><canvas class="chart" id="chHeart"></canvas><p class="muted small">Your logged and measured readings over time. A steady resting heart rate is a good sign; fitness often lowers it slowly.</p></div>'+
 '<div class="card"><h2>What the numbers mean</h2><p class="muted">For most adults, a resting heart rate between 60 and 100 beats per minute is typical. Lower is often a sign of fitness, but medicines and health conditions also affect it, so compare with your own usual range rather than other people.</p>'+
 '<div class="notice">Seek medical care promptly if you have chest pain, severe breathlessness, fainting, or a racing or irregular heartbeat that does not settle. This screen is general information, not medical advice.</div></div>';
};
BIND.heart=function(){
 drawChart('chHeart',S.logs.heart.slice(-30).map(function(x){return {date:x.date,value:x.bpm};}),'#fb7185','bpm');
 $('hrSave').onclick=function(){ var v=parseInt($('hrVal').value,10);
  if(!(v>=30&&v<=220)){toast('Please enter a reading between 30 and 220.');return;}
  S.logs.heart.push({date:todayKey(),bpm:v,source:'You logged'}); save(); toast('Heart rate saved.'); go('heart'); };
};

/* Hydration */
SCREENS.hydration=function(){
 var tg=targets(); var water=S.logs.water[todayKey()]||0;
 var days=[]; for(var i=6;i>=0;i--) days.push(addDays(todayKey(),-i));
 return backHead('Hydration','Water, little and often','wellness')+
 '<div class="card"><div class="ring-wrap">'+ringSVG(tg.waterMl?water/tg.waterMl:0,Math.round(tg.waterMl?water/tg.waterMl*100:0)+'%','of target')+
 '<div style="flex:1;min-width:200px"><div class="metric">'+esc(waterDisp(water))+'</div><p class="muted">Personal target '+esc(waterDisp(tg.waterMl))+' a day, based on your weight. '+badge('You logged','good')+'</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" data-hyd="250">+ 250 ml</button><button type="button" class="btn" data-hyd="500">+ 500 ml</button></div>'+
 '<label class="f">Custom amount (ml)</label><input id="hydCustom" type="number" min="10" max="3000" placeholder="For example: 350">'+
 '<div class="btn-row"><button type="button" class="btn" id="hydAddCustom">Add custom</button><button type="button" class="btn" id="hydUndo">Undo last add</button></div></div></div></div>'+
 '<div class="card"><h2>🎯 Edit daily target</h2><p class="muted">Changing the target never deletes your history.</p><label class="f">Target (ml a day)</label><input id="hydTarget" type="number" min="500" max="6000" step="100" value="'+tg.waterMl+'"><div class="btn-row"><button type="button" class="btn" id="hydSaveTarget">Save target</button></div></div>'+
 '<div class="card"><h2>📅 Last 7 days</h2>'+days.map(function(d){ var v=S.logs.water[d]||0;
  return '<div class="kv"><span>'+esc(fmtDate(d))+'</span><b>'+esc(waterDisp(v))+(v>=tg.waterMl?' ✓':'')+'</b></div>'; }).join('')+'</div>'+
 '<div class="card"><h2>🧂 Electrolytes, simply</h2><p class="muted">Water is enough for most days. After long sweaty exercise, illness with vomiting or diarrhoea, or very hot weather, you also lose salts. A pinch of salt and a little sugar in water, coconut water, or an oral rehydration drink can help. If you have kidney, heart or blood-pressure conditions, ask your clinician how much fluid and salt is right for you.</p></div>';
};
var hydStack=[];
BIND.hydration=function(){
 function add(n){ var k=todayKey(); S.logs.water[k]=(S.logs.water[k]||0)+n; hydStack.push(n); save(); haptic(20); go('hydration'); }
 Array.prototype.forEach.call(document.querySelectorAll('[data-hyd]'),function(b){ b.onclick=function(){add(+b.getAttribute('data-hyd'));};});
 $('hydAddCustom').onclick=function(){ var v=parseInt($('hydCustom').value,10); if(!(v>0)){toast('Enter an amount in ml.');return;} add(v); };
 $('hydUndo').onclick=function(){ var last=hydStack.pop(); var k=todayKey();
  if(last){ S.logs.water[k]=Math.max(0,(S.logs.water[k]||0)-last); }
  else S.logs.water[k]=Math.max(0,(S.logs.water[k]||0)-250);
  save(); go('hydration'); };
 $('hydSaveTarget').onclick=function(){ var v=parseInt($('hydTarget').value,10); if(!(v>=500)){toast('Target should be at least 500 ml.');return;}
  S.settings.waterTargetMl=v; save(); toast('Water target saved. History kept.'); go('hydration'); };
};

/* Meditation */
SCREENS.meditation=function(){
 return backHead('Meditation','Calm mind, steady breath','wellness')+
 '<div class="card"><h2>🧘 Guided sessions</h2>'+MEDITATIONS.map(function(m){
  return '<button type="button" class="list-item" data-go="medplayer" data-param="'+esc(m.id)+'"><span style="font-size:1.5rem">🌿</span><span class="grow"><b>'+esc(m.title)+'</b><br><span class="muted small">'+m.durMin+' minutes · '+esc(m.desc)+'</span></span><span>›</span></button>'; }).join('')+'</div>'+
 '<div class="card"><h2>Your practice</h2><p class="muted">'+S.logs.meditation.length+' session'+(S.logs.meditation.length===1?'':'s')+' logged so far. Even five quiet minutes counts.</p></div>';
};
var med=null, medAudio=null;
SCREENS.medplayer=function(id){
 var m=MEDITATIONS.filter(function(x){return x.id===id;})[0]||MEDITATIONS[0];
 med={m:m,left:m.durMin*60,line:0,paused:false,pattern:'446',ambient:false,started:Date.now(),breathPhase:0};
 return backHead(m.title,m.durMin+' minutes','meditation')+
 '<div class="card" style="text-align:center"><div class="breath" id="breathCircle">Breathe in</div>'+
 '<div class="timer-big" id="medTimer">'+fmtClock(med.left)+'</div>'+
 '<p class="muted" id="medLine" style="font-size:1.1rem;min-height:56px">'+esc(m.script[0]||'')+'</p>'+
 '<label class="f" style="text-align:left">Breathing pattern</label><div class="chips"><button type="button" class="chip active" data-pattern="446">4-4-6 calm</button><button type="button" class="chip" data-pattern="444">4-4-4 box</button><button type="button" class="chip" data-pattern="free">Free breathing</button></div>'+
 '<label class="check-row" style="text-align:left"><input type="checkbox" id="medAmbient"><span>Soft ambient tone</span></label>'+
 '<label class="check-row" style="text-align:left"><input type="checkbox" id="medVoice"'+(S.settings.voice?' checked':'')+'><span>Read guidance aloud</span></label>'+
 '<div class="btn-row"><button type="button" class="btn" id="medPause">Pause</button><button type="button" class="btn primary" id="medFinish">Finish and log</button></div></div>';
};
function ambientTone(on){
 try{
  if(on){ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
   if(audioCtx.state==='suspended')audioCtx.resume();
   var o=audioCtx.createOscillator(),g=audioCtx.createGain(),o2=audioCtx.createOscillator(),g2=audioCtx.createGain();
   o.type='sine';o.frequency.value=174; o2.type='sine';o2.frequency.value=261.63;
   g.gain.value=0.035; g2.gain.value=0.02; o.connect(g);g.connect(audioCtx.destination); o2.connect(g2);g2.connect(audioCtx.destination);
   o.start();o2.start(); medAudio={o:o,o2:o2,g:g,g2:g2};
  } else if(medAudio){ medAudio.o.stop(); medAudio.o2.stop(); medAudio=null; }
 }catch(e){}
}
BIND.medplayer=function(){
 var m=med.m; var perLine=Math.max(8,Math.floor(m.durMin*60/Math.max(1,m.script.length)));
 if(S.settings.voice && m.script[0]) speak(m.script[0]);
 var sec=0;
 var iv=setInterval(function(){
  if(!med||med.paused) return;
  med.left--; sec++;
  var el=$('medTimer'); if(el) el.textContent=fmtClock(Math.max(0,med.left));
  if(sec%perLine===0 && med.line<m.script.length-1){ med.line++;
   var ln=$('medLine'); if(ln) ln.textContent=m.script[med.line];
   if(S.settings.voice) speak(m.script[med.line]); }
  if(med.left<=0){ clearInterval(iv); finishMed(); }
 },1000);
 timers.push(iv);
 /* breathing circle 4-4-6 (or 4-4-4) */
 var phases={'446':[['Breathe in',4,1.18],['Hold',4,1.18],['Breathe out',6,0.92]],'444':[['Breathe in',4,1.18],['Hold',4,1.18],['Breathe out',4,0.92]],'free':[['Breathe naturally',5,1.05]]};
 var phaseIdx=0, phaseLeft=4;
 var biv=setInterval(function(){
  if(!med||med.paused) return;
  var list=phases[med.pattern]||phases['446'];
  phaseLeft--;
  if(phaseLeft<=0){ phaseIdx=(phaseIdx+1)%list.length; phaseLeft=list[phaseIdx][1];
   var c=$('breathCircle'); if(c){ c.textContent=list[phaseIdx][0]; c.style.transitionDuration=list[phaseIdx][1]+'s'; c.style.transform='scale('+list[phaseIdx][2]+')'; } }
 },1000);
 timers.push(biv);
 var c0=$('breathCircle'); if(c0){ c0.style.transitionDuration='4s'; c0.style.transform='scale(1.18)'; }
 Array.prototype.forEach.call(document.querySelectorAll('[data-pattern]'),function(b){ b.onclick=function(){
  med.pattern=b.getAttribute('data-pattern'); phaseIdx=0; phaseLeft=1;
  Array.prototype.forEach.call(document.querySelectorAll('[data-pattern]'),function(x){x.classList.remove('active');});
  b.classList.add('active'); };});
 $('medAmbient').onchange=function(){ ambientTone(this.checked); };
 $('medVoice').onchange=function(){ S.settings.voice=this.checked; save(); if(!this.checked&&window.speechSynthesis)speechSynthesis.cancel(); };
 $('medPause').onclick=function(){ med.paused=!med.paused; this.textContent=med.paused?'Resume':'Pause'; };
 $('medFinish').onclick=finishMed;
 function finishMed(){
  ambientTone(false);
  var mins=Math.max(1,Math.round((Date.now()-med.started)/60000));
  S.logs.meditation.push({date:todayKey(),title:med.m.title,minutes:mins,source:'You logged'}); save();
  toast('Meditation logged. Well done.'); med=null; go('meditation');
 }
};

/* Nutrition */
var MEALS=['Breakfast','Lunch','Snacks','Dinner'];
var nutDate=todayKey();
SCREENS.nutrition=function(){
 var tg=targets(); var tot=dayTotals(nutDate); var entries=dayFood(nutDate);
 var html=backHead(t('nutrition'),'Indian food diary · Estimated values','wellness');
 html+='<div class="card"><div class="btn-row" style="margin:0 0 12px"><button type="button" class="btn" id="nutPrev">‹ Previous day</button><button type="button" class="btn" id="nutToday">'+esc(nutDate===todayKey()?'Today':fmtDate(nutDate))+'</button><button type="button" class="btn" id="nutNext">Next day ›</button></div>'+
 '<div class="ring-wrap">'+ringSVG(tg.kcal?tot.kcal/tg.kcal:0,Math.round(tot.kcal),'kcal eaten')+
 '<div style="flex:1;min-width:210px"><p class="muted">Target <b>'+tg.kcal+' kcal</b> · Remaining <b>'+Math.max(0,Math.round(tg.kcal-tot.kcal))+' kcal</b></p>'+badge('Estimated values','warn')+
 barRow('Protein',tot.protein,tg.protein,'g')+barRow('Carbs',tot.carbs,Math.round(tg.kcal*0.5/4),'g')+barRow('Fat',tot.fat,Math.round(tg.kcal*0.3/9),'g')+barRow('Fibre',tot.fibre,30,'g')+'</div></div>'+
 '<div class="btn-row"><button type="button" class="btn" id="nutCopyYest">Copy yesterday</button><button type="button" class="btn" data-go="nutweekly">Weekly view</button><button type="button" class="btn" data-go="customfood">Create custom food</button><button type="button" class="btn" data-go="recipe">Home recipe</button></div></div>';
 MEALS.forEach(function(meal){
  var list=entries.filter(function(e){return e.meal===meal;});
  var mk=list.reduce(function(a,e){return a+e.kcal;},0);
  html+='<div class="card"><h2>'+({'Breakfast':'🌅','Lunch':'☀️','Snacks':'🍎','Dinner':'🌙'}[meal])+' '+meal+' <span class="muted small">· '+Math.round(mk)+' kcal</span></h2>';
  if(!list.length) html+='<p class="muted">Nothing added yet.</p>';
  else html+=list.map(function(e){
   return '<div class="list-item"><span class="grow"><b>'+esc(e.name)+'</b><br><span class="muted small">'+esc(e.portionLabel||'')+' · '+Math.round(e.kcal)+' kcal · Protein '+round(e.protein,1)+' g</span></span>'+
   '<button type="button" class="icon-btn" data-edit-food="'+esc(e.id)+'" aria-label="Edit quantity">✏️</button>'+
   '<button type="button" class="icon-btn" data-del-food="'+esc(e.id)+'" aria-label="Delete">🗑️</button></div>'; }).join('');
  html+='<div class="btn-row"><button type="button" class="btn primary" data-go="addfood" data-param="'+meal+'">Add food to '+meal+'</button></div></div>';
 });
 return html;
};
BIND.nutrition=function(){
 $('nutPrev').onclick=function(){ nutDate=addDays(nutDate,-1); go('nutrition'); };
 $('nutNext').onclick=function(){ nutDate=addDays(nutDate,1); go('nutrition'); };
 $('nutToday').onclick=function(){ nutDate=todayKey(); go('nutrition'); };
 $('nutCopyYest').onclick=function(){
  var yest=dayFood(addDays(nutDate,-1));
  if(!yest.length){ toast('Nothing was logged yesterday.'); return; }
  yest.forEach(function(e){ var c=Object.assign({},e); c.id=uid('food'); c.date=nutDate; S.logs.food.push(c); });
  save(); toast('Yesterday copied to '+fmtDate(nutDate)+'.'); go('nutrition');
 };
 Array.prototype.forEach.call(document.querySelectorAll('[data-del-food]'),function(b){ b.onclick=function(){
  S.logs.food=S.logs.food.filter(function(e){return e.id!==b.getAttribute('data-del-food');}); save(); go('nutrition'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-edit-food]'),function(b){ b.onclick=function(){
  var e=S.logs.food.filter(function(x){return x.id===b.getAttribute('data-edit-food');})[0]; if(!e)return;
  promptModal('Edit quantity','Quantity (in '+ (e.unit||'units') +')','number',e.qty||1,function(v){
   var n=parseFloat(v); if(!(n>0)){toast('Enter a quantity above zero.');return;}
   var f=n/(e.qty||1); e.qty=n; e.kcal*=f;e.protein*=f;e.carbs*=f;e.fat*=f;e.fibre*=f;
   e.portionLabel=n+' × '+(e.unit||'unit'); save(); go('nutrition'); }); };});
};
var addState={meal:'Breakfast',query:'',cat:'All',diet:'All'};
SCREENS.addfood=function(meal){
 addState.meal=meal||'Breakfast';
 var cats=['All']; allFoods().forEach(function(f){ if(cats.indexOf(f.cat)<0)cats.push(f.cat); });
 var recent=[]; var seen={};
 S.logs.food.slice().reverse().forEach(function(e){ if(!seen[e.foodId]&&recent.length<8){seen[e.foodId]=1; var f=foodById(e.foodId); if(f)recent.push(f);} });
 var favs=allFoods().filter(function(f){return S.favourites.indexOf(f.id)>=0;});
 return backHead('Add food','To '+addState.meal+' · '+fmtDate(nutDate),'nutrition')+
 '<div class="card"><label class="f" for="foodSearch">Search food (English or Hindi)</label><input id="foodSearch" type="search" placeholder="For example: dal, दाल, paneer" value="'+esc(addState.query)+'">'+
 '<div class="chips" id="dietChips">'+['All','veg','jain','nonveg'].map(function(d){
   return '<button type="button" class="chip'+(addState.diet===d?' active':'')+'" data-diet="'+d+'">'+({All:'All food',veg:'Veg',jain:'Jain',nonveg:'Non-Veg'}[d])+'</button>'; }).join('')+'</div>'+
 '<div class="chips" id="catChips">'+cats.map(function(c){return '<button type="button" class="chip'+(addState.cat===c?' active':'')+'" data-fcat="'+esc(c)+'">'+esc(c)+'</button>';}).join('')+'</div>'+
 '<div id="foodResults"></div></div>'+
 (recent.length?'<div class="card"><h2>🕐 Recent foods</h2>'+recent.map(foodRow).join('')+'</div>':'')+
 (favs.length?'<div class="card"><h2>⭐ Favourites</h2>'+favs.map(foodRow).join('')+'</div>':'')+
 '<div class="card"><div class="btn-row" style="margin:0"><button type="button" class="btn" data-go="customfood">Create custom food</button><button type="button" class="btn" data-go="recipe">Home recipe</button></div></div>';
};
function foodRow(f){
 var fav=S.favourites.indexOf(f.id)>=0;
 return '<div class="list-item"><button type="button" class="grow" style="background:none;border:0;text-align:left;color:inherit;min-height:52px" data-go="fooddetail" data-param="'+esc(f.id)+'"><b>'+esc(f.name)+'</b>'+(f.hindi?' <span class="muted">'+esc(f.hindi)+'</span>':'')+'<br><span class="muted small">'+esc(f.cat)+' · '+Math.round(f.kcal)+' kcal per '+esc(f.unit)+' · Protein '+round(f.protein,1)+' g</span></button>'+
 '<button type="button" class="icon-btn" data-fav-food="'+esc(f.id)+'" aria-label="Favourite">'+(fav?'⭐':'☆')+'</button></div>';
}
function renderFoodResults(){
 var box=$('foodResults'); if(!box)return;
 var q=addState.query.trim().toLowerCase();
 var pref=S.profile?S.profile.foodPref:'';
 var list=allFoods().filter(function(f){
  if(addState.cat!=='All'&&f.cat!==addState.cat)return false;
  if(addState.diet!=='All'&&f.diet!==addState.diet)return false;
  if(q && (f.name+' '+(f.hindi||'')+' '+f.cat).toLowerCase().indexOf(q)<0)return false;
  return true;
 });
 /* food preference first, never hidden */
 list.sort(function(a,b){ function rank(f){
   if(pref==='Jain')return f.diet==='jain'?0:f.diet==='veg'?1:2;
   if(pref==='Veg'||pref==='Eggetarian')return f.diet==='nonveg'?1:0;
   return 0; } return rank(a)-rank(b); });
 box.innerHTML=list.length?list.slice(0,80).map(foodRow).join('')+'<p class="muted small" style="margin-top:8px">Estimated values per one unit shown.</p>'
  :'<p class="muted">No food matches. Try another word, or create a custom food below.</p>';
 bindCommon();
 Array.prototype.forEach.call(box.querySelectorAll('[data-fav-food]'),function(b){ b.onclick=function(){
  var id=b.getAttribute('data-fav-food'); var i=S.favourites.indexOf(id);
  if(i>=0)S.favourites.splice(i,1); else S.favourites.push(id); save(); go('addfood',addState.meal); };});
}
BIND.addfood=function(){
 $('foodSearch').addEventListener('input',function(){ addState.query=this.value; renderFoodResults(); });
 Array.prototype.forEach.call(document.querySelectorAll('[data-diet]'),function(b){ b.onclick=function(){ addState.diet=b.getAttribute('data-diet'); go('addfood',addState.meal); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-fcat]'),function(b){ b.onclick=function(){ addState.cat=b.getAttribute('data-fcat'); go('addfood',addState.meal); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-fav-food]'),function(b){ b.onclick=function(){
  var id=b.getAttribute('data-fav-food'); var i=S.favourites.indexOf(id);
  if(i>=0)S.favourites.splice(i,1); else S.favourites.push(id); save(); go('addfood',addState.meal); };});
 renderFoodResults();
};
var fdState={qty:1,mode:'unit'};
SCREENS.fooddetail=function(id){
 var f=foodById(id); if(!f) return backHead('Food','','nutrition')+'<div class="card">'+emptyState('🍽️','Food not found','Please search again.','Add food','addfood')+'</div>';
 fdState={qty:1,mode:'unit',food:f};
 var liquid=f.unit==='glass'||f.unit==='100ml';
 return backHead(f.name,(f.hindi?f.hindi+' · ':'')+f.cat,'addfood')+
 '<div class="card"><p>'+badge(({veg:'Veg',jain:'Jain',nonveg:'Non-Veg'}[f.diet]||f.diet))+badge('Estimated values','warn')+'</p>'+
 '<label class="f">How much?</label><div class="stepper"><button type="button" class="icon-btn" id="fdMinus" aria-label="Less">−</button><span class="val" id="fdQty">1</span><button type="button" class="icon-btn" id="fdPlus" aria-label="More">+</button><span class="muted" id="fdUnitLabel">'+esc(f.unit)+'</span></div>'+
 '<div class="chips"><button type="button" class="chip active" data-fdmode="unit">By '+esc(f.unit)+'</button><button type="button" class="chip" data-fdmode="grams">By '+(liquid?'ml':'grams')+'</button><button type="button" class="chip" data-fdmode="half">Half</button><button type="button" class="chip" data-fdmode="double">Double</button></div>'+
 '<div id="fdGramsBox" hidden><label class="f">Amount in '+(liquid?'ml':'grams')+' (1 '+esc(f.unit)+' is about '+f.grams+(liquid?' ml':' g')+')</label><input id="fdGrams" type="number" min="1" value="'+f.grams+'"></div>'+
 '<div id="fdNutrition" style="margin-top:14px"></div>'+
 '<label class="f">Meal</label><div class="chips" id="fdMeals">'+MEALS.map(function(m){return '<button type="button" class="chip'+(addState.meal===m?' active':'')+'" data-fdmeal="'+m+'">'+m+'</button>';}).join('')+'</div>'+
 '<button type="button" class="btn primary block" id="fdAdd">Add to '+esc(addState.meal)+'</button></div>';
};
function fdFactor(){
 var f=fdState.food;
 if(fdState.mode==='grams'){ var g=parseFloat(($('fdGrams')||{}).value)||f.grams; return g/f.grams; }
 if(fdState.mode==='half') return fdState.qty*0.5;
 if(fdState.mode==='double') return fdState.qty*2;
 return fdState.qty;
}
function renderFdNutrition(){
 var f=fdState.food, k=fdFactor(); var box=$('fdNutrition'); if(!box)return;
 $('fdQty').textContent=fdState.qty;
 box.innerHTML='<div class="kv"><span>Calories</span><b>'+Math.round(f.kcal*k)+' kcal</b></div>'+
 '<div class="kv"><span>Protein</span><b>'+round(f.protein*k,1)+' g</b></div>'+
 '<div class="kv"><span>Carbs</span><b>'+round(f.carbs*k,1)+' g</b></div>'+
 '<div class="kv"><span>Fat</span><b>'+round(f.fat*k,1)+' g</b></div>'+
 '<div class="kv"><span>Fibre</span><b>'+round(f.fibre*k,1)+' g</b></div>'+
 '<p class="muted small" style="margin-top:8px">Estimated values for this portion (about '+Math.round(f.grams*k)+' '+(f.unit==='glass'||f.unit==='100ml'?'ml':'g')+').</p>';
}
BIND.fooddetail=function(){
 var f=fdState.food;
 $('fdMinus').onclick=function(){ fdState.qty=Math.max(0.5,round(fdState.qty-0.5,1)); renderFdNutrition(); };
 $('fdPlus').onclick=function(){ fdState.qty=round(fdState.qty+0.5,1); renderFdNutrition(); };
 Array.prototype.forEach.call(document.querySelectorAll('[data-fdmode]'),function(b){ b.onclick=function(){
  fdState.mode=b.getAttribute('data-fdmode');
  Array.prototype.forEach.call(document.querySelectorAll('[data-fdmode]'),function(x){x.classList.remove('active');});
  b.classList.add('active'); $('fdGramsBox').hidden=fdState.mode!=='grams'; renderFdNutrition(); };});
 $('fdGrams').addEventListener('input',renderFdNutrition);
 Array.prototype.forEach.call(document.querySelectorAll('[data-fdmeal]'),function(b){ b.onclick=function(){
  addState.meal=b.getAttribute('data-fdmeal');
  Array.prototype.forEach.call(document.querySelectorAll('[data-fdmeal]'),function(x){x.classList.remove('active');});
  b.classList.add('active'); $('fdAdd').textContent='Add to '+addState.meal; };});
 $('fdAdd').onclick=function(){
  var k=fdFactor();
  S.logs.food.push({id:uid('food'),date:nutDate,meal:addState.meal,foodId:f.id,name:f.name,qty:round(k,2),unit:f.unit,
   portionLabel:round(k,2)+' × '+f.unit+' (about '+Math.round(f.grams*k)+' '+(f.unit==='glass'||f.unit==='100ml'?'ml':'g')+')',
   kcal:f.kcal*k,protein:f.protein*k,carbs:f.carbs*k,fat:f.fat*k,fibre:f.fibre*k});
  save(); toast(f.name+' added to '+addState.meal+'.'); go('nutrition');
 };
 renderFdNutrition();
};
SCREENS.customfood=function(){
 return backHead('Create custom food','Your own food, saved on this device','nutrition')+
 '<div class="card"><label class="f">Food name</label><input id="cfName" type="text" placeholder="For example: Home poha">'+
 '<label class="f">Name in Hindi (optional)</label><input id="cfHindi" type="text">'+
 '<div class="grid2"><div><label class="f">Category</label><input id="cfCat" type="text" value="Home food"></div>'+
 '<div><label class="f">Type</label><select id="cfDiet"><option value="veg">Veg</option><option value="jain">Jain</option><option value="nonveg">Non-Veg</option></select></div>'+
 '<div><label class="f">One unit is</label><select id="cfUnit"><option>piece</option><option>katori</option><option>bowl</option><option>plate</option><option>glass</option><option>tbsp</option><option>100g</option><option>100ml</option></select></div>'+
 '<div><label class="f">Grams or ml per unit</label><input id="cfGrams" type="number" value="100"></div>'+
 '<div><label class="f">Calories per unit (kcal)</label><input id="cfKcal" type="number" value="150"></div>'+
 '<div><label class="f">Protein per unit (g)</label><input id="cfProtein" type="number" step="0.1" value="5"></div>'+
 '<div><label class="f">Carbs per unit (g)</label><input id="cfCarbs" type="number" step="0.1" value="20"></div>'+
 '<div><label class="f">Fat per unit (g)</label><input id="cfFat" type="number" step="0.1" value="5"></div>'+
 '<div><label class="f">Fibre per unit (g)</label><input id="cfFibre" type="number" step="0.1" value="2"></div></div>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="cfSave">Save custom food</button></div>'+
 '<p class="muted small">Values are estimates. Check the packet label if you have one.</p></div>';
};
BIND.customfood=function(){
 $('cfSave').onclick=function(){ var n=$('cfName').value.trim(); if(!n){toast('Please enter a food name.');return;}
  var f={id:uid('custom'),name:n,hindi:$('cfHindi').value.trim(),cat:$('cfCat').value.trim()||'Home food',diet:$('cfDiet').value,
   unit:$('cfUnit').value,grams:+$('cfGrams').value||100,kcal:+$('cfKcal').value||0,protein:+$('cfProtein').value||0,
   carbs:+$('cfCarbs').value||0,fat:+$('cfFat').value||0,fibre:+$('cfFibre').value||0};
  S.customFoods.push(f); save(); toast('Custom food saved.'); go('fooddetail',f.id); };
};
var recipeDraft={ingredients:[]};
SCREENS.recipe=function(){
 return backHead('Home recipe','Build a dish from ingredients','nutrition')+
 '<div class="card"><label class="f">Recipe name</label><input id="rcName" type="text" placeholder="For example: Home khichdi">'+
 '<label class="f">Add ingredient (search)</label><input id="rcSearch" type="search" placeholder="Search food"><div id="rcResults"></div>'+
 '<h3 style="margin-top:16px">Ingredients</h3><div id="rcList"><p class="muted">No ingredients yet.</p></div>'+
 '<label class="f">How many servings does it make?</label><input id="rcServings" type="number" min="1" value="4">'+
 '<div id="rcTotals" style="margin-top:12px"></div>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="rcSave">Save recipe as a food</button></div>'+
 (S.recipes.length?'<h3 style="margin-top:18px">Your saved recipes</h3>'+S.recipes.map(function(r){return '<div class="kv"><span>'+esc(r.name)+'</span><b>'+Math.round(r.kcal)+' kcal / serving</b></div>';}).join(''):'')+
 '</div>';
};
function renderRecipe(){
 var box=$('rcList'); if(!box)return;
 if(!recipeDraft.ingredients.length){ box.innerHTML='<p class="muted">No ingredients yet.</p>'; $('rcTotals').innerHTML=''; return; }
 box.innerHTML=recipeDraft.ingredients.map(function(ing,i){ var f=foodById(ing.foodId);
  return '<div class="list-item"><span class="grow"><b>'+esc(f?f.name:ing.foodId)+'</b><br><span class="muted small">'+ing.qty+' × '+(f?f.unit:'')+' · '+Math.round((f?f.kcal:0)*ing.qty)+' kcal</span></span><button type="button" class="icon-btn" data-rc-del="'+i+'" aria-label="Remove">🗑️</button></div>'; }).join('');
 Array.prototype.forEach.call(box.querySelectorAll('[data-rc-del]'),function(b){ b.onclick=function(){ recipeDraft.ingredients.splice(+b.getAttribute('data-rc-del'),1); renderRecipe(); };});
 var servings=Math.max(1,+$('rcServings').value||1); var t2={kcal:0,protein:0,carbs:0,fat:0,fibre:0};
 recipeDraft.ingredients.forEach(function(ing){ var f=foodById(ing.foodId); if(!f)return;
  t2.kcal+=f.kcal*ing.qty;t2.protein+=f.protein*ing.qty;t2.carbs+=f.carbs*ing.qty;t2.fat+=f.fat*ing.qty;t2.fibre+=f.fibre*ing.qty; });
 $('rcTotals').innerHTML='<div class="notice good"><b>Per serving (estimated):</b> '+Math.round(t2.kcal/servings)+' kcal · Protein '+round(t2.protein/servings,1)+' g · Carbs '+round(t2.carbs/servings,1)+' g · Fat '+round(t2.fat/servings,1)+' g · Fibre '+round(t2.fibre/servings,1)+' g</div>';
}
BIND.recipe=function(){
 recipeDraft={ingredients:[]};
 $('rcSearch').addEventListener('input',function(){
  var q=this.value.trim().toLowerCase(); var box=$('rcResults');
  if(!q){box.innerHTML='';return;}
  var list=allFoods().filter(function(f){return (f.name+' '+(f.hindi||'')).toLowerCase().indexOf(q)>=0;}).slice(0,10);
  box.innerHTML=list.map(function(f){return '<div class="list-item"><span class="grow"><b>'+esc(f.name)+'</b><br><span class="muted small">'+Math.round(f.kcal)+' kcal per '+esc(f.unit)+'</span></span><button type="button" class="btn" data-rc-add="'+esc(f.id)+'">Add 1</button></div>';}).join('')||'<p class="muted">No match.</p>';
  Array.prototype.forEach.call(box.querySelectorAll('[data-rc-add]'),function(b){ b.onclick=function(){
   var id=b.getAttribute('data-rc-add'); var ex=recipeDraft.ingredients.filter(function(i){return i.foodId===id;})[0];
   if(ex)ex.qty++; else recipeDraft.ingredients.push({foodId:id,qty:1});
   renderRecipe(); toast('Ingredient added.'); };});
 });
 $('rcServings').addEventListener('input',renderRecipe);
 $('rcSave').onclick=function(){
  var name=$('rcName').value.trim(); if(!name){toast('Please name your recipe.');return;}
  if(!recipeDraft.ingredients.length){toast('Add at least one ingredient.');return;}
  var servings=Math.max(1,+$('rcServings').value||1); var t2={kcal:0,protein:0,carbs:0,fat:0,fibre:0,grams:0};
  recipeDraft.ingredients.forEach(function(ing){ var f=foodById(ing.foodId); if(!f)return;
   t2.kcal+=f.kcal*ing.qty;t2.protein+=f.protein*ing.qty;t2.carbs+=f.carbs*ing.qty;t2.fat+=f.fat*ing.qty;t2.fibre+=f.fibre*ing.qty;t2.grams+=f.grams*ing.qty; });
  var food={id:uid('recipe'),name:name,hindi:'',cat:'Home recipe',diet:'veg',unit:'bowl',grams:Math.round(t2.grams/servings)||150,
   kcal:round(t2.kcal/servings,1),protein:round(t2.protein/servings,1),carbs:round(t2.carbs/servings,1),fat:round(t2.fat/servings,1),fibre:round(t2.fibre/servings,1)};
  S.customFoods.push(food);
  S.recipes.push(Object.assign({servings:servings,ingredients:recipeDraft.ingredients.slice()},food));
  save(); toast('Recipe saved. One serving is one bowl.'); go('fooddetail',food.id);
 };
};
SCREENS.nutweekly=function(){
 var days=[]; for(var i=6;i>=0;i--) days.push(addDays(todayKey(),-i));
 return backHead('Weekly food view','Last 7 days · Estimated values','nutrition')+
 '<div class="card"><canvas class="chart" id="chNutWeek"></canvas>'+
 days.map(function(d){ var t2=dayTotals(d);
  return '<div class="kv"><span>'+esc(fmtDate(d))+'</span><b>'+(t2.kcal?Math.round(t2.kcal)+' kcal · Protein '+round(t2.protein,0)+' g':'Nothing logged')+'</b></div>'; }).join('')+'</div>';
};
BIND.nutweekly=function(){
 var days=[]; for(var i=6;i>=0;i--) days.push(addDays(todayKey(),-i));
 drawChart('chNutWeek',days.map(function(d){var v=dayTotals(d).kcal;return {date:d,value:v>0?Math.round(v):null};}),'#fb923c','kcal');
};

/* Devices — direct connection in IntelliFit first */
var BRANDS=[
 {id:'boat',name:'boAt',app:'boAt Crest / boAt Wearables',indian:true,locked:true,
  android:'Open boAt Crest, sync your watch, then look in Profile or Settings for health data sharing or Health Connect and turn on steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open boAt Crest, go to Settings, and allow sharing with Apple Health.'},
 {id:'noise',name:'Noise',app:'NoiseFit',indian:true,locked:true,
  android:'Open NoiseFit, sync your watch, then go to Profile or Settings and turn on health data or Health Connect sharing for steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open NoiseFit, go to Settings, and turn on Apple Health permission.'},
 {id:'fireboltt',name:'Fire-Boltt',app:'Fire-Boltt',indian:true,locked:true,
  android:'Open the Fire-Boltt app, sync your watch, then look in Profile or Settings for health data or Health Connect sharing and turn it on. Note: some versions may not share to Health Connect. Come back here and tap Check connection.',
  iphone:'Open the Fire-Boltt app, go to Settings, and allow sharing with Apple Health if offered.'},
 {id:'fastrack',name:'Fastrack',app:'Fastrack Smart World',indian:false,locked:true,
  android:'Open Fastrack Smart World, go to Settings, tap Health Connect, connect, and allow steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open Fastrack Smart World, go to Settings, and turn on Apple Health sharing.'},
 {id:'titan',name:'Titan',app:'Titan Smart World',indian:true,locked:true,
  android:'Open Titan Smart World, sync your watch, then go to Settings and turn on Health Connect sharing for steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open Titan Smart World, go to Settings, and turn on Apple Health sharing.'},
 {id:'amazfit',name:'Amazfit',app:'Zepp',indian:false,locked:false,hrNote:'Heart-rate broadcast: on the watch, open Settings, then Heart rate broadcast or Broadcast HR, and switch it on. In the Zepp app it may be under your watch settings.',
  android:'Open Zepp, tap Profile, tap third-party account linking or Add accounts, choose Health Connect, and allow steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open Zepp, tap Profile, tap third-party linking, and connect Apple Health.'},
 {id:'samsung',name:'Samsung',app:'Samsung Health',indian:false,locked:false,hrNote:'Galaxy Watch heart rate is usually shared through Samsung Health rather than open broadcast, so the fallback below often gives fuller data.',
  android:'First sync your watch in Galaxy Wearable. Then open Samsung Health, tap the gear icon for Settings, tap Health Connect, and allow steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Samsung Health on iPhone is limited. If Apple Health sharing is offered in its settings, turn it on. Otherwise use manual logging here.'},
 {id:'apple',name:'Apple',app:'Apple Health',indian:false,locked:false,apple:true,
  android:'Apple Watch does not sync with Android phones. It only works with an iPhone. On this phone, please use manual logging in IntelliFit.',
  iphone:'Apple does not allow web apps like this iPhone version of IntelliFit to read Apple Health directly. Your Apple Watch data stays in Apple Health, and you can log sleep, steps and heart rate manually here in seconds.'},
 {id:'garmin',name:'Garmin',app:'Garmin Connect',indian:false,locked:false,hrNote:'Heart-rate broadcast: on the watch, open Settings, then Sensors and accessories or Heart rate, then Broadcast heart rate, and switch it on before scanning here.',
  android:'Open Garmin Connect, go to Settings, tap Connected Apps, choose Health Connect, connect, and allow steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open Garmin Connect, go to Settings, tap Connected Apps, and connect Apple Health.'},
 {id:'fitbit',name:'Fitbit / Pixel Watch',app:'Fitbit',indian:false,locked:false,hrNote:'Fitbit and Pixel Watch usually keep heart rate inside the Fitbit app rather than open broadcast, so the fallback below often works better.',
  android:'Open the Fitbit app, go to its settings, and turn on Health Connect sharing where offered, allowing steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Fitbit does not write to Apple Health directly. Please use manual logging here, it takes only a few seconds.'},
 {id:'xiaomi',name:'Xiaomi / Mi Fitness',app:'Mi Fitness',indian:false,locked:false,hrNote:'Some Xiaomi bands can broadcast heart rate if the option is switched on in Mi Fitness device settings.',
  android:'Open Mi Fitness, tap Profile, look for third-party data or Health Connect, connect, and allow steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open Mi Fitness, go to Settings, and turn on Apple Health sharing.'},
 {id:'huawei',name:'Huawei',app:'Huawei Health',indian:false,locked:false,hrNote:'Huawei watches usually keep health data in Huawei Health rather than open broadcast.',
  android:'Open Huawei Health, tap Me, tap Settings, look for Data sharing or Health Connect where offered, and turn it on for steps, sleep and heart rate. Come back here and tap Check connection.',
  iphone:'Open Huawei Health, go to Settings, and turn on Apple Health sharing.'},
 {id:'withings',name:'Withings',app:'Withings',indian:false,locked:false,hrNote:'Withings scales and watches often share weight and heart rate openly over Bluetooth, so direct connection here can work well.',
  android:'Open the Withings app, tap Profile, tap Settings, look for Apps or Health Connect, connect, and allow your data types. Come back here and tap Check connection.',
  iphone:'Open the Withings app, go to Settings, and turn on Apple Health sharing.'}
];
function brandById(id){ return BRANDS.filter(function(b){return b.id===id;})[0]||null; }
function detectBrand(name){
 var n=(name||'').toLowerCase();
 var map=[['boat','boAt'],['noise','Noise'],['fire','Fire-Boltt'],['fastrack','Fastrack'],['titan','Titan'],
  ['amazfit','Amazfit'],['zepp','Amazfit'],['samsung','Samsung'],['galaxy','Samsung'],['garmin','Garmin'],
  ['fitbit','Fitbit'],['xiaomi','Xiaomi'],['mi band','Xiaomi'],['mi watch','Xiaomi'],['huawei','Huawei'],
  ['withings','Withings'],['polar','Polar'],['hrm','Heart-rate strap'],['heart','Heart-rate strap'],
  ['scale','Weight scale'],['bp','Blood pressure'],['oximeter','Oxygen meter'],['spo2','Oxygen meter']];
 for(var i=0;i<map.length;i++) if(n.indexOf(map[i][0])>=0) return map[i][1];
 return 'Bluetooth device';
}
function signalWord(rssi){
 if(rssi==null) return '';
 if(rssi>=-55) return 'Signal: Strong';
 if(rssi>=-75) return 'Signal: Good';
 return 'Signal: Weak, bring it closer';
}
var bleScanBrand=null, checkState='';
SCREENS.devices=function(){
 var dp=S.devicePrefs; var brand=brandById(dp.brand);
 var html=backHead(t('devices'),'IntelliFit is your connection centre','profile');
 if(!hasBridge()){
  html+='<div class="card"><h2>📱 iPhone and web limits, honestly</h2><p class="muted">Apple does not allow web apps to use Bluetooth, scan your home network, or read Apple Health. So on iPhone, IntelliFit cannot connect to your watch directly and will never pretend to. Manual logging below is quick and everything else in the app works fully.</p>'+
  '<div class="btn-row"><button type="button" class="btn primary" data-go="sleep">Log sleep</button><button type="button" class="btn" data-go="heart">Log heart rate</button><button type="button" class="btn" data-go="today">Log steps on Today</button></div></div>';
 }
 /* 1. Direct Bluetooth */
 html+='<div class="card"><h2>🔵 Connect directly in IntelliFit</h2>'+
 '<p class="muted">Connect your watch, heart-rate strap, scale or other Bluetooth health gear right here. No need to open another app first. IntelliFit reads everything your device openly shares, and says plainly if a brand locks some data in its own app.</p>'+
 (dp.lastDevice?'<p style="margin-top:10px">Last connected: <b>'+esc(dp.lastDevice.name||'Device')+'</b>'+(dp.lastDevice.brand?' · '+esc(dp.lastDevice.brand):'')+'</p>':'')+
 '<p class="muted small" style="margin-top:6px" id="bleStatusLine">'+esc(dp.bleStatus||'Not connected')+'</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="bleScanBtn" style="font-size:1.08rem;min-height:60px">🔍 Scan for Bluetooth devices</button>'+
 '<button type="button" class="btn" id="bleStopBtn">Stop scan</button></div>'+
 '<div id="bleList">'+bleListHTML()+'</div>'+
 '<div id="bleLive">'+bleLiveHTML()+'</div>'+
 (dp.connectedDevice?'<div class="btn-row"><button type="button" class="btn danger" id="bleDisconnectBtn">Disconnect '+esc(dp.connectedDevice.name||'device')+'</button></div>':'')+
 '</div>';
 /* 2. Wi-Fi */
 html+='<div class="card"><h2>📶 Wi-Fi devices on your network</h2>'+
 (hasBridge()?'<p class="muted">Some scales, blood-pressure monitors and home health gear join your home Wi-Fi. Scan to see what IntelliFit can find on your network.</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="wifiScanBtn">Scan Wi-Fi devices</button><button type="button" class="btn" id="wifiStopBtn">Stop</button></div>'+
 '<div id="wifiList">'+wifiListHTML()+'</div>'
 :'<p class="muted">Web apps cannot scan your home network, so Wi-Fi gear cannot be found from the iPhone version. If your gear syncs to Apple Health, you can still log readings manually here.</p>'+
 '<div class="btn-row"><button type="button" class="btn" data-go="heart">Log a reading manually</button></div>')+'</div>';
 /* 3. Brand picker */
 html+='<div class="card"><h2>⌚ Choose your watch or fitness brand</h2><p class="muted">Tap your brand. Connecting happens here in IntelliFit first.</p>'+
 '<div class="grid3" style="margin-top:12px">'+BRANDS.map(function(b){
  return '<button type="button" class="tile" data-brand="'+b.id+'" style="min-height:76px'+(dp.brand===b.id?';border-color:var(--emerald);border-width:2px':'')+'"><b>'+esc(b.name)+'</b><span>'+esc(b.app)+'</span></button>'; }).join('')+'</div>'+
 '<div id="brandCard">'+(brand?brandCardHTML(brand):'<p class="muted" style="margin-top:12px">No brand chosen yet.</p>')+'</div></div>';
 /* 4. Health Connect fallback + step counter */
 html+='<div class="card"><h2>🔄 Optional fallback: Health Connect</h2>'+
 (hasBridge()?'<p class="muted">Health Connect needs a later safe integration step in IntelliFit, so it is not active in this version. Direct Bluetooth and Wi-Fi connection above, the phone step counter below and manual logging work now. IntelliFit never invents watch data.</p>'+
 '<div id="checkResult">'+(checkState?'<div class="notice">'+esc(checkState)+'</div>':'')+'</div>'
 :'<p class="muted">Health Connect is an Android feature. On iPhone, Apple Health cannot be read by web apps, so manual logging is the honest route.</p>')+
 '<hr class="sep"><h3>👟 Phone step counter</h3><p class="muted">Your phone can count steps itself. '+(todaySteps()!=null?'Steps today: <b>'+todaySteps().toLocaleString()+'</b>.':'No steps counted yet today.')+'</p>'+
 (hasBridge()?'<div class="btn-row"><button type="button" class="btn" id="stepStartBtn">Start phone step counter</button><button type="button" class="btn" id="stepStopBtn">Stop</button></div>':'<p class="muted small">On iPhone, log steps manually on the Today screen.</p>')+
 '<label class="f">Which step source should IntelliFit use?</label><div class="chips">'+
 [['auto','Auto (recommended)'],['phone','Phone only'],['health','Health Connect only']].map(function(o){
  return '<button type="button" class="chip'+(S.settings.stepSource===o[0]?' active':'')+'" data-stepsrc="'+o[0]+'">'+o[1]+'</button>'; }).join('')+'</div>'+
 '<p class="muted small">Anti-duplication: in Auto, IntelliFit uses one source at a time for each day, the fuller count, never adding phone and watch steps together. That prevents double counting when both count the same walk.</p></div>';
 html+=watchNotificationsSectionHTML();
 /* Troubleshooting, direct first */
 html+='<div class="card"><h2>🛠️ If direct connection does not work</h2>'+
 '<p class="muted">1. Keep the watch or gear near the phone, with Bluetooth switched on.<br>'+
 '2. Make sure it is not already connected to another phone or app. Many devices allow only one connection at a time, so close the brand app or disconnect there first.<br>'+
 '3. For heart rate, switch on heart-rate broadcast in the watch settings if your model has it (Garmin and Amazfit/Zepp usually need this).<br>'+
 '4. If pairing fails, in phone Bluetooth settings forget the device, then scan and connect here again.<br>'+
 '5. Allow IntelliFit to run in the background: phone Settings, Apps, IntelliFit, Battery, Unrestricted.</p>'+
 '<p class="muted" style="margin-top:10px">Still no data? Your brand may lock it in its own app. Health Connect needs a later safe integration step, so please use manual logging for now. IntelliFit never invents watch data.</p></div>';
 return html;
};
function bleListHTML(){
 var list=S.devicePrefs.bleDevices||[];
 if(!list.length) return '<p class="muted" style="margin-top:12px">No devices found yet. Tap Scan, and keep your watch or gear nearby and awake.</p>';
 return '<h3 style="margin-top:16px">Nearby devices</h3>'+list.map(function(d){
  var brand=d.brand||detectBrand(d.name);
  var highlight=bleScanBrand && brand.toLowerCase().indexOf(bleScanBrand.toLowerCase().split(' ')[0])>=0;
  return '<div class="list-item"'+(highlight?' style="background:var(--chip);border-radius:14px;padding-left:12px;padding-right:12px"':'')+'><span class="grow"><b>'+esc(d.name||'Unnamed device')+'</b>'+(highlight?' '+badge('Your brand','good'):'')+'<br><span class="muted small">'+esc(brand)+(d.rssi!=null?' · '+esc(signalWord(d.rssi)):'')+'</span></span>'+
  '<button type="button" class="btn primary" data-ble-connect="'+esc(d.address)+'" data-ble-name="'+esc(d.name||'Device')+'" data-ble-brand="'+esc(brand)+'">Connect</button></div>'; }).join('');
}
function bleLiveHTML(){
 var dp=S.devicePrefs; var html='';
 if(dp.bleServices&&dp.bleServices.length)
  html+='<h3 style="margin-top:16px">What this device shares</h3><p>'+dp.bleServices.map(function(s){return badge(s,'good');}).join('')+'</p>';
 var r=dp.readings||{};
 if(dp.liveHeart!=null||r.heartRate!=null)
  html+='<div style="text-align:center;margin-top:14px"><div class="metric" style="font-size:3rem">❤️ '+(r.heartRate!=null?r.heartRate:dp.liveHeart)+' <span class="small">bpm</span></div>'+badge('Measured live','good')+'</div>';
 var rows=[];
 if(r.weight!=null)rows.push(['Weight',r.weight+' '+(r.weightUnit||'kg')]);
 if(r.bp!=null)rows.push(['Blood pressure',r.bp]);
 if(r.spo2!=null)rows.push(['Blood oxygen (SpO2)',r.spo2+' %']);
 if(r.battery!=null)rows.push(['Battery',r.battery+' %']);
 if(r.temperature!=null)rows.push(['Temperature',r.temperature+' '+(r.temperatureUnit||'°C')]);
 if(r.cycling!=null)rows.push(['Cycling',r.cycling]);
 if(rows.length) html+=rows.map(function(x){return '<div class="kv"><span>'+esc(x[0])+'</span><b>'+esc(String(x[1]))+'</b></div>';}).join('');
 return html;
}
function wifiListHTML(){
 var list=S.devicePrefs.wifiDevices||[];
 if(!list.length) return '<p class="muted" style="margin-top:12px">No Wi-Fi health devices found yet. Many watches do not use Wi-Fi directly, they sync through Bluetooth or their own app.</p>';
 return list.map(function(d){
  return '<div class="list-item"><span class="grow"><b>'+esc(d.name||'Wi-Fi device')+'</b><br><span class="muted small">'+esc(d.type||'Health device')+(d.host?' · '+esc(d.host):'')+'</span></span>'+
  '<button type="button" class="btn primary" data-wifi-connect="'+esc(d.host||'')+'">Connect</button></div>'; }).join('');
}
function brandCardHTML(b){
 var dp=S.devicePrefs;
 var html='<hr class="sep"><h3>Connect your '+esc(b.name)+' watch</h3>';
 if(b.apple){
  html+='<div class="notice">'+esc(hasBridge()?b.android:b.iphone)+'</div>'+
  '<p class="muted">Apple Watch cannot pair with Android or with third-party apps at all. That is an Apple restriction, not an IntelliFit limit we can work around.</p>'+
  '<div class="btn-row"><button type="button" class="btn primary" data-go="sleep">Log sleep manually</button><button type="button" class="btn" data-go="heart">Log heart rate</button><button type="button" class="btn" data-go="today">Log steps</button></div>';
  return html;
 }
 html+='<p class="muted">First, connect directly here in IntelliFit. Keep your watch nearby and awake.</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="brandScanBtn" style="min-height:60px;font-size:1.05rem">🔵 Scan and connect in IntelliFit</button></div>';
 if(b.locked)
  html+='<div class="notice">Honest note: many '+esc(b.name)+' models lock full health data (sleep, SpO2 history, workouts) inside the '+esc(b.app)+' app with a private protocol. IntelliFit connects directly and reads everything your watch openly shares, for example live heart rate on models with heart-rate broadcast, battery and device information. If full data is locked, IntelliFit will say so plainly rather than invent numbers.</div>';
 else
  html+='<p class="muted" style="margin-top:10px">Heart-rate broadcast availability varies by model. '+(b.hrNote?esc(b.hrNote):'')+'</p>';
 if(b.indian)
  html+='<div class="notice">Some app versions do not share data with Health Connect. If no data arrives after syncing, IntelliFit will use your phone step counter and manual logging instead. Your watch data is never invented.</div>';
 html+='<h3 style="margin-top:16px">Optional fallback: sync through '+esc(b.app)+'</h3><p class="muted">Health Connect needs a later safe integration step in IntelliFit, so this fallback is not active in this version. The steps below prepare your watch app for when it arrives; direct connection above and manual logging work now.</p>'+
 '<p class="muted"><b>Android:</b> '+esc(b.android)+'</p>'+
 '<p class="muted" style="margin-top:8px"><b>iPhone:</b> '+esc(b.iphone)+'</p>'+
 '<p class="muted small" style="margin-top:8px">'+(dp.lastSync?'Last sync: '+esc(new Date(dp.lastSync).toLocaleString()):'No sync yet.')+'</p>'+
 '<div class="btn-row"><button type="button" class="btn" id="brandCheckBtn">Check connection</button>'+
 '<button type="button" class="btn" data-go="today">Manual logging</button></div>'+
 '<div id="brandCheckResult">'+(checkState?'<div class="notice">'+esc(checkState)+'</div>':'')+'</div>'+
 '<h3 style="margin-top:16px">Troubleshooting</h3><p class="muted">1. Watch nearby, Bluetooth on, watch awake.<br>2. Disconnect the watch from other apps or phones first, one connection at a time.<br>3. Switch on heart-rate broadcast in watch settings if available.<br>4. Forget the device in phone Bluetooth settings and pair again here.<br>5. Sync the watch in '+esc(b.app)+' first and allow that app to run in the background (battery unrestricted). Health Connect needs a later safe integration step in IntelliFit, so for now use direct connection or manual logging.</p>';
 return html;
}
function checkConnection(){
 if(!hasBridge()){
  checkState='On iPhone, web apps cannot read Apple Health or Bluetooth, so there is no connection to check. Please use manual logging, it is quick and honest.';
  if(route.name==='devices') go('devices'); return;
 }
 checkState='Checking connection…';
 if(route.name==='devices') go('devices');
 var before=S.devicePrefs.lastHealthDataAt||0;
 bridge('healthConnectStatus'); bridge('healthConnectRefresh');
 setTimeout(function(){
  var dp=S.devicePrefs;
  if(dp.lastHealthDataAt && dp.lastHealthDataAt>before && dp.healthHasData)
   checkState='Connected — data received. Last sync: '+new Date(dp.lastSync||dp.lastHealthDataAt).toLocaleString()+'.';
  else if((dp.healthStatus||'').toLowerCase().indexOf('connect')>=0 && (dp.healthStatus||'').toLowerCase().indexOf('not')<0)
   checkState='Connected, but no watch data yet — sync your watch in its app first, then check again.';
  else if(dp.healthHasData)
   checkState='Connected — data received earlier. Last sync: '+(dp.lastSync?new Date(dp.lastSync).toLocaleString():'unknown')+'. Tap Refresh data for the latest.';
  else
   checkState='Health Connect needs a later safe integration step in IntelliFit, so it is not active in this version. Direct Bluetooth connection at the top of this screen, the phone step counter and manual logging work now.';
  if(route.name==='devices') go('devices');
 },2600);
}
var WATCH_NOTIF_STEPS={
 boat:'Open the boAt Crest or boAt Wearables app on your phone. Tap your watch, open watch Settings, tap Notifications, and switch on IntelliFit in the app list. Also allow notification access if the phone asks.',
 noise:'Open the NoiseFit app. Tap your device, open device Settings, tap Notifications or App alerts, and switch on IntelliFit. Also allow notification access if the phone asks.',
 fireboltt:'Open the Fire-Boltt app. Tap your device, tap Notifications, and switch on IntelliFit in the app list. Also allow notification access if the phone asks.',
 fastrack:'Open Fastrack Smart World. Tap your device, open device Settings, tap Notifications, and switch on IntelliFit.',
 titan:'Open Titan Smart World. Tap your device, open device Settings, tap Notifications, and switch on IntelliFit.',
 amazfit:'Open the Zepp app. Tap Profile, tap your watch, tap Notifications or App alerts, and switch on IntelliFit. Also allow Zepp notification access in phone Settings if asked.',
 samsung:'Open Galaxy Wearable. Tap Watch settings, tap Notifications, tap App notifications, and switch on IntelliFit.',
 garmin:'Open Garmin Connect. Go to Settings, tap Notifications or Smart notifications, and switch on IntelliFit. Also allow Garmin Connect notification access in phone Settings if asked.',
 fitbit:'Open the Fitbit app. Tap your device, tap Notifications, then App notifications, and switch on IntelliFit.',
 xiaomi:'Open Mi Fitness. Tap your device, tap Notifications or App alerts, and switch on IntelliFit.',
 huawei:'Open Huawei Health. Tap your device, tap Notifications, and switch on IntelliFit in the app list.',
 withings:'Open the Withings app. Tap your device, tap Notifications, and switch on IntelliFit if offered.',
 apple:'Apple Watch mirrors iPhone notifications automatically. On iPhone, open Settings, Notifications, IntelliFit, and allow notifications. In the Watch app, check Notifications is set to mirror your iPhone.'
};
function watchNotificationsSectionHTML(){
 var brand=brandById(S.devicePrefs.brand);
 var steps=brand?WATCH_NOTIF_STEPS[brand.id]:null;
 return '<div class="card"><h2>⌚ Watch Notifications</h2>'+
 '<p class="muted">IntelliFit sends the reminder to your phone. Your watch shows it when notification mirroring for IntelliFit is switched on in your watch settings. Most budget watches need this one-time permission in their app.</p>'+
 '<label class="f">Your watch brand</label><div class="chips">'+BRANDS.map(function(b){
  return '<button type="button" class="chip'+(S.devicePrefs.brand===b.id?' active':'')+'" data-watchbrand="'+b.id+'">'+esc(b.name)+'</button>'; }).join('')+'</div>'+
 (brand&&steps?'<h3>Allow IntelliFit on your '+esc(brand.name)+' watch</h3><p class="muted">'+esc(steps)+'</p>'
  :'<p class="muted">Choose your brand above to see the exact taps.</p>')+
 '<p class="muted" style="margin-top:10px">Then choose which reminder types go to the watch, and set quiet hours, in Notifications and Reminders.</p>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="testWatchBtn2">Send test notification to watch</button>'+
 '<button type="button" class="btn" data-go="reminders">Send-to-watch choices</button></div>'+
 (hasBridge()?'':'<p class="muted small" style="margin-top:8px">On iPhone, the test cannot be sent from the web version. Allow notifications, keep mirroring on, and your watch will show phone reminders.</p>')+
 '</div>';
}
BIND.devices=function(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-watchbrand]'),function(b){ b.onclick=function(){ S.devicePrefs.brand=b.getAttribute('data-watchbrand'); save(); go('devices'); };});
 var tw2=$('testWatchBtn2'); if(tw2) tw2.onclick=testWatchNotification;
 Array.prototype.forEach.call(document.querySelectorAll('[data-brand]'),function(b){ b.onclick=function(){
  S.devicePrefs.brand=b.getAttribute('data-brand'); save(); go('devices');
  setTimeout(function(){ var c=$('brandCard'); if(c)c.scrollIntoView({behavior:'smooth'}); },60); };});
 var bs=$('brandScanBtn'); if(bs) bs.onclick=function(){
  var brand=brandById(S.devicePrefs.brand); bleScanBrand=brand?brand.name:null;
  if(!hasBridge()){ toast('Bluetooth is not available in the iPhone web version. Manual logging is the honest route.'); return; }
  S.devicePrefs.bleStatus='Scanning for your '+(brand?brand.name:'')+' device… keep it nearby and awake.'; save(); go('devices');
  bridge('bleScan'); try{ $('app').scrollTo({top:0,behavior:'smooth'}); }catch(e){}
 };
 var bc=$('brandCheckBtn'); if(bc) bc.onclick=checkConnection;
 var scan=$('bleScanBtn'); if(scan) scan.onclick=function(){
  if(!hasBridge()){ toast('Bluetooth is not available in the iPhone web version.'); return; }
  bleScanBrand=null; S.devicePrefs.bleDevices=[]; S.devicePrefs.bleStatus='Scanning… keep your device nearby and awake.'; save(); go('devices'); bridge('bleScan'); };
 var stop=$('bleStopBtn'); if(stop) stop.onclick=function(){ bridge('bleStopScan'); S.devicePrefs.bleStatus='Scan stopped.'; save(); go('devices'); };
 Array.prototype.forEach.call(document.querySelectorAll('[data-ble-connect]'),function(b){ b.onclick=function(){
  var addr=b.getAttribute('data-ble-connect');
  S.devicePrefs.bleStatus='Pairing with '+(b.getAttribute('data-ble-name')||'device')+'… accept any pairing request on the device.';
  S.devicePrefs.pendingDevice={address:addr,name:b.getAttribute('data-ble-name'),brand:b.getAttribute('data-ble-brand')};
  save(); go('devices'); bridge('bleStopScan'); bridge('bleConnect',addr); };});
 var disc=$('bleDisconnectBtn'); if(disc) disc.onclick=function(){
  bridge('bleDisconnect'); S.devicePrefs.connectedDevice=null; S.devicePrefs.liveHeart=null; S.devicePrefs.readings={};
  S.devicePrefs.bleServices=[]; S.devicePrefs.bleStatus='Disconnected.'; save(); go('devices'); };
 var ws=$('wifiScanBtn'); if(ws) ws.onclick=function(){
  S.devicePrefs.wifiDevices=[]; save(); go('devices');
  if(bridge('wifiScan')===undefined) toast('Wi-Fi scanning is not available in this version yet.'); };
 var wst=$('wifiStopBtn'); if(wst) wst.onclick=function(){ bridge('wifiStopScan'); };
 Array.prototype.forEach.call(document.querySelectorAll('[data-wifi-connect]'),function(b){ b.onclick=function(){
  if(bridge('wifiConnect',b.getAttribute('data-wifi-connect'))===undefined) toast('Wi-Fi connect is not available in this version yet.');
  else toast('Connecting to Wi-Fi device…'); };});
 var hc=$('hcConnectBtn'); if(hc) hc.onclick=function(){ bridge('healthConnectConnect'); toast('Health Connect needs a later safe integration step.'); };
 var hr=$('hcRefreshBtn'); if(hr) hr.onclick=checkConnection;
 var ss=$('stepStartBtn'); if(ss) ss.onclick=function(){ bridge('startStepCounter'); toast('Phone step counter started.'); };
 var sp=$('stepStopBtn'); if(sp) sp.onclick=function(){ bridge('stopStepCounter'); toast('Phone step counter stopped.'); };
 Array.prototype.forEach.call(document.querySelectorAll('[data-stepsrc]'),function(b){ b.onclick=function(){
  S.settings.stepSource=b.getAttribute('data-stepsrc'); save(); go('devices'); };});
};

/* Reminders */
var remCat='All'; var REM_CATS=['All','Workout','Meditation','Hydration','Meals','Supplements','Sleep','Quote','Custom'];
function scheduleReminder(r){
 if(r.enabled) bridge('scheduleReminder',JSON.stringify({id:r.id,title:r.title,body:r.body||'',hour:r.hour,minute:r.minute,days:r.days,sound:!!r.sound,vibrate:!!r.vibrate,snoozeMin:r.snoozeMin||10,enabled:true,category:r.cat||'Custom',sendToWatch:!!(S.settings.watchNotify&&S.settings.watchNotify[watchCatFor(r)]),vibrationPattern:r.vibrationPattern||'standard',quietStart:S.settings.quietStart||'22:00',quietEnd:S.settings.quietEnd||'07:00'}));
 else bridge('cancelReminder',r.id);
}
function scheduleAllReminders(){ S.reminders.forEach(scheduleReminder); }
var WATCH_CATS=['Readiness','Hydration','Workout','Meditation','Meals','Supplements','Sleep','Quote','Custom'];
function watchCatFor(r){
 var c=(r&&r.cat)||'Custom';
 if(WATCH_CATS.indexOf(c)>=0) return c;
 if(r&&/readiness/i.test(r.title||'')) return 'Readiness';
 return 'Custom';
}
function testWatchNotification(){
 if(hasBridge() && bridge('testWatchNotification')!==undefined){ toast('Test notification sent. Check your phone and watch.'); return; }
 toast('Watch test needs the Android app. On iPhone, notifications appear on the phone, and your watch mirrors them if notification mirroring is on in watch settings.');
}
function watchNotifyHTML(){
 var wn=S.settings.watchNotify||{};
 return '<div class="card"><h2>⌚ Send to watch</h2>'+
 '<p class="muted">IntelliFit sends the reminder to your phone. Your watch shows it when notification mirroring for IntelliFit is switched on in your watch settings.</p>'+
 WATCH_CATS.map(function(c){
  return '<div class="switch-row"><span>Send '+c+' reminders to watch</span><button type="button" class="toggle'+(wn[c]?' on':'')+'" data-watchcat="'+c+'" aria-label="Send '+c+' to watch"></button></div>';
 }).join('')+
 '<h3 style="margin-top:16px">🌙 Quiet hours</h3>'+
 '<p class="muted">During quiet hours, reminders stay silent on phone and watch. They still appear in IntelliFit.</p>'+
 '<div class="grid2"><div><label class="f">Quiet from</label><input id="quietStart" type="time" value="'+esc(S.settings.quietStart||'22:00')+'"></div>'+
 '<div><label class="f">Quiet until</label><input id="quietEnd" type="time" value="'+esc(S.settings.quietEnd||'07:00')+'"></div></div>'+
 '<div class="btn-row"><button type="button" class="btn" id="quietSave">Save quiet hours</button>'+
 '<button type="button" class="btn primary" id="testWatchBtn">Send test notification to watch</button></div>'+
 (hasBridge()?'':'<p class="muted small" style="margin-top:8px">On iPhone, the test button cannot reach the watch directly. Allow notifications above, then check that your watch mirrors phone notifications in its settings.</p>')+
 '<div class="btn-row"><button type="button" class="btn" data-go="devices">Watch notification setup help</button></div></div>';
}
function bindWatchNotify(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-watchcat]'),function(b){ b.onclick=function(){
  var c=b.getAttribute('data-watchcat');
  S.settings.watchNotify=S.settings.watchNotify||{};
  S.settings.watchNotify[c]=!S.settings.watchNotify[c];
  b.classList.toggle('on',S.settings.watchNotify[c]); save(); scheduleAllReminders();
  toast(c+' reminders '+(S.settings.watchNotify[c]?'will be sent to your watch.':'will stay on your phone only.')); };});
 var qs=$('quietSave'); if(qs) qs.onclick=function(){
  S.settings.quietStart=$('quietStart').value||'22:00';
  S.settings.quietEnd=$('quietEnd').value||'07:00';
  save(); scheduleAllReminders(); toast('Quiet hours saved: '+S.settings.quietStart+' to '+S.settings.quietEnd+'.'); };
 var tw=$('testWatchBtn'); if(tw) tw.onclick=testWatchNotification;
}
SCREENS.reminders=function(){
 var list=S.reminders.filter(function(r){return remCat==='All'||(r.cat||'Custom')===remCat;});
 var delivery=hasBridge()?'Reminders are delivered by this phone, even when IntelliFit is closed.'
  :('Notification permission: '+((window.Notification&&Notification.permission)||'not supported')+'. Honest limit: on iPhone, web-app reminders only work while notifications are allowed and may not ring like a native alarm. Keep IntelliFit added to your Home Screen.');
 return backHead(t('reminders'),'Gentle nudges, at your times','profile')+
 '<div class="card"><p class="muted">'+esc(delivery)+'</p>'+
 (!hasBridge()?'<div class="btn-row"><button type="button" class="btn primary" id="notifPermBtn">Allow notifications</button></div>'
  :'<div class="btn-row"><button type="button" class="btn" id="notifPermBtn">Check notification permission</button></div>')+'</div>'+
 watchNotifyHTML()+
 '<div class="chips">'+REM_CATS.map(function(c){return '<button type="button" class="chip'+(remCat===c?' active':'')+'" data-remcat="'+c+'">'+c+'</button>';}).join('')+'</div>'+
 '<div class="card">'+(list.length?list.map(function(r){
  return '<div class="list-item"><span class="grow"><b>'+esc(r.title)+'</b><br><span class="muted small">'+esc(fmtTime(r.hour,r.minute))+' · '+esc(dayNames(r.days))+' · '+esc(r.cat||'Custom')+'</span></span>'+
  '<button type="button" class="toggle'+(r.enabled?' on':'')+'" data-rem-toggle="'+esc(r.id)+'" aria-label="On or off"></button>'+
  '<button type="button" class="icon-btn" data-go="reminderedit" data-param="'+esc(r.id)+'" aria-label="Edit">✏️</button></div>'; }).join('')
  :'<p class="muted">No reminders in this category yet.</p>')+
 '<div class="btn-row"><button type="button" class="btn primary" data-go="reminderedit" data-param="new">Add reminder</button></div></div>';
};
function dayNames(days){
 if(!days||days.length===7)return 'Every day';
 var names=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
 return days.slice().sort().map(function(d){return names[d];}).join(', ');
}
BIND.reminders=function(){
 bindWatchNotify();
 Array.prototype.forEach.call(document.querySelectorAll('[data-remcat]'),function(b){ b.onclick=function(){ remCat=b.getAttribute('data-remcat'); go('reminders'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-rem-toggle]'),function(b){ b.onclick=function(){
  var r=S.reminders.filter(function(x){return x.id===b.getAttribute('data-rem-toggle');})[0];
  if(r){ r.enabled=!r.enabled; save(); scheduleReminder(r); toast(r.title+(r.enabled?' switched on.':' switched off.')); go('reminders'); } };});
 $('notifPermBtn').onclick=function(){
  if(hasBridge()){ bridge('requestNotificationPermission'); toast('Checking notification permission…'); return; }
  if(window.Notification&&Notification.requestPermission) Notification.requestPermission().then(function(p){ toast('Notification permission: '+p); go('reminders'); });
  else toast('Notifications are not supported in this browser.');
 };
};
SCREENS.reminderedit=function(id){
 var r=id==='new'?{id:uid('rem'),title:'',body:'',hour:8,minute:0,days:[0,1,2,3,4,5,6],sound:true,vibrate:true,snoozeMin:10,enabled:true,cat:'Custom'}
  :S.reminders.filter(function(x){return x.id===id;})[0];
 if(!r) return backHead('Reminder','','reminders')+'<div class="card">'+emptyState('⏰','Not found','This reminder was removed.','Reminders','reminders')+'</div>';
 return backHead(id==='new'?'Add reminder':'Edit reminder','','reminders')+
 '<div class="card"><label class="f">Title</label><input id="reTitle" type="text" value="'+esc(r.title)+'" placeholder="For example: Drink water">'+
 '<label class="f">Message</label><input id="reBody" type="text" value="'+esc(r.body||'')+'">'+
 '<label class="f">Category</label><select id="reCat">'+REM_CATS.slice(1).map(function(c){return '<option'+((r.cat||'Custom')===c?' selected':'')+'>'+c+'</option>';}).join('')+'</select>'+
 '<label class="f">Time</label><input id="reTime" type="time" value="'+String(r.hour).padStart(2,'0')+':'+String(r.minute).padStart(2,'0')+'">'+
 '<label class="f">Repeat on</label><div class="chips" id="reDays">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function(d,i){
  return '<button type="button" class="chip'+(r.days.indexOf(i)>=0?' active':'')+'" data-reday="'+i+'">'+d+'</button>'; }).join('')+'</div>'+
 '<div class="switch-row"><span>Sound</span><button type="button" class="toggle'+(r.sound?' on':'')+'" id="reSound" aria-label="Sound"></button></div>'+
 '<div class="switch-row"><span>Vibration</span><button type="button" class="toggle'+(r.vibrate?' on':'')+'" id="reVibrate" aria-label="Vibration"></button></div>'+
 '<label class="f">Snooze (minutes)</label><input id="reSnooze" type="number" min="1" max="60" value="'+(r.snoozeMin||10)+'">'+
 '<label class="f">Vibration pattern on phone and watch</label><div class="chips" id="rePattern">'+[['gentle','Gentle'],['standard','Standard'],['strong','Strong']].map(function(o){return '<button type="button" class="chip'+(((r.vibrationPattern||'standard')===o[0])?' active':'')+'" data-repattern="'+o[0]+'">'+o[1]+'</button>';}).join('')+'</div>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="reSave">Save reminder</button></div>'+
 (id!=='new'?'<div class="btn-row"><button type="button" class="btn danger" id="reDelete">Delete reminder</button></div>':'')+'</div>';
};
BIND.reminderedit=function(id){
 var days=null;
 var existing=id==='new'?null:S.reminders.filter(function(x){return x.id===id;})[0];
 days=existing?existing.days.slice():[0,1,2,3,4,5,6];
 var sound=existing?!!existing.sound:true, vibrate=existing?!!existing.vibrate:true;
 var pattern=existing?(existing.vibrationPattern||'standard'):'standard';
 Array.prototype.forEach.call(document.querySelectorAll('[data-repattern]'),function(b){ b.onclick=function(){ pattern=b.getAttribute('data-repattern'); Array.prototype.forEach.call(document.querySelectorAll('[data-repattern]'),function(x){x.classList.remove('active');}); b.classList.add('active'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-reday]'),function(b){ b.onclick=function(){
  var d=+b.getAttribute('data-reday'); var i=days.indexOf(d);
  if(i>=0)days.splice(i,1); else days.push(d); b.classList.toggle('active'); };});
 $('reSound').onclick=function(){ sound=!sound; this.classList.toggle('on',sound); };
 $('reVibrate').onclick=function(){ vibrate=!vibrate; this.classList.toggle('on',vibrate); };
 $('reSave').onclick=function(){
  var title=$('reTitle').value.trim(); if(!title){toast('Please give the reminder a title.');return;}
  if(!days.length){toast('Choose at least one day.');return;}
  var parts=($('reTime').value||'08:00').split(':');
  var r={id:existing?existing.id:uid('rem'),title:title,body:$('reBody').value.trim(),cat:$('reCat').value,
   hour:+parts[0],minute:+parts[1],days:days.slice().sort(),sound:sound,vibrate:vibrate,
   snoozeMin:+$('reSnooze').value||10,vibrationPattern:pattern,enabled:existing?existing.enabled:true};
  if(existing){ S.reminders=S.reminders.map(function(x){return x.id===r.id?r:x;}); }
  else S.reminders.push(r);
  save(); scheduleReminder(r); toast('Reminder saved for '+fmtTime(r.hour,r.minute)+'.'); go('reminders');
 };
 var del=$('reDelete'); if(del) del.onclick=function(){
  confirmModal('Delete reminder?','This reminder will stop.','Delete',function(){
   bridge('cancelReminder',id);
   S.reminders=S.reminders.filter(function(x){return x.id!==id;}); save(); go('reminders'); }); };
};

/* Profile */
SCREENS.profile=function(){
 var p=S.profile||{}; var tg=targets();
 var menu=[['personal','👤','Personal Information','Name, photo, height, weight'],
  ['goalsedit','🎯','Health and Fitness Goals','Primary and secondary goals'],
  ['devices','⌚',t('devices'),'Bluetooth, Wi-Fi, watch brands'],
  ['reminders','⏰',t('reminders'),'Times, sound and repeat days'],
  ['settings','⚙️',t('settings'),'Theme, units, language, font size'],
  ['converter','🔁','Health Unit Converter','Height, weight, temperature and more'],
  ['privacy','🔒','Data and Privacy','Export, backup, restore, reset'],
  ['about','💚',t('about'),'Version, principles, developer']];
 return topbar()+'<h1 class="screen-title">'+esc(t('profile'))+'</h1>'+
 '<div class="card"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">'+
 '<img class="avatar" alt="Your photo" src="'+(p.photo?esc(p.photo):'logo.png')+'">'+
 '<div style="flex:1;min-width:200px"><h2>'+esc(p.name||'Your name')+'</h2>'+
 '<p class="muted">'+(p.age?p.age+' years · ':'')+esc(heightDisp(p.heightCm))+' · '+esc(weightDisp(latestWeight()))+'</p>'+
 '<p class="muted">Goal: '+esc((S.goals&&S.goals.primary)||'General Fitness')+'</p>'+
 '<p style="margin-top:6px">'+badge('BMI '+tg.bmi)+badge(tg.kcal+' kcal a day')+badge('Protein '+tg.protein+' g')+'</p></div></div></div>'+
 menu.map(function(m){return '<button type="button" class="menu-item" data-go="'+m[0]+'"><span class="ic">'+m[1]+'</span><span class="grow"><b>'+esc(m[2])+'</b><br><span class="muted small">'+esc(m[3])+'</span></span><span>›</span></button>';}).join('');
};
SCREENS.personal=function(){ return SCREENS.onboarding(); };
BIND.personal=function(){ BIND.onboarding(); };
SCREENS.goalsedit=function(){
 var g=S.goals||{primary:'General Fitness',secondary:[]};
 return backHead('Health and Fitness Goals','What you are working towards','profile')+
 '<div class="card"><label class="f">Primary goal</label><select id="gePrimary">'+PRIMARY.map(function(x){return '<option'+(g.primary===x?' selected':'')+'>'+x+'</option>';}).join('')+'</select>'+
 '<label class="f">Secondary goals (tap to choose)</label><div class="chips" id="geSecondary">'+SECONDARY.map(function(x){
  return '<button type="button" class="chip'+((g.secondary||[]).indexOf(x)>=0?' active':'')+'" data-gesec="'+esc(x)+'">'+esc(x)+'</button>'; }).join('')+'</div>'+
 '<div class="btn-row"><button type="button" class="btn primary" id="geSave">Save goals</button></div>'+
 '<p class="muted small">Protein target rises to 1.6 g per kg when strength is a goal, otherwise 1.2 g per kg.</p></div>';
};
BIND.goalsedit=function(){
 var sec=((S.goals&&S.goals.secondary)||[]).slice();
 Array.prototype.forEach.call(document.querySelectorAll('[data-gesec]'),function(b){ b.onclick=function(){
  var v=b.getAttribute('data-gesec'); var i=sec.indexOf(v);
  if(i>=0)sec.splice(i,1); else sec.push(v); b.classList.toggle('active'); };});
 $('geSave').onclick=function(){ S.goals={primary:$('gePrimary').value,secondary:sec}; save(); toast('Goals saved.'); go('profile'); };
};
SCREENS.settings=function(){
 var st=S.settings;
 function seg(id,options,current){ return '<div class="chips">'+options.map(function(o){
  return '<button type="button" class="chip'+(current===o[0]?' active':'')+'" data-set="'+id+'" data-val="'+o[0]+'">'+o[1]+'</button>'; }).join('')+'</div>'; }
 function sw(id,label,on){ return '<div class="switch-row"><span>'+label+'</span><button type="button" class="toggle'+(on?' on':'')+'" data-toggle="'+id+'" aria-label="'+label+'"></button></div>'; }
 return backHead(t('settings'),'Make IntelliFit yours','profile')+
 '<div class="card"><h2>Appearance</h2><label class="f">Theme</label>'+seg('theme',[['dark','Dark'],['light','Light'],['system','System']],st.theme)+
 '<label class="f">Font size</label>'+seg('fontSize',[['normal','Normal'],['large','Large'],['xlarge','Extra large']],st.fontSize)+
 '<label class="f">Units</label>'+seg('units',[['metric','Metric (kg, cm, ml)'],['imperial','Imperial (lb, ft, fl oz)']],st.units)+
 '<label class="f">Language (main headings)</label>'+seg('language',[['en','English'],['hi','हिन्दी'],['mr','मराठी']],st.language)+'</div>'+
 '<div class="card"><h2>Sound and feel</h2>'+
 sw('introSound','Introduction sound',st.introSound)+
 sw('voice','Voice guidance in sessions',st.voice)+
 sw('haptics','Vibration feedback (haptics)',st.haptics)+
 '<div class="btn-row"><button type="button" class="btn" id="testTone">Play introduction tone</button></div></div>'+
 shareSectionHTML();
};
BIND.settings=function(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-set]'),function(b){ b.onclick=function(){
  S.settings[b.getAttribute('data-set')]=b.getAttribute('data-val'); save(); applyTheme(); renderNav('profile'); go('settings'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-toggle]'),function(b){ b.onclick=function(){
  var k=b.getAttribute('data-toggle'); S.settings[k]=!S.settings[k]; save(); b.classList.toggle('on',S.settings[k]); };});
 $('testTone').onclick=function(){ introTonePlayed=false; playIntroTone(); };
};
SCREENS.converter=function(){
 return backHead('Health Unit Converter','Quick conversions and calculators','profile')+
 '<div class="card"><h2>Height</h2><div class="grid2"><div><label class="f">Centimetres</label><input id="cvCm" type="number" value="170"></div><div><label class="f">Feet and inches</label><input id="cvFt" type="text" readonly></div></div>'+
 '<h2 style="margin-top:18px">Weight</h2><div class="grid2"><div><label class="f">Kilograms</label><input id="cvKg" type="number" step="0.1" value="70"></div><div><label class="f">Pounds</label><input id="cvLb" type="number" step="0.1"></div></div>'+
 '<h2 style="margin-top:18px">Temperature</h2><div class="grid2"><div><label class="f">Celsius</label><input id="cvC" type="number" step="0.1" value="37"></div><div><label class="f">Fahrenheit</label><input id="cvF" type="number" step="0.1"></div></div>'+
 '<h2 style="margin-top:18px">Distance</h2><div class="grid2"><div><label class="f">Kilometres</label><input id="cvKm" type="number" step="0.1" value="5"></div><div><label class="f">Miles</label><input id="cvMi" type="number" step="0.01"></div></div>'+
 '<h2 style="margin-top:18px">Walking pace</h2><div class="grid2"><div><label class="f">Minutes per kilometre</label><input id="cvPaceKm" type="number" step="0.1" value="12"></div><div><label class="f">Minutes per mile</label><input id="cvPaceMi" type="number" step="0.1"></div></div></div>'+
 '<div class="card"><h2>Calculators</h2><div class="grid2"><div><label class="f">Age</label><input id="cvAge" type="number" value="'+((S.profile&&S.profile.age)||40)+'"></div>'+
 '<div><label class="f">Sex</label><select id="cvSex"><option>Male</option><option>Female</option></select></div>'+
 '<div><label class="f">Height (cm)</label><input id="cvH" type="number" value="'+((S.profile&&S.profile.heightCm)||170)+'"></div>'+
 '<div><label class="f">Weight (kg)</label><input id="cvW" type="number" step="0.1" value="'+(latestWeight()||70)+'"></div></div>'+
 '<label class="f">Activity level</label><select id="cvAct">'+Object.keys(ACT).map(function(x){return '<option>'+x+'</option>';}).join('')+'</select>'+
 '<div id="cvCalc" style="margin-top:14px"></div></div>';
};
BIND.converter=function(){
 function pair(a,b,fwd,back){
  $(a).addEventListener('input',function(){ var v=parseFloat(this.value); if(!isNaN(v))$(b).value=round(fwd(v),2); });
  if(back)$(b).addEventListener('input',function(){ var v=parseFloat(this.value); if(!isNaN(v))$(a).value=round(back(v),2); });
 }
 function heightOut(){ var cm=parseFloat($('cvCm').value); if(isNaN(cm))return; var inch=cm/2.54; $('cvFt').value=Math.floor(inch/12)+' ft '+round(inch%12,1)+' in'; }
 $('cvCm').addEventListener('input',heightOut); heightOut();
 pair('cvKg','cvLb',function(v){return v*2.20462;},function(v){return v/2.20462;});
 pair('cvC','cvF',function(v){return v*9/5+32;},function(v){return (v-32)*5/9;});
 pair('cvKm','cvMi',function(v){return v*0.621371;},function(v){return v/0.621371;});
 pair('cvPaceKm','cvPaceMi',function(v){return v*1.60934;},function(v){return v/1.60934;});
 ['cvKg','cvC','cvKm','cvPaceKm'].forEach(function(id){ $(id).dispatchEvent(new Event('input')); });
 function calc(){
  var p={age:+$('cvAge').value||0,sex:$('cvSex').value,heightCm:+$('cvH').value||0,weightKg:+$('cvW').value||0,activity:$('cvAct').value};
  var tg=calcTargets(p,S.goals);
  $('cvCalc').innerHTML='<div class="kv"><span>Body Mass Index (BMI)</span><b>'+tg.bmi+'</b></div>'+
  '<div class="kv"><span>Daily calorie need</span><b>'+tg.kcal+' kcal</b></div>'+
  '<div class="kv"><span>Protein target</span><b>'+tg.protein+' g a day</b></div>'+
  '<div class="kv"><span>Water target</span><b>'+waterDisp(tg.waterMl)+' a day</b></div>'+
  '<p class="muted small">Calculated estimates for general guidance.</p>';
 }
 ['cvAge','cvSex','cvH','cvW','cvAct'].forEach(function(id){ $(id).addEventListener('input',calc); $(id).addEventListener('change',calc); });
 calc();
};
SCREENS.privacy=function(){
 return backHead('Data and Privacy','Your data stays on this device','profile')+
 '<div class="card"><h2>🔒 Offline and private</h2><p class="muted">IntelliFit works fully offline. Your profile, food diary, sleep, workouts and readings are stored only on this device. Nothing is uploaded, and there are no accounts or advertisements.</p></div>'+
 '<div class="card"><h2>Export and backup</h2><div class="btn-row">'+
 '<button type="button" class="btn primary" id="expJson">Export all data (JSON)</button>'+
 '<button type="button" class="btn" id="expCsv">Export food and weight (CSV)</button>'+
 '<button type="button" class="btn" id="expBackup">Download backup file</button></div>'+
 '<label class="f">Restore from a backup file</label><input id="impFile" type="file" accept=".json,application/json">'+
 '<p class="muted small" style="margin-top:8px">Restoring replaces current data with the backup. Export first if unsure.</p></div>'+
 '<div class="card"><h2>Reset</h2><p class="muted">Each reset asks you to confirm first.</p><div class="btn-row">'+
 '<button type="button" class="btn" data-reset="goals">Reset goals</button>'+
 '<button type="button" class="btn" data-reset="biometrics">Reset weight and heart history</button>'+
 '<button type="button" class="btn" data-reset="logs">Reset all logs</button>'+
 '<button type="button" class="btn danger" data-reset="all">Reset everything</button></div></div>';
};
BIND.privacy=function(){
 $('expJson').onclick=function(){ downloadFile('intellifit-data.json',JSON.stringify(S,null,2),'application/json'); };
 $('expBackup').onclick=function(){ downloadFile('intellifit-backup-'+todayKey()+'.json',JSON.stringify(S,null,2),'application/json'); };
 $('expCsv').onclick=function(){
  var rows=[['type','date','meal_or_note','name','quantity','kcal','protein_g','carbs_g','fat_g','fibre_g','weight_kg']];
  S.logs.food.forEach(function(e){ rows.push(['food',e.date,e.meal,e.name,e.portionLabel||'',Math.round(e.kcal),round(e.protein,1),round(e.carbs,1),round(e.fat,1),round(e.fibre,1),'']); });
  S.logs.weight.forEach(function(w){ rows.push(['weight',w.date,w.source||'','','','','','','',w.kg]); });
  var csv=rows.map(function(r){return r.map(function(c){return '"'+String(c).replace(/"/g,'""')+'"';}).join(',');}).join('\n');
  downloadFile('intellifit-food-weight.csv',csv,'text/csv');
 };
 $('impFile').addEventListener('change',function(){ var f=this.files[0]; if(!f)return;
  var r=new FileReader(); r.onload=function(){
   try{ var data=JSON.parse(r.result);
    if(!data||typeof data!=='object'||!data.logs) throw new Error('bad');
    confirmModal('Restore backup?','This replaces your current IntelliFit data with the backup file.','Restore',function(){
     S=Object.assign(defaultState(),data);
     S.settings=Object.assign(defaultState().settings,data.settings||{});
     S.logs=Object.assign(defaultState().logs,data.logs||{});
     S.devicePrefs=Object.assign(defaultState().devicePrefs,data.devicePrefs||{});
     if(!S.reminders)S.reminders=seedReminders();
     save(); applyTheme(); scheduleAllReminders(); toast('Backup restored.'); go('today'); });
   }catch(e){ toast('That file is not a valid IntelliFit backup.'); }
  }; r.readAsText(f); });
 Array.prototype.forEach.call(document.querySelectorAll('[data-reset]'),function(b){ b.onclick=function(){
  var kind=b.getAttribute('data-reset');
  var labels={goals:'Reset goals?',biometrics:'Reset weight and heart history?',logs:'Reset all logs?',all:'Reset everything?'};
  confirmModal(labels[kind],'This cannot be undone. Consider exporting a backup first.','Yes, reset',function(){
   if(kind==='goals') S.goals={primary:'General Fitness',secondary:[]};
   if(kind==='biometrics'){ S.logs.weight=[]; S.logs.heart=[]; }
   if(kind==='logs') S.logs=defaultState().logs;
   if(kind==='all'){ S=defaultState(); S.reminders=seedReminders(); }
   save(); applyTheme(); toast('Done.'); go(kind==='all'?'onboarding':'privacy');
  }); };});
};
SCREENS.about=function(){
 return backHead(t('about'),'Version 1.0.5','profile')+
 '<div class="card" style="text-align:center"><img src="logo.png" alt="IntelliFit logo" style="width:150px;height:150px;object-fit:contain;border-radius:24px;background:var(--navy)">'+
 '<h2 style="margin-top:14px;font-size:1.7rem">IntelliFit</h2><p class="muted">Quiet intelligence. Your health. Your progress. One place.</p><p class="muted small" style="margin-top:6px">Version 1.0.5</p></div>'+
 '<div class="card"><h2>Design principles, in plain words</h2>'+
 '<p class="muted">• <b>Honest data.</b> Measured, logged and estimated values are always labelled. Nothing is invented.<br>'+
 '• <b>Your device, your data.</b> Everything works offline and stays with you.<br>'+
 '• <b>Gentle guidance.</b> Small steady steps, rest respected, no pushing through pain.<br>'+
 '• <b>Clear words.</b> No jargon, large buttons, readable in dark and light.<br>'+
 '• <b>You stay in command.</b> IntelliFit suggests, you decide.</p></div>'+
 '<div class="card"><h2>Developer</h2><p class="muted"><b>Shabbir Suleman Tinwala</b></p><p class="muted">Contact for AI System Solutions</p>'+
 '<div class="notice">IntelliFit gives general health information and tracking. It is not a medical device and does not diagnose or treat any condition. Please follow your clinician\'s advice.</div></div>';
};

/* Quotes */
var quoteCat='All';
SCREENS.quotes=function(){
 var q=quoteOfDay(); var cats=['All']; QUOTES.forEach(function(x){ if(cats.indexOf(x.cat)<0)cats.push(x.cat); });
 var list=QUOTES.filter(function(x){return quoteCat==='All'||x.cat===quoteCat;});
 var favs=QUOTES.filter(function(x){return S.quoteFavs.indexOf(x.text)>=0;});
 function qRow(x){ var fav=S.quoteFavs.indexOf(x.text)>=0;
  return '<div class="list-item"><span class="grow"><span style="font-size:1.05rem;line-height:1.5">“'+esc(x.text)+'”</span><br><span class="muted small">'+esc(x.cat)+'</span></span>'+
  '<button type="button" class="icon-btn" data-qfav="'+esc(x.text)+'" aria-label="Save quote">'+(fav?'❤️':'🤍')+'</button>'+
  '<button type="button" class="icon-btn" data-qread="'+esc(x.text)+'" aria-label="Read aloud">🔊</button>'+
  '<button type="button" class="icon-btn" data-qshare="'+esc(x.text)+'" aria-label="Share quote">↗️</button></div>'; }
 return backHead(t('quotes'),'A little strength for today','wellness')+
 '<div class="card" style="text-align:center"><img src="logo.png" alt="" style="width:74px;height:74px;object-fit:contain;border-radius:16px;background:var(--navy)">'+
 '<p class="quote-text" style="margin-top:14px;font-size:1.55rem">“'+esc(q.text)+'”</p><p class="muted" style="margin-top:8px">'+esc(q.cat)+'</p>'+
 '<div class="btn-row"><button type="button" class="btn" data-qfav="'+esc(q.text)+'">'+(S.quoteFavs.indexOf(q.text)>=0?'❤️ Saved':'🤍 Save')+'</button>'+
 '<button type="button" class="btn" data-qread="'+esc(q.text)+'">🔊 Read aloud</button>'+
 '<button type="button" class="btn primary" id="qCardBtn">Share as image card</button></div></div>'+
 '<div class="chips">'+cats.map(function(c){return '<button type="button" class="chip'+(quoteCat===c?' active':'')+'" data-qcat="'+esc(c)+'">'+esc(c)+'</button>';}).join('')+'</div>'+
 '<div class="card"><h2>Browse quotes</h2>'+list.slice(0,60).map(qRow).join('')+(list.length>60?'<p class="muted small" style="margin-top:10px">Showing first 60 of '+list.length+'. Choose a category above to narrow the list. A new quote appears on Today every day.</p>':'')+'</div>'+
 (favs.length?'<div class="card"><h2>❤️ Your favourites</h2>'+favs.map(qRow).join('')+'</div>':'');
};
BIND.quotes=function(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-qcat]'),function(b){ b.onclick=function(){ quoteCat=b.getAttribute('data-qcat'); go('quotes'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-qfav]'),function(b){ b.onclick=function(){
  var text=b.getAttribute('data-qfav'); var i=S.quoteFavs.indexOf(text);
  if(i>=0)S.quoteFavs.splice(i,1); else S.quoteFavs.push(text); save(); go('quotes'); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-qread]'),function(b){ b.onclick=function(){ speakAlways(b.getAttribute('data-qread')); };});
 Array.prototype.forEach.call(document.querySelectorAll('[data-qshare]'),function(b){ b.onclick=function(){ shareText('“'+b.getAttribute('data-qshare')+'” — IntelliFit'); };});
 $('qCardBtn').onclick=function(){ shareQuoteCard(quoteOfDay()); };
};
function shareQuoteCard(q){
 var c=document.createElement('canvas'); c.width=1080; c.height=1080; var x=c.getContext('2d');
 var grad=x.createLinearGradient(0,0,1080,1080); grad.addColorStop(0,'#0b1e33'); grad.addColorStop(1,'#071422');
 x.fillStyle=grad; x.fillRect(0,0,1080,1080);
 x.strokeStyle='#f5b544'; x.lineWidth=5; x.beginPath();
 x.moveTo(90,300); x.lineTo(380,300); x.lineTo(440,215); x.lineTo(510,385); x.lineTo(560,300); x.lineTo(990,300); x.stroke();
 x.fillStyle='#ffffff'; x.textAlign='center'; x.font='600 54px sans-serif';
 var words=('“'+q.text+'”').split(' '), lines=[], line='';
 words.forEach(function(w){ if((line+' '+w).trim().length>26){lines.push(line.trim());line=w;} else line+=' '+w; });
 if(line.trim())lines.push(line.trim());
 lines.forEach(function(l,i){ x.fillText(l,540,470+i*74); });
 x.fillStyle='#34d399'; x.font='800 58px sans-serif'; x.fillText('IntelliFit',540,470+lines.length*74+70);
 x.fillStyle='#a9bfd2'; x.font='34px sans-serif'; x.fillText('Quiet intelligence. Your health. Your progress.',540,470+lines.length*74+128);
 function done(blob){
  if(!blob){ shareText('“'+q.text+'” — IntelliFit'); return; }
  var file=null; try{ file=new File([blob],'intellifit-quote.png',{type:'image/png'}); }catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})){ navigator.share({files:[file],text:'IntelliFit'}).catch(function(){}); return; }
  var a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='intellifit-quote.png';
  document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);
  toast('Quote card image downloaded.');
 }
 if(c.toBlob) c.toBlob(done,'image/png'); else shareText('“'+q.text+'” — IntelliFit');
}

/* Native bridge callbacks (Android shell calls these) */
function parseMaybeJson(v){ if(typeof v==='string'){ try{return JSON.parse(v);}catch(e){return v;} } return v; }
window.IFNative={
 onHealthData:function(json){
  var d=parseMaybeJson(json)||{}; var dp=S.devicePrefs;
  if(d.available===false){ dp.healthStatus=d.message||'Health Connect needs a later safe integration step in IntelliFit, so it is not active in this version.'; save(); if(route.name==='devices'||route.name==='today') go(route.name); return; }
  dp.lastSync=Date.now(); dp.lastHealthDataAt=Date.now();
  var has=false;
  if(d.steps!=null){ has=true; applySteps(+d.steps,'device'); }
  if(d.sleepHours!=null||d.sleep!=null){ has=true;
   var hrs=+(d.sleepHours!=null?d.sleepHours:d.sleep);
   if(hrs>0){ S.logs.sleep=S.logs.sleep.filter(function(s){return s.date!==todayKey();});
    S.logs.sleep.push({date:todayKey(),hours:round(hrs,2),source:'Measured'}); } }
  if(d.heartRate!=null||d.bpm!=null){ has=true;
   S.logs.heart.push({date:todayKey(),bpm:+(d.heartRate!=null?d.heartRate:d.bpm),source:'Measured'}); }
  if(d.weightKg!=null){ has=true; S.logs.weight.push({date:todayKey(),kg:+d.weightKg,source:'Measured'}); }
  dp.healthHasData=has;
  dp.healthStatus=has?'Connected — data received':'Connected, but no watch data yet';
  save();
  if(route.name==='devices'||route.name==='today') go(route.name);
 },
 onSteps:function(count,source){
  applySteps(+count, source==='phone'?'phone':'device');
  S.devicePrefs.lastSync=Date.now(); save();
  if(route.name==='today'||route.name==='devices') go(route.name);
 },
 onBleDevice:function(json){
  var d=parseMaybeJson(json)||{}; if(!d.address&&!d.name)return;
  d.brand=d.brand||detectBrand(d.name);
  var list=S.devicePrefs.bleDevices||[];
  var found=false;
  list=list.map(function(x){ if(x.address===d.address){found=true;return Object.assign({},x,d);} return x; });
  if(!found)list.push(d);
  S.devicePrefs.bleDevices=list; save();
  var box=$('bleList'); if(box){ box.innerHTML=bleListHTML(); BIND.devices(); bindCommon(); }
 },
 onBleServices:function(json){
  var list=parseMaybeJson(json); if(!Array.isArray(list))return;
  S.devicePrefs.bleServices=list.map(String); save();
  var box=$('bleLive'); if(box) box.innerHTML=bleLiveHTML();
 },
 onBleReading:function(json){
  var d=parseMaybeJson(json)||{}; var dp=S.devicePrefs;
  dp.readings=dp.readings||{};
  if(d.type==='heartRate'){ dp.liveHeart=+d.value; dp.readings.heartRate=+d.value; }
  else if(d.type==='weight'){ dp.readings.weight=d.value; dp.readings.weightUnit=d.unit||'kg'; }
  else if(d.type==='bp'){ dp.readings.bp=d.extra?String(d.value)+' / '+String(d.extra)+' mmHg':String(d.value)+' mmHg'; }
  else if(d.type==='spo2'){ dp.readings.spo2=d.value; }
  else if(d.type==='battery'){ dp.readings.battery=d.value; }
  else if(d.type==='temperature'){ dp.readings.temperature=d.value; dp.readings.temperatureUnit=d.unit||'°C'; }
  else if(d.type==='cycling'){ dp.readings.cycling=String(d.value)+(d.unit?' '+d.unit:''); }
  dp.lastSync=Date.now(); save();
  var box=$('bleLive'); if(box) box.innerHTML=bleLiveHTML();
 },
 onBleHeartRate:function(bpm){
  S.devicePrefs.liveHeart=+bpm; S.devicePrefs.readings=S.devicePrefs.readings||{};
  S.devicePrefs.readings.heartRate=+bpm; S.devicePrefs.lastSync=Date.now(); save();
  var box=$('bleLive'); if(box) box.innerHTML=bleLiveHTML();
 },
 onBleStatus:function(json){
  var d=parseMaybeJson(json); var dp=S.devicePrefs;
  var status=typeof d==='string'?d:(d&&(d.status||d.message))||'';
  if(d&&typeof d==='object'){
   if(d.connected){ var dev=dp.pendingDevice||{name:d.name||'Device',address:d.address||'',brand:d.brand||detectBrand(d.name)};
    dp.connectedDevice=dev; dp.lastDevice=dev; dp.bleStatus='Connected to '+(dev.name||'device')+'. Reading what it shares…'; }
   else if(d.connected===false){ dp.connectedDevice=null; dp.liveHeart=null; dp.bleStatus=status||'Disconnected.'; }
   else if(status) dp.bleStatus=status;
  } else if(status) dp.bleStatus=status;
  save(); if(route.name==='devices') go('devices');
 },
 onWifiDevice:function(json){
  var d=parseMaybeJson(json)||{}; if(!d.name&&!d.host)return;
  var list=S.devicePrefs.wifiDevices||[];
  if(!list.some(function(x){return x.host===d.host&&x.name===d.name;})) list.push(d);
  S.devicePrefs.wifiDevices=list; save();
  var box=$('wifiList'); if(box){ box.innerHTML=wifiListHTML(); BIND.devices(); bindCommon(); }
 },
 onPhoto:function(dataUrl){
  if(obDraft){ obDraft.photo=dataUrl; var img=$('obPhoto'); if(img)img.src=dataUrl; }
 },
 onWifiStatus:function(json){
  var d=parseMaybeJson(json)||{};
  toast(d.message||(d.ok?'Wi-Fi device answered.':'Wi-Fi device did not answer.'));
 },
 onReminderAction:function(json){
  var d=parseMaybeJson(json)||{};
  if(d.action==='logwater'){
   var tk=todayKey(); S.logs.water[tk]=(S.logs.water[tk]||0)+250; save();
   toast('250 ml water logged. Well done.');
   if(route.name==='today'||route.name==='hydration') go(route.name);
  } else if(d.action==='done'){
   toast('Marked done. Well done.');
  }
 },
 onReminderFired:function(id){
  var r=S.reminders.filter(function(x){return x.id===id;})[0];
  toast(r?('Reminder: '+r.title):'Reminder');
  haptic(200);
 }
};
function applySteps(count,source){
 if(!(count>=0))return;
 var pref=S.settings.stepSource; var k=todayKey();
 S.logs.steps=S.logs.steps||{};
 if(pref==='phone'&&source!=='phone')return;
 if(pref==='health'&&source==='phone')return;
 /* Anti-duplication: one source per day, keep the fuller count, never add together. */
 var current=S.logs.steps[k];
 S.logs.steps[k]=current==null?count:Math.max(current,count);
 S.devicePrefs.stepsToday=S.logs.steps[k]; S.devicePrefs.stepsDate=k; S.devicePrefs.stepsSource=source;
}

/* App-shell viewport: track the visible viewport so the iPhone
   keyboard shrinks the shell instead of pushing the page around.
   Header and bottom navigation stay fixed; only #app scrolls. */
function fitViewport(){
 try{
  var vv=window.visualViewport;
  var h=vv?vv.height:window.innerHeight;
  var kb=vv?Math.max(0,window.innerHeight-vv.height-(vv.offsetTop||0)):0;
  document.documentElement.style.setProperty('--vvh',h+'px');
  document.documentElement.style.setProperty('--kb',kb+'px');
 }catch(e){}
}
try{
 fitViewport();
 if(window.visualViewport){ visualViewport.addEventListener('resize',fitViewport); visualViewport.addEventListener('scroll',fitViewport); }
 window.addEventListener('resize',fitViewport);
 window.addEventListener('orientationchange',function(){ setTimeout(fitViewport,120); });
 document.addEventListener('focusin',function(e){
  var t=e.target;
  if(t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)){
   setTimeout(function(){ try{ t.scrollIntoView({block:'center',behavior:'smooth'}); }catch(err){} },320);
  }
 });
}catch(e){}
/* Start */
document.addEventListener('DOMContentLoaded',function(){
 fitViewport();
 initIntro();
 /* Only bridge call at load: tell Android the page is alive so the
    native opening screen can step aside. Everything else deferred. */
 window.__ifReady=true;
 try{ if(hasBridge()) bridge('appReady'); }catch(e){}
 setTimeout(function(){ try{ if(hasBridge()) scheduleAllReminders(); }catch(e){} },1500);
});
