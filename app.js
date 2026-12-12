'use strict'
const base='https://cmscncbbwzqxmcohlcfd.supabase.co'
const apikey='sb_publishable_OnSSUkto0zW0B8_YFkGtCQ__0K4XDFY'
const $=id=>document.getElementById(id), app=$('app')
let token,refresh,bank,historyRows=[],items,answers,pos,deadline,timer,title,wrong=[],finished=false
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
async function api(path,data,retry=true){
 const headers={apikey,'Content-Type':'application/json'}
 if(token&&!path.startsWith('/auth/v1/token'))headers.Authorization='Bearer '+token
 const res=await fetch(base+path,{headers,method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(16000)})
 if(res.status===401&&refresh&&retry&&!path.startsWith('/auth/')){
  session(await api('/auth/v1/token?grant_type=refresh_token',{refresh_token:refresh},false))
  return api(path,data,false)
 }
 if(!res.ok)throw Error(String(res.status))
 const raw=await res.text()
 return raw?JSON.parse(raw):null
}
function session(s){token=s.access_token;refresh=s.refresh_token}
$('logout').onclick=async()=>{clearInterval(timer);app.textContent='Menutup sesi…';try{await api('/auth/v1/logout?scope=local',{})}finally{location.reload()}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
$('login').onsubmit=async e=>{
 e.preventDefault()
 $('submit').disabled=true
 $('error').textContent='Memeriksa akun…'
 try{
  session(await api('/auth/v1/token?grant_type=password',{email:$('user').value.toLowerCase().trim()+'@prakom.invalid',password:$('pass').value}))
  $('pass').value=''
  const rows=await api('/rest/v1/materi?select=isi&id=eq.1')
  if(!rows.length)throw Error('akses')
  bank=rows[0].isi
  historyRows=await api('/rest/v1/hasil?select=waktu,topik,benar,total&order=waktu.desc&limit=10')
  $('logout').hidden=false
  home()
 }catch(err){
  $('error').textContent=err.message==='400'&&!token?'Username atau kata sandi tidak sesuai.':err.message==='429'?'Terlalu banyak percobaan. Coba lagi nanti.':'Tidak dapat memuat latihan. Periksa jaringan atau akses akun.'
  token=refresh=null
  $('submit').disabled=false
 }
}
$('submit').disabled=false
function shuffle(arr){
 const a=[...arr]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function render(html){app.innerHTML=html;window.scrollTo(0,0)}
function home(){
 clearInterval(timer)
 render(`<section class="hero"><small>AHLI PERTAMA → AHLI MUDA</small><h1>Siap latihan hari ini?</h1>
 <p>Simulasi mandiri · 24 soal acak · 30 menit</p><button data-do="exam">Mulai simulasi →</button></section>
 <h2>Latihan per bidang</h2><p>Pilih topik untuk melihat pembahasan setiap kali menjawab.</p>
 <div class="grid">${bank.map((t,i)=>`<button class="tile" data-do="topic" data-i="${i}"><span>${esc(t.name.split(' ')[0])}</span>${esc(t.name.split(' ').slice(1).join(' '))}<br><small>${t.items.length} soal · Mulai →</small></button>`).join('')}</div>
 <article><details><summary>Persiapan portofolio</summary><p>Pilih satu pekerjaan yang pernah kamu tangani. Catat kebutuhan unit, peranmu, keputusan teknis yang kamu ambil, hasil terukur, dan bukti yang dapat diperiksa. Samarkan data sensitif. Cocokkan dokumen dengan pengumuman periode ujimu.</p></details></article>
 <article><h3>Riwayat terbaru</h3>${historyRows.map(h=>`<p>${new Date(h.waktu).toLocaleDateString('id-ID')} · ${esc(h.topik)} · <b>${Number(h.benar)}/${Number(h.total)}</b></p>`).join('')||'Belum ada sesi selesai.'}</article>
 <p>Durasi dan skor hanya untuk latihan. Setiap jawaban tepat bernilai satu, termasuk untuk pilihan tindakan yang disarankan dalam mansoskul.</p>`)
}
function start(pool,name,timed=false){
 clearInterval(timer);finished=false;title=name;pos=0;answers=[]
 items=shuffle(pool).map(q=>({q,opts:shuffle(q.slice(1,5))}))
 deadline=timed?Date.now()+1800000:0
 show()
 if(timed){timer=setInterval(tick,500);tick()}
}
function tick(){
 const sec=Math.ceil((deadline-Date.now())/1000)
 if(sec<=0)return finish()
 if($('time'))$('time').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
}
function show(){
 const {q,opts}=items[pos],a=answers[pos],reveal=!deadline&&a!==undefined
 render(`<section><div class="row"><button class="light" data-do="back">← Beranda</button><b id="time"></b></div>
 <p>${esc(title)} · Soal ${pos+1} dari ${items.length}</p><progress value="${answers.filter(Boolean).length}" max="${items.length}"></progress>
 <h3>${esc(q[0])}</h3>${opts.map((o,i)=>`<button class="option ${reveal&&o===q[1]?'yes':a===o?(reveal?'no':'chosen'):''}" data-do="answer" data-i="${i}" aria-pressed="${o===a}">${'ABCD'[i]}. &nbsp;${esc(o)}</button>`).join('')}
 ${reveal?`<article><b>${a===q[1]?'Tepat!':'Jawaban yang disarankan · '+esc(q[1])}</b><p>${esc(q[5])}</p></article>`:''}
 <div class="row">${pos?'<button class="light" data-do="prev">Sebelumnya</button>':''}<button data-do="${pos===items.length-1?'finish':'next'}">${pos===items.length-1?'Lihat hasil':'Berikutnya →'}</button></div>
 <div class="row">${items.map((_,i)=>`<button data-do="jump" data-i="${i}" class="${pos===i?'chosen':answers[i]?'yes':'light'}">${i+1}</button>`).join('')}</div></section>`)
 if(deadline)tick()
}
async function finish(){
 if(finished)return
 finished=true;clearInterval(timer)
 wrong=items.filter(({q},i)=>answers[i]!==q[1]).map(x=>x.q)
 const total=items.length,benar=total-wrong.length,topik=title
 render(`<section class="hero"><small>${deadline&&Date.now()>=deadline?'WAKTU HABIS':'HASIL LATIHAN'}</small><h1>${benar} dari ${total} tepat</h1><p id="save">Menyimpan hasil…</p><div class="row"><button data-do="home">Beranda</button>${wrong.length?'<button data-do="retry">Ulangi yang salah atau kosong</button>':''}</div></section>
 ${items.map(({q},i)=>`<article><b>${i+1}. ${esc(q[0])}</b><p>Jawabanmu · ${esc(answers[i]||'Kosong')}</p><strong>${answers[i]===q[1]?'✓ Tepat':'Disarankan · '+esc(q[1])}</strong><p>${esc(q[5])}</p></article>`).join('')}`)
 const msg=$('save')
 try{
  await api('/rest/v1/hasil',{topik,benar,total})
  historyRows=[{waktu:new Date(),topik,benar,total},...historyRows].slice(0,10)
  msg.textContent='Hasil tersimpan di Supabase.'
 }catch{msg.textContent='Hasil belum tersimpan. Periksa koneksi atau login ulang.'}
}
app.addEventListener('click',e=>{
 const el=e.target.closest('[data-do]');if(!el)return
 const i=Number(el.dataset.i)
 if(!finished&&deadline&&Date.now()>=deadline){finish();return}
 switch(el.dataset.do){
 case 'topic':start(bank[i].items,bank[i].name);break
 case 'exam':start(bank.flatMap(t=>shuffle(t.items).slice(0,3)),'Simulasi',true);break
 case 'retry':start(wrong,'Latihan ulang');break
 case 'answer':if(deadline||answers[pos]===undefined){answers[pos]=items[pos].opts[i];show()}break
 case 'jump':pos=i;show();break
 case 'prev':pos--;show();break
 case 'next':pos++;show();break
 case 'finish':if(answers.filter(Boolean).length===items.length||confirm('Masih ada soal kosong. Selesaikan sesi?'))finish();break
 case 'back':if(!confirm('Kembali dan tinggalkan sesi ini?'))break
 case 'home':deadline=0;home();break
 }
})
