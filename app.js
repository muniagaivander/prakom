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
  const rows=await api('/rest/v1/materi?select=id,isi&id=in.(1,2,3,4,5)')
  pdfSets=rows.find(r=>r.id===5)?.isi||[]
  situations=rows.find(r=>r.id===4)?.isi||[]
  standard=rows.find(r=>r.id===3)?.isi
  bank=rows.find(r=>r.id===1)?.isi
  if(!bank)throw Error('akses')
  chapters=rows.find(r=>r.id===2)?.isi||[]
  historyRows=await api('/rest/v1/hasil?select=waktu,topik,benar,total&order=waktu.desc&limit=10')
  $('logout').hidden=false
  if(pdfSets.length&&new URLSearchParams(location.search).get("latihan")==="pdf")pdfMenu()
  else if(situations.length&&new URLSearchParams(location.search).get("latihan")==="mansoskul")startCases()
  else if(standard&&new URLSearchParams(location.search).get("baca")==="skj4")readStandard();else home()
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
 <p>Simulasi mandiri · 24 soal acak · 30 menit</p><div class="row">${chapters.length?'<button data-do="learn">Belajar Materi →</button>':''}<button data-do="exam">Mulai simulasi →</button></div></section>
 ${pdfSets.length?'<button class="tile standard" data-do="pdf"><small>2 DOKUMEN · 6 PAKET</small><br>Latihan mansoskul dari PDF →<p>135 nomor dengan kunci dan bobot sesuai sumber.</p></button>':''}${standardLink()}${casesLink()}<h2>Latihan per bidang</h2><p>Pilih topik untuk melihat pembahasan setiap kali menjawab.</p>
 <div class="grid">${bank.map((t,i)=>`<button class="tile" data-do="topic" data-i="${i}"><span>${esc(t.name.split(' ')[0])}</span>${esc(t.name.split(' ').slice(1).join(' '))}<br><small>${t.items.length} soal · Mulai →</small></button>`).join('')}</div>
 <article><details><summary>Persiapan portofolio</summary><p>Pilih satu pekerjaan yang pernah kamu tangani. Catat kebutuhan unit, peranmu, keputusan teknis yang kamu ambil, hasil terukur, dan bukti yang dapat diperiksa. Samarkan data sensitif. Cocokkan dokumen dengan pengumuman periode ujimu.</p></details></article>
 <article><h3>Riwayat terbaru</h3>${historyRows.map(h=>`<p>${new Date(h.waktu).toLocaleDateString('id-ID')} · ${esc(h.topik)} · <b>${Number(h.benar)}/${Number(h.total)}</b></p>`).join('')||'Belum ada sesi selesai.'}</article>
 <p>Durasi dan skor hanya untuk latihan. Simulasi dan latihan per bidang memakai satu poin per jawaban tepat. Paket PDF mengikuti bobot sumber.</p>`)
}
function start(pool,name,timed=false){
 clearInterval(timer);finished=false;title=name;pos=0;answers=[]
 items=shuffle(pool).map(q=>({q,opts:shuffle(q.slice(1,-1))}))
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
 if(items[pos].q.points)return pdfShow()
 const {q,opts}=items[pos],a=answers[pos],reveal=!deadline&&a!==undefined
 render(`<section><div class="row"><button class="light" data-do="back">← Beranda</button><b id="time"></b></div>
 <p>${esc(title)} · Soal ${pos+1} dari ${items.length}</p><progress value="${answers.filter(Boolean).length}" max="${items.length}"></progress>
 <h3>${esc(q[0])}</h3>${opts.map((o,i)=>`<button class="option ${reveal&&o===q[1]?'yes':a===o?(reveal?'no':'chosen'):''}" data-do="answer" data-i="${i}" aria-pressed="${o===a}">${'ABCDE'[i]}. &nbsp;${esc(o)}</button>`).join('')}
 ${reveal?`<article><b>${a===q[1]?'Tepat!':'Jawaban yang disarankan · '+esc(q[1])}</b><p>${esc(q.at(-1))}</p></article>`:''}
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
 ${items.map(({q},i)=>`<article><b>${i+1}. ${esc(q[0])}</b><p>Jawabanmu · ${esc(answers[i]||'Kosong')}</p><strong>${answers[i]===q[1]?'✓ Tepat':'Disarankan · '+esc(q[1])}</strong><p>${esc(q.at(-1))}</p></article>`).join('')}`)
 await saveResult(topik,benar,total)
}
async function saveResult(topik,benar,total){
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
 case 'pdf':pdfMenu();break
 case 'pdfStart':pdfStart(pdfSets[i],setNames[i]);break
 case 'pdfFinish':pdfFinish();break
 case 'pdfBack':if(!answers.length||confirm('Tinggalkan latihan ini tanpa menyimpan hasil?'))pdfMenu();break
 case 'pdfRetry':pdfStart(wrong,title.replace(' · ulang','')+' · ulang');break
 case 'cases':startCases();break
 case 'standard':readStandard();break
 case 'learn':library();break
 case 'read':readChapter(i,el.dataset.section);break
 case 'print':window.print();break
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

let chapters=[]
const guideIntro=`<article><h2>Rencana belajar 14 hari</h2>
<p><b>Hari 1–6</b> · Baca satu bab teknis setiap hari. Coba hitung ulang contoh tanpa melihat pembahasan, lalu jawab tiga pertanyaan di akhir bab.</p>
<p><b>Hari 7–8</b> · Pelajari manajerial dan sosial kultural. Tuliskan siapa yang berwenang, siapa yang terdampak, dan bagaimana memastikan masalah selesai.</p>
<p><b>Hari 9–12</b> · Kerjakan latihan dua bidang per hari. Catat alasan jawaban yang salah dan ulangi bagian yang belum dikuasai.</p>
<p><b>Hari 13–14</b> · Coba simulasi berwaktu, periksa kesalahan, lalu jelaskan kembali konsep terlemah dengan kata-katamu sendiri.</p></article>`
const references=`<article><h2>Acuan belajar</h2>
<p>Materi mandiri untuk kenaikan jenjang Ahli Pertama ke Ahli Muda. Contoh, pembagian waktu, dan pembahasan disusun untuk latihan. Ikuti pengumuman periode ujianmu untuk ketentuan resmi.</p>
<ul><li><a href="https://jafung.bps.go.id/ukom/pengumuman/download/20241104_154816.pdf#page=7">Kisi-kisi BPS, bagian D</a> · enam bidang teknis</li>
<li><a href="https://id.scribd.com/document/999640659/20260211-Surat-Pemberitahuan-Ukom-Tahun-2026-KabKota">Salinan pemberitahuan UKom 2026</a> · lampiran Ahli Muda</li>
<li><a href="https://jdih.menpan.go.id/dokumen-hukum/keputusan-menteri-pendayagunaan-aparatur-negara-dan-reformasi-birokrasi-nomor-skj4-tahun-2024-tenta-1827">KepmenPANRB SKJ.4/2024</a> · standar kompetensi Pranata Komputer</li>
<li><a href="https://apps-denpasar.bkn.go.id/kms/law%3Apermenpanrb_38_tahun_2017_lampiran">PermenPANRB 38/2017</a> · kamus kompetensi ASN</li></ul></article>`
function bookText(c,i,offline=false){
 const id='bab'+i
 return `<div class="reader" id="${id}"><section class="hero"><small>BAB ${i+1} · ${i<6?'TEKNIS':'MANSOSKUL'}</small><h1>${esc(c.name)}</h1><p>${esc(c.goal)}</p></section>
 <nav class="toc">${c.sections.map((s,j)=>`<a href="#${id}-${j}">${esc(s.name)}</a>`).join('')}<a href="#${id}-cek">Cek pemahaman</a></nav>
 ${c.sections.map((s,j)=>{
 let html='',code=[]
 function flush(){if(code.length)html+='<pre>'+esc(code.join('\n'))+'</pre>';code=[]}
 for(const p of s.body){
  if(p.startsWith('>'))code.push(p.slice(1))
  else{flush();html+='<p>'+esc(p)+'</p>'}
 }
 flush()
 return `<article id="${id}-${j}"><h2>${esc(s.name)}</h2>${html}<a href="#${id}">↑ Awal bab</a></article>`
 }).join('')}
 <article id="${id}-cek"><h2>Cek pemahaman</h2><p>Jawab dahulu, kemudian buka pembahasannya.</p>
 ${c.checks.map(([q,a],j)=>`<div class="review"><b>${j+1}. ${esc(q)}</b><details ${offline?'open':''}><summary>Lihat pembahasan</summary><p>${esc(a)}</p></details></div>`).join('')}</article></div>`
}
function library(){
 render(`<button class="light" data-do="home">← Beranda</button>
 ${standardLink()}<h1>Belajar Materi</h1><p>8 bab · 43 subbab · 24 pertanyaan untuk cek pemahaman</p>
 <label>Cari di semua bab<input id="find" type="search" placeholder="Contoh kata kunci — subnet, SQL, integritas"></label>
 <div id="found" aria-live="polite"></div>
 <div id="shelf" class="grid">${chapters.map((c,i)=>`<button class="tile" data-do="read" data-i="${i}"><small>BAB ${i+1} · ${c.sections.length} SUBBAB</small><br>${esc(c.name)}<p>${esc(c.goal)}</p></button>`).join('')}</div>
 ${guideIntro}${references}`)
 $('find').oninput=e=>{
  const term=e.target.value.toLowerCase().trim()
  $('shelf').hidden=!!term
  $('found').innerHTML=term?chapters.flatMap((c,i)=>c.sections.map((s,j)=>
    [c.name,s.name,...s.body].join(' ').toLowerCase().includes(term)?
    `<button class="option" data-do="read" data-i="${i}" data-section="${j}">${esc(c.name)} · ${esc(s.name)}</button>`:'')).join('')||'<p>Tidak ditemukan. Coba kata kunci lain.</p>':''
 }
}
function readChapter(i,j){
 render(`<div class="row tools"><button data-do="learn" class="light">← Semua bab</button><button data-do="print" class="light">Cetak bab</button><button data-do="topic" data-i="${i}">Latihan bab ini →</button></div>
 ${bookText(chapters[i],i)}
 <div class="row"><button class="light" data-do="learn">Semua bab</button>
 ${i+1<chapters.length?`<button class="light" data-do="read" data-i="${i+1}">Bab berikutnya →</button>`:''}
 <button data-do="topic" data-i="${i}">Latihan ${bank[i].items.length} soal →</button></div>`)
 if(j!==undefined)$('bab'+i+'-'+j).scrollIntoView()
}
let closed=[]
window.addEventListener('beforeprint',()=>{closed=[...document.querySelectorAll('.review details:not([open])')];closed.forEach(el=>el.open=true)})
window.addEventListener('afterprint',()=>closed.forEach(el=>el.open=false))

let standard
function standardLink(){
 return standard?`<button class="tile standard" data-do="standard"><small>BACAAN · KEPMENPANRB SKJ.4/2024</small><br>Mansoskul Ahli Muda · Level 3 →<p>9 kompetensi, 27 indikator perilaku, dan contoh pekerjaan Prakom.</p></button>`:''
}
function readStandard(){
 const {intro,parts}=standard
 render(`<div class="row tools"><button class="light" data-do="home">← Beranda</button><button data-do="print">Cetak bacaan</button></div>
 <div class="reader" id="skj">
 <section class="hero"><small>KEPMENPANRB SKJ.4 TAHUN 2024</small><h1>Mansoskul Ahli Muda</h1><p>Standar Kompetensi Jabatan Fungsional Pranata Komputer</p><b>Level 3 · 8 manajerial + 1 sosial kultural</b></section>
 <article><h2>Apa arti Level 3?</h2>${intro.map(p=>`<p>${esc(p)}</p>`).join('')}<p><b>Catatan pembaca.</b> Indikator di bawah diringkas dengan bahasa sendiri. Contoh dan penjelasannya disusun untuk belajar mandiri. Nomor halaman mengikuti halaman tercetak pada lampiran.</p></article>
 <nav class="toc" id="daftar-skj" aria-label="Daftar isi mansoskul"><b>Daftar isi</b>${parts.map(([name],i)=>`<a href="#skj-${i}">${i+1}. ${esc(name)}</a>`).join('')}<a href="#acuan-skj">Sumber dokumen</a></nav>
 ${parts.map(([name,page,focus,indicators,example,note],i)=>`<article id="skj-${i}"><small>${i<8?'MANAJERIAL':'SOSIAL KULTURAL'} · LEVEL 3 · HLM. ${esc(page)}</small><h2>${i+1}. ${esc(name)}</h2>
 <p><b>${esc(focus)}</b></p>
 <h3>Ringkasan indikator</h3>${indicators.map((p,j)=>`<p class="indicator"><b>3.${j+1}</b><span>${esc(p)}</span></p>`).join('')}
 <aside><h3>Contoh kerja Prakom</h3>${esc(example)}</aside><p>${esc(note)}</p><a href="#daftar-skj">↑ Daftar isi</a></article>`).join('')}
 <article id="acuan-skj"><h2>Sumber dokumen</h2><p>Keputusan Menteri PANRB Nomor SKJ.4 Tahun 2024 tentang Standar Kompetensi Jabatan Fungsional Pranata Komputer. Lihat lampiran Ahli Muda, bagian II.A dan II.B, halaman 33–36.</p><p><a target="_blank" rel="noopener noreferrer" href="https://jdih.menpan.go.id/dokumen-hukum/keputusan-menteri-pendayagunaan-aparatur-negara-dan-reformasi-birokrasi-nomor-skj4-tahun-2024-tenta-1827">JDIH Kementerian PANRB</a> · <a target="_blank" rel="noopener noreferrer" href="https://id.scribd.com/document/741851766/2024kepmenpanrbskj004-PRANATA-KOMPUTER-240529-165822">Salinan lampiran di Scribd</a></p></article>
 <button class="light" data-do="home">← Beranda</button></div>`)
}
let situations=[]
function startCases(){
 start(situations,'Mansoskul · Level 3')
}
function casesLink(){
 return situations.length?`<article><small>LATIHAN MANSOSKUL · LEVEL 3</small><h2>Pilih tindakan yang paling tepat</h2><p>${situations.length} kasus kerja Prakom dengan lima pilihan. Setelah menjawab, baca alasan dan indikator perilaku yang terkait.</p><button data-do="cases">Mulai latihan mansoskul →</button><p><small>Contoh mandiri terinspirasi tema <a href="https://online.fliphtml5.com/mxfxy/bgzu/" target="_blank" rel="noopener noreferrer">buku latihan PPPK</a>. Penilaian latihan ini tidak mewakili skor resmi UKom.</small></p></article>`:''
}
let pdfSets=[],pdfOrder=false
const setNames=['PDF 1 · Quizizz','PDF 2 · Paket 1','PDF 2 · Paket 2','PDF 2 · Paket 3','PDF 2 · Paket 4','PDF 2 · Paket 5']
const letter=i=>'ABCDE'[i]
const maximum=q=>Math.max(...q.points)
const earned=(q,a)=>q.points[a]??0
const sumMax=pool=>pool.reduce((s,q)=>s+maximum(q),0)
function pdfMenu(){
 deadline=0
 render(`<button data-do="home" class="light">← Beranda</button>
 <section class="hero pdfintro"><small>KOLEKSI PRIBADI · 135 NOMOR</small><h1>Latihan mansoskul dari PDF</h1>
 <p>Pilih satu paket. Setiap jawaban langsung menampilkan kunci atau bobot menurut sumber.</p></section>
 <article><label class="arrange"><input type="checkbox" id="mix" ${pdfOrder?'checked':''}> Acak soal dan pilihan jawaban</label>
 <p>Jika dinonaktifkan, urutan mengikuti PDF. Nomor yang berulang tetap disertakan. Jawaban kosong bernilai nol.</p>
 <small>83 soal berkunci tunggal · 52 soal berbobot · 40 pembahasan sumber</small></article>
 ${pdfSets.map((pool,i)=>`${i===0?'<h2>PDF 1 · mansoskulmuda</h2><p>Transkripsi lembar Quizizz dengan perapian ejaan dan redaksi. Kunci ada di halaman 21.</p>':i===1?'<h2>PDF 2 · Contoh Soal Uji Kompetensi Manajerial dan Sosial Kultural</h2><div class="grid">':''}
 <button class="tile pack" data-do="pdfStart" data-i="${i}"><small>HLM. ${pool[0].page}–${pool.at(-1).page} · ${pool.length} SOAL</small><br>${esc(setNames[i])} →
 <p>${['Kunci tunggal','Kunci dan pembahasan','Kunci tunggal','Bobot 1–4 dan pembahasan','Bobot 1–4 atau 1–5 dan pembahasan','Bobot 1–5'][i]} · Maks. ${sumMax(pool)} poin</p></button>`).join('')}</div>
 <article><b>Tentang nilai</b><p>Untuk soal tanpa bobot, kunci diberi 1 poin dan pilihan lain 0. Untuk soal berbobot, setiap pilihan memperoleh poin yang tercetak, termasuk nilai yang sama. PDF 2 paket 3 nomor 6 memberi A dan B masing-masing 3 poin.</p><p>Kunci mengikuti dokumen latihan dan mungkin perlu ditinjau jika aturan atau konteks berubah. Skor ini hanya untuk belajar mandiri.</p></article>`)
 $('mix').onchange=e=>pdfOrder=e.target.checked
}
function pdfStart(pool,name){
 clearInterval(timer);finished=false;deadline=0;title=name;pos=0;answers=[]
 items=(pdfOrder?shuffle(pool):pool).map(q=>{
  const indexes=q.opts.map((_,i)=>i)
  return {q,opts:pdfOrder?shuffle(indexes):indexes}
 })
 show()
}
function pdfExplanation({q,opts},a){
 const best=q.points.indexOf(maximum(q)),chosen=a!==undefined
 const label=k=>letter(opts.indexOf(k))+(pdfOrder?' (PDF '+letter(k)+')':'')
 return `<div class="feedback"><strong>${chosen?earned(q,a)===maximum(q)?'Poin penuh':'Poin pilihanmu':'Belum dijawab'} · ${earned(q,a)}/${maximum(q)}</strong>
 <p>${maximum(q)===1?'Kunci':'Pilihan bernilai tertinggi'} menurut PDF · ${label(best)}. ${esc(q.opts[best])}</p>
 ${maximum(q)>1?`<p>Bobot asli PDF · ${q.points.map((v,i)=>letter(i)+' = '+v).join(' · ')}</p>`:''}
 ${q.why?`<b>Pembahasan sumber</b><p>${esc(q.why)}</p>`:'<small>PDF tidak menyertakan pembahasan untuk soal ini.</small>'}</div>`
}
function pdfShow(){
 const item=items[pos],{q,opts}=item,a=answers[pos],done=a!==undefined
 const count=answers.filter(x=>x!==undefined).length
 render(`<section><div class="row"><button class="light" data-do="pdfBack">← Paket PDF</button><b>${count}/${items.length} dijawab</b></div>
 <p>${esc(title)} · Soal ${pos+1} dari ${items.length}</p>
 <small>PDF NO. ${q.n} · HLM. ${q.page} · MAKS. ${maximum(q)} POIN</small>
 <progress value="${count}" max="${items.length}"></progress><h3>${esc(q.stem)}</h3>
 ${opts.map((k,i)=>`<button class="option ${done&&q.points[k]===maximum(q)?'yes':a===k?'chosen':''}" data-do="answer" data-i="${i}" aria-pressed="${k===a}">${letter(i)}. ${esc(q.opts[k])}${done?`<br><small>${k===a?'✓ Pilihanmu · ':''}PDF ${letter(k)} · ${q.points[k]} poin</small>`:''}</button>`).join('')}
 ${done?pdfExplanation(item,a):''}
 <div class="row">${pos?'<button class="light" data-do="prev">Sebelumnya</button>':''}
 <button data-do="${pos===items.length-1?'pdfFinish':'next'}">${pos===items.length-1?'Lihat hasil':'Berikutnya →'}</button></div>
 <div class="pdfnav">${items.map((_,i)=>`<button class="${pos===i?'chosen':answers[i]!==undefined?'yes':'light'}" data-i="${i}" data-do="jump">${i+1}</button>`).join('')}</div></section>`)
}
async function pdfFinish(){
 if(finished)return
 const blank=items.filter((x,i)=>answers[i]===undefined).length
 if(blank&&!confirm(blank+' soal belum dijawab. Selesaikan sekarang?'))return
 finished=true
 const total=sumMax(items.map(x=>x.q)),benar=items.reduce((s,{q},i)=>s+earned(q,answers[i]),0)
 wrong=items.filter(({q},i)=>earned(q,answers[i])<maximum(q)).map(x=>x.q)
 render(`<section class="hero"><small>${esc(title)}</small><h1>${benar} / ${total} poin</h1>
 <p>${items.length-wrong.length} poin penuh · ${wrong.length-blank} di bawah maksimum · ${blank} kosong</p><p id="save">Menyimpan hasil…</p>
 <div class="row"><button data-do="pdf">Paket PDF</button><button data-do="home">Beranda</button>${wrong.length?'<button data-do="pdfRetry">Ulangi yang belum maksimal</button>':''}</div></section>
 ${items.map((item,i)=>`<article><small>NO. ${item.q.n} · HLM. ${item.q.page}</small><h3>${esc(item.q.stem)}</h3><p>Pilihanmu · ${esc(item.q.opts[answers[i]]??'Kosong')}</p>${pdfExplanation(item,answers[i])}</article>`).join('')}`)
 await saveResult(title+' · poin',benar,total)
}
