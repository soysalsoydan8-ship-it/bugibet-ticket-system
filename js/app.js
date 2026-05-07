const API_URL = "https://script.google.com/macros/s/AKfycbwB7mFeCPFQZIIKcfvjSrDeJ841X_UmP74wJfKoAGc-FwA-MoTLnXRC2w_nILBN273BEA/exec";
const API_TOKEN = "BUGI_SECRET_2026";
const ROLES = { owner:"owner123", admin:"admin123", viewer:"view123" };
const DEFAULT_PRIZES = [{name:"Büyük Ödül", amount:100000, count:1},{name:"VIP Ödül", amount:50000, count:2},{name:"Premium Ödül", amount:20000, count:5},{name:"Lucky Ticket", amount:10000, count:10},{name:"Bonus Kazanan", amount:5000, count:20}];
let prizes = JSON.parse(localStorage.getItem("prize_settings_v3") || "null") || DEFAULT_PRIZES;
let db = {participants:[],tickets:[],winners:[]};
let role = sessionStorage.getItem("panel_role") || "";
let logs = JSON.parse(localStorage.getItem("admin_logs_v3") || "[]");
let history = JSON.parse(localStorage.getItem("draw_history_v3") || "[]");
function showLoading(){document.getElementById('loading').classList.remove('hidden')} function hideLoading(){document.getElementById('loading').classList.add('hidden')}
function addLog(text){logs.unshift({time:new Date().toLocaleString('tr-TR'),text,role});logs=logs.slice(0,200);localStorage.setItem('admin_logs_v3',JSON.stringify(logs));renderLogs()}
function canEdit(){return role==='owner'||role==='admin'} function canOwner(){return role==='owner'}
function applyRoleUI(){document.getElementById('rolePill').innerText=role.toUpperCase();document.querySelectorAll('.admin-only').forEach(e=>e.classList.toggle('hidden',!canEdit()));document.querySelectorAll('.owner-only').forEach(e=>e.classList.toggle('hidden',!canOwner()))}
async function api(action,payload={}){showLoading();try{const res=await fetch(API_URL,{method:'POST',body:JSON.stringify({action,token: API_TOKENpayload})});const data=await res.json();if(!data.ok){showNotify('Hata: '+(data.error||'Bilinmeyen hata'));throw new Error(data.error||'API Error')}return data}finally{hideLoading()}}
async function refreshData(){const data=await api('getData');db.participants=data.participants||[];db.tickets=data.tickets||[];db.winners=data.winners||[];render()}
function login(){const pass=document.getElementById('passwordInput').value;let found=Object.entries(ROLES).find(([r,p])=>p===pass);if(found){role=found[0];sessionStorage.setItem('panel_role',role);sessionStorage.setItem('admin_logged','1');document.getElementById('loginScreen').classList.add('hidden');document.getElementById('app').classList.remove('hidden');applyRoleUI();addLog('Panele giriş yaptı');refreshData()}else{document.getElementById('loginError').innerText='Şifre yanlış kanka.'}}


function showNotify(text){

  const box=document.getElementById('notifyBox');
  const card=document.getElementById('notifyText');

  card.innerText=text;

  box.classList.remove('hidden');

  clearTimeout(window.notifyTimer);

  window.notifyTimer=setTimeout(()=>{
    box.classList.add('hidden');
  },2600);
}

function comingSoon(name){
  showNotify(name + ' bölümü çok yakında aktif olacak.');
}

function logout(){addLog('Panelden çıkış yaptı');sessionStorage.clear();location.reload()}
function openTab(id,btn){document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));document.getElementById(id).classList.add('active');btn.classList.add('active');render()}
function money(n){return Number(n||0).toLocaleString('tr-TR')+'₺'}
async function addParticipant(){if(!canEdit())return showNotify('Bu işlem için admin yetkisi lazım.');const username=document.getElementById('username').value.trim();const deposit=Number(document.getElementById('deposit').value);const note=document.getElementById('note').value.trim();if(!username)return showNotify('Kullanıcı adı gir.');if(!deposit||deposit<1000)return showNotify('Minimum yatırım 1000₺ olmalı.');const data=await api('addParticipant',{username,deposit,note});db.participants=data.participants||[];db.tickets=data.tickets||[];db.winners=data.winners||[];document.getElementById('username').value='';document.getElementById('deposit').value='';document.getElementById('note').value='';addLog(username+' katılımcı olarak eklendi');render()}
async function approveParticipant(id){if(!canEdit())return;const p=db.participants.find(x=>x.id===id);const data=await api('approveParticipant',{id});db.participants=data.participants||[];db.tickets=data.tickets||[];db.winners=data.winners||[];addLog((p?.username||id)+' onaylandı');render()}
async function rejectParticipant(id){if(!canEdit())return;const p=db.participants.find(x=>x.id===id);const data=await api('rejectParticipant',{id});db.participants=data.participants||[];db.tickets=data.tickets||[];db.winners=data.winners||[];addLog((p?.username||id)+' reddedildi');render()}
async function deleteParticipant(id){if(!canEdit())return;const p=db.participants.find(x=>x.id===id);const data=await api('deleteParticipant',{id});db.participants=data.participants||[];db.tickets=data.tickets||[];db.winners=data.winners||[];addLog((p?.username||id)+' silindi');render()}
async function bulkApprovePending(){if(!canEdit())return;const pending=db.participants.filter(p=>p.status==='pending');if(!pending.length)return showNotify('Bekleyen yok.');for(const p of pending)await api('approveParticipant',{id:p.id});addLog(pending.length+' katılımcı toplu onaylandı');await refreshData()}
async function clearAllParticipants(){if(!canEdit())return showNotify('Bu işlem için admin yetkisi lazım.');for(const p of db.participants)await api('deleteParticipant',{id:p.id});addLog('Tüm katılımcılar silindi');await refreshData()}
function render(){applyRoleUI();renderStats();renderParticipants();renderTickets();renderPrizes();renderPrizeEditor();renderWinners();renderPublicResults();renderLogs();renderHistory()}
function renderStats(){const totalDeposit=db.participants.filter(p=>p.status==='approved').reduce((a,b)=>a+Number(b.deposit||0),0);statUsers.innerText=db.participants.length;statDeposit.innerText=money(totalDeposit);statTickets.innerText=db.tickets.length;statPending.innerText=db.participants.filter(p=>p.status==='pending').length}
function renderParticipants(){const tbody=document.getElementById('participantsTable');tbody.innerHTML='';const q=(participantSearch?.value||'').toLowerCase();const sf=statusFilter?.value||'all';db.participants.filter(p=>(sf==='all'||p.status===sf)&&JSON.stringify(p).toLowerCase().includes(q)).slice().reverse().forEach(p=>{const cls=p.status==='approved'?'approved':p.status==='rejected'?'rejected':'pending';const tr=document.createElement('tr');tr.innerHTML=`<td>${p.createdAt||'-'}</td><td><b>${p.username||'-'}</b></td><td>${money(p.deposit)}</td><td>${p.ticketCount||0}</td><td><span class="status ${cls}">${p.status}</span></td><td>${p.note||'-'}</td><td><button class="secondary" onclick="openDetail('${p.id}')">Detay</button> ${p.status==='pending'&&canEdit()?`<button class="good" onclick="approveParticipant('${p.id}')">Onayla</button> <button class="danger" onclick="rejectParticipant('${p.id}')">Reddet</button>`:''} ${canEdit()?`<button class="secondary" onclick="deleteParticipant('${p.id}')">Sil</button>`:''}</td>`;tbody.appendChild(tr)})}
function renderTickets(){const tbody=document.getElementById('ticketsTable');tbody.innerHTML='';const q=(ticketSearch?.value||'').toLowerCase();db.tickets.filter(t=>JSON.stringify(t).toLowerCase().includes(q)).slice().reverse().forEach(t=>{const tr=document.createElement('tr');tr.innerHTML=`<td><span class="ticket">${t.id}</span></td><td>${t.username}</td><td>${money(t.deposit)}</td><td>${t.createdAt}</td>`;tbody.appendChild(tr)})}
function renderPrizes(){const box=document.getElementById('prizeList');box.innerHTML='';prizes.forEach(p=>{const div=document.createElement('div');div.className='prize-row';div.innerHTML=`<div class="card" style="padding:16px"><b>${p.name}</b></div><div class="card" style="padding:16px">${p.count} kişi</div><div class="card" style="padding:16px">${money(p.amount)}</div><div class="card" style="padding:16px">${money(p.amount*p.count)}</div><div></div>`;box.appendChild(div)})}
function renderPrizeEditor(){const box=document.getElementById('prizeEditor');if(!box)return;box.innerHTML='';prizes.forEach((p,i)=>{const div=document.createElement('div');div.className='prize-row';div.innerHTML=`<input value="${p.name}" onchange="prizes[${i}].name=this.value"><input type="number" value="${p.count}" onchange="prizes[${i}].count=Number(this.value)"><input type="number" value="${p.amount}" onchange="prizes[${i}].amount=Number(this.value)"><div class="card" style="padding:14px">${money(p.amount*p.count)}</div><button class="danger" onclick="removePrizeRow(${i})">Sil</button>`;box.appendChild(div)})}
function savePrizeSettings(){localStorage.setItem('prize_settings_v3',JSON.stringify(prizes));addLog('Ödül ayarları güncellendi');render()}function addPrizeRow(){prizes.push({name:'Yeni Ödül',amount:1000,count:1});renderPrizeEditor()}function removePrizeRow(i){prizes.splice(i,1);renderPrizeEditor()}function resetPrizes(){prizes=JSON.parse(JSON.stringify(DEFAULT_PRIZES));savePrizeSettings()}
function wait(ms){return new Promise(r=>setTimeout(r,ms))}function showDrawModal(){drawModal.classList.remove('hidden')}function hideDrawModal(){drawModal.classList.add('hidden')}async function animateWinner(prize,ticket){drawPrize.innerText=`${prize.name} - ${money(prize.amount)}`;drawUser.innerText='Kazanan aranıyor...';for(let i=0;i<28;i++){const rt=db.tickets[Math.floor(Math.random()*db.tickets.length)];drawTicket.innerText=rt.id;await wait(55)}drawTicket.innerText=ticket.id;drawUser.innerText=`Kazanan: ${ticket.username}`;drawTicket.classList.add('win-pulse');makeConfetti();await wait(1150);drawTicket.classList.remove('win-pulse')}
async function runDraw(){
  if(!canEdit())return;
  if(db.tickets.length===0)return showNotify('Hiç bilet yok.');

  const totalNeeded=prizes.reduce((a,b)=>a+Number(b.count||0),0);

  const uniqueTicketOwners=new Set(
    db.tickets.map(t=>String(t.participantId||t.username||'').trim()).filter(Boolean)
  );

  if(uniqueTicketOwners.size<totalNeeded){
    return showNotify('Kazanan sayısından az benzersiz kullanıcı var. Her kullanıcı sadece 1 ödül kazanabileceği için daha fazla farklı katılımcı lazım.');
  }

  

  showDrawModal();

  let pool=[...db.tickets];
  const winners=[];
  const awardedUsers=new Set();

  const getUserKey=(ticket)=>String(ticket.participantId||ticket.username||'').trim();

  const removeUserFromPool=(ticket)=>{
    const key=getUserKey(ticket);
    awardedUsers.add(key);
    pool=pool.filter(t=>getUserKey(t)!==key);
  };

  const approvedParticipants=db.participants
    .filter(p=>p.status==='approved')
    .sort((a,b)=>Number(b.deposit||0)-Number(a.deposit||0));

  const topUser=approvedParticipants[0]||null;
  let bigPrizeAssigned=false;

  for(const prize of prizes){
    for(let i=0;i<Number(prize.count||0);i++){
      let ticket=null;

      if(prize.name==='Büyük Ödül'&&!bigPrizeAssigned&&topUser){
        const topKey=String(topUser.id||topUser.username||'').trim();
        const topTickets=pool.filter(t=>
          String(t.participantId||'').trim()===topKey ||
          String(t.username||'').trim()===String(topUser.username||'').trim()
        );

        if(topTickets.length){
          const selectedTopIndex=Math.floor(Math.random()*topTickets.length);
          ticket=topTickets[selectedTopIndex];
          bigPrizeAssigned=true;
        }
      }

      if(!ticket){
        if(pool.length===0){
          hideDrawModal();
          return showNotify('Uygun kullanıcı kalmadı. Her kullanıcı sadece 1 ödül kazanabilir.');
        }
        const index=Math.floor(Math.random()*pool.length);
        ticket=pool[index];
      }

      removeUserFromPool(ticket);

      await animateWinner(prize,ticket);

      winners.push({
        prize:prize.name,
        amount:prize.amount,
        ticket:ticket.id,
        username:ticket.username
      });
    }
  }

  const data=await api('saveWinners',{winners});
  db.participants=data.participants||[];
  db.tickets=data.tickets||[];
  db.winners=data.winners||[];

  history.unshift({time:new Date().toLocaleString('tr-TR'),ticketCount:db.tickets.length,winners});
  localStorage.setItem('draw_history_v3',JSON.stringify(history.slice(0,30)));

  addLog('Çekiliş başlatıldı ve tamamlandı');
  render();

  drawPrize.innerText='Çekiliş tamamlandı!';
  drawTicket.innerText='•';
  drawUser.innerText='Kazananlar listeye eklendi.';

  await wait(1800);
  hideDrawModal();
}

function makeConfetti(){for(let i=0;i<50;i++){const c=document.createElement('div');c.className='confetti';c.style.left=Math.random()*100+'vw';c.style.background=['#f8c14a','#8b2cff','#ff3b6b','#38e27d'][Math.floor(Math.random()*4)];c.style.animationDelay=Math.random()*0.5+'s';document.body.appendChild(c);setTimeout(()=>c.remove(),3200)}}
function renderWinners(){winnersTable.innerHTML='';winnerCards.innerHTML='';db.winners.forEach(w=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${w.prize}</td><td>${money(w.amount)}</td><td><span class="ticket">${w.ticket}</span></td><td><b>${w.username}</b></td>`;winnersTable.appendChild(tr);const card=document.createElement('div');card.className='winner-card';card.innerHTML=`<h3>${w.prize}</h3><p><b>${money(w.amount)}</b></p><p><span class="ticket">${w.ticket}</span></p><p>Kazanan: <b>${w.username}</b></p>`;winnerCards.appendChild(card)})}
async function clearWinners(){if(!canEdit())return;const data=await api('clearWinners');db.participants=data.participants||[];db.tickets=data.tickets||[];db.winners=data.winners||[];addLog('Kazananlar temizlendi');render()}
function openDetail(id){const p=db.participants.find(x=>x.id===id);const ts=db.tickets.filter(t=>t.participantId===id);detailContent.innerHTML=`<h2>${p.username}</h2><p>Durum: <span class="status ${p.status}">${p.status}</span></p><p>Yatırım: <b>${money(p.deposit)}</b></p><p>Bilet: <b>${p.ticketCount||0}</b></p><p>Not: ${p.note||'-'}</p><br><h3>Biletleri</h3><div>${ts.map(t=>`<span class="ticket">${t.id}</span>`).join('')||'Henüz bilet yok'}</div>`;detailModal.classList.remove('hidden')}function closeDetail(){detailModal.classList.add('hidden')}
function verifyTicket(){const q=verifyInput.value.trim().toLowerCase();if(!q)return;const t=db.tickets.find(x=>String(x.id).toLowerCase()===q)||db.tickets.find(x=>String(x.username).toLowerCase().includes(q));if(!t){verifyResult.innerHTML='Bilet bulunamadı.';return}const win=db.winners.find(w=>w.ticket===t.id);verifyResult.innerHTML=`<h2>Ticket Geçerli</h2><p><span class="ticket">${t.id}</span></p><p>Kullanıcı: <b>${t.username}</b></p><p>Yatırım: <b>${money(t.deposit)}</b></p><p>Kazanma Durumu: <b>${win?win.prize+' / '+money(win.amount):'Kazanan değil'}</b></p>`}
async function importCSVText(){if(!canEdit())return;const lines=csvImportText.value.split('\n').map(x=>x.trim()).filter(Boolean);if(!lines.length)return;for(const line of lines){const [username,deposit,note='']=line.split(',').map(x=>x.trim());if(username&&Number(deposit)>=1000)await api('addParticipant',{username,deposit:Number(deposit),note})}addLog(lines.length+' CSV satırı içe aktarıldı');csvImportText.value='';await refreshData()}
function showRandomTicketCard(){if(!db.tickets.length)return showNotify('Bilet yok.');const t=db.tickets[Math.floor(Math.random()*db.tickets.length)];ticketCardBox.innerHTML=`<div class="ticket-card" style="margin-bottom:16px"><h2>T VIP TICKET CARD</h2><p style="font-size:32px;margin:12px 0"><span class="ticket">${t.id}</span></p><p>Kullanıcı: <b>${t.username}</b></p><p>Yatırım: <b>${money(t.deposit)}</b></p></div>`}
function renderPublicResults(){if(!publicResultBox)return;publicResultBox.innerHTML=db.winners.map(w=>`<div class="winner-card"><h3>${w.prize}</h3><p>${money(w.amount)}</p><p><span class="ticket">${w.ticket}</span></p><p>${w.username}</p></div>`).join('')||'<div class="notice">Henüz kazanan yok.</div>'}function copyPublicResults(){const text=db.winners.map(w=>`${w.prize} - ${money(w.amount)} - ${w.username} - ${w.ticket}`).join('\n');navigator.clipboard.writeText(text);showNotify('Sonuç metni kopyalandı.')}
function renderLogs(){if(logBox)logBox.innerHTML=logs.map(l=>`<div class="log-item"><b>${l.time}</b><br>${l.role}: ${l.text}</div>`).join('')||'Log yok.'}function renderHistory(){if(historyBox)historyBox.innerHTML=history.map(h=>`<div class="log-item"><b>${h.time}</b><br>${h.winners.length} kazanan, ${h.ticketCount} bilet</div>`).join('')||'Geçmiş yok.'}
function copyTickets(){const text=db.tickets.map(t=>`${t.id} | ${t.username} | ${t.deposit}₺`).join('\n');navigator.clipboard.writeText(text);showNotify('Biletler kopyalandı.')}function downloadCSV(){let csv='Ticket ID,Kullanıcı,Yatırım,Tarih\n';db.tickets.forEach(t=>csv+=`${t.id},${t.username},${t.deposit},${t.createdAt}\n`);const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='bilet-listesi.csv';a.click()}

async function clearAllTickets(){
  if(!canEdit()) return showNotify('Bu işlem için admin yetkisi lazım.');

  
  

  const approvedParticipants = db.participants.filter(p => p.status === 'approved');

  for(const p of approvedParticipants){
    await api('deleteParticipant', { id:p.id });
  }

  addLog('Bilet listesi toplu silindi');
  await refreshData();

  showNotify('Bilet listesi temizlendi.');
}

function exportBackup(){const backup={createdAt:new Date().toLocaleString('tr-TR'),participants:db.participants,tickets:db.tickets,winners:db.winners,prizes,logs,history};const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='bilet-panel-yedek.json';a.click()}function importBackup(event){showNotify('Bu sürümde yedek yükleme sadece dışa alma için güvenli bırakıldı. Sheets geri yükleme için ayrı Apps Script endpoint gerekir.')}function factoryReset(){clearAllParticipants()}function saveNote(){localStorage.setItem('admin_note_v3',adminNote.value);addLog('Admin notu kaydedildi');showNotify('Not kaydedildi.')}
if(sessionStorage.getItem('admin_logged')==='1'){document.getElementById('loginScreen').classList.add('hidden');document.getElementById('app').classList.remove('hidden');applyRoleUI();refreshData()}
adminNote.value=localStorage.getItem('admin_note_v3')||'';