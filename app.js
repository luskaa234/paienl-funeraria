const services = [
  ['Urna','Unidade funerária'],['Velas','Pacote de velas'],['Vestimenta masculina','Calça, camisa, meia e terno'],['Vestimenta feminina','Mortalha, meia, véu e blazer'],['Câmara ardente','Conjunto de cartiçais'],['Resgate','Remoção e transporte'],['Entrega','Entrega de materiais'],['Enterro','Serviço de sepultamento'],['Traslado','Transporte intermunicipal'],['Coroa de flores','Arranjo floral'],['Aviso de falecimento','Publicação em redes sociais'],['Ornamentação da urna','Higienização e acabamento externo'],['Conservação do corpo','Tanatopraxia'],['Kit café','Café, açúcar, leite, biscoitos e alimentos'],['Cadeiras','Locação por unidade'],['Tenda','Locação de estrutura']
];
let current = 1;
const totalSteps = 7;
const list = document.getElementById('servicesList');
const tpl = document.getElementById('serviceTemplate');
const appShell = document.querySelector('.app-shell');
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebarToggle');
const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');

document.querySelectorAll('.step').forEach(step=>{
  if(!step.title) step.title = step.textContent.trim().replace(/\s+/g,' ');
});

function isMobileView(){
  return matchMedia('(max-width: 860px)').matches;
}
function setSidebarCollapsed(collapsed){
  appShell.classList.toggle('sidebar-collapsed',collapsed);
  sidebarToggle.setAttribute('aria-expanded',String(!collapsed));
  sidebarToggle.setAttribute('aria-label',collapsed?'Expandir menu':'Recuar menu');
  sidebarToggle.textContent = collapsed ? '>' : '<';
  localStorage.setItem('monteSinaiSidebarCollapsed',collapsed?'1':'0');
}
function openSidebar(){
  document.body.classList.add('sidebar-open');
  mobileMenuToggle.setAttribute('aria-expanded','true');
}
function closeSidebar(){
  document.body.classList.remove('sidebar-open');
  mobileMenuToggle.setAttribute('aria-expanded','false');
}
sidebarToggle.addEventListener('click',()=>setSidebarCollapsed(!appShell.classList.contains('sidebar-collapsed')));
mobileMenuToggle.addEventListener('click',()=>document.body.classList.contains('sidebar-open')?closeSidebar():openSidebar());
sidebarBackdrop.addEventListener('click',closeSidebar);
addEventListener('keydown',e=>{if(e.key==='Escape')closeSidebar()});
addEventListener('resize',()=>{if(!isMobileView())closeSidebar()});
setSidebarCollapsed(localStorage.getItem('monteSinaiSidebarCollapsed')==='1');

function addService(name, desc, removable=false){
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.querySelector('.service-name').textContent = name;
  node.querySelector('.service-desc').textContent = desc;
  node.dataset.name = name;
  if(!removable) node.querySelector('.remove-service').style.visibility='hidden';
  node.querySelectorAll('input').forEach(i=>i.addEventListener('input', calc));
  node.querySelector('.remove-service').onclick=()=>{node.remove();calc()};
  list.appendChild(node);
}
services.forEach(s=>addService(...s));

document.getElementById('addCustom').onclick=()=>{
  const name=prompt('Nome do item personalizado:'); if(!name)return;
  addService(name,'Item personalizado',true);
};
function money(v){return new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0)}
function calc(){
  let subtotal=0;
  document.querySelectorAll('.service-row').forEach(r=>{
    if(r.querySelector('.service-enabled').checked){
      subtotal += (+r.querySelector('.service-qty').value||0)*(+r.querySelector('.service-price').value||0);
    }
  });
  const total=subtotal-(+discount.value||0)+(+addition.value||0);
  document.getElementById('subtotal').textContent=money(subtotal);
  document.getElementById('total').textContent=money(total);
}
document.getElementById('discount').addEventListener('input',calc);
document.getElementById('addition').addEventListener('input',calc);

function showStep(n){
  current=Math.max(1,Math.min(totalSteps,n));
  document.querySelectorAll('.form-step').forEach(s=>s.classList.toggle('active',+s.dataset.step===current));
  document.querySelectorAll('.step').forEach(s=>s.classList.toggle('active',+s.dataset.step===current));
  const pct=(current/totalSteps)*100;
  progressBar.style.width=pct+'%';progressBarMobile.style.width=pct+'%';mobileStep.textContent=`Etapa ${current} de ${totalSteps}`;
  prevBtn.style.visibility=current===1?'hidden':'visible';
  nextBtn.style.display=current===totalSteps?'none':'inline-block';
  if(isMobileView()) closeSidebar();
  window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('.step').forEach(b=>b.onclick=()=>showStep(+b.dataset.step));
prevBtn.onclick=()=>showStep(current-1);
nextBtn.onclick=()=>showStep(current+1);

function setupSignature(id){
  const canvas=document.getElementById(id),ctx=canvas.getContext('2d'); let drawing=false;
  function resize(){const data=canvas.toDataURL();canvas.width=canvas.clientWidth*devicePixelRatio;canvas.height=canvas.clientHeight*devicePixelRatio;ctx.scale(devicePixelRatio,devicePixelRatio);ctx.lineWidth=2;ctx.lineCap='round';}
  resize();addEventListener('resize',resize);
  const pos=e=>{const r=canvas.getBoundingClientRect(),p=e.touches?.[0]||e;return{x:p.clientX-r.left,y:p.clientY-r.top}};
  const start=e=>{drawing=true;const p=pos(e);ctx.beginPath();ctx.moveTo(p.x,p.y);e.preventDefault()};
  const move=e=>{if(!drawing)return;const p=pos(e);ctx.lineTo(p.x,p.y);ctx.stroke();e.preventDefault()};
  const end=()=>drawing=false;
  canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointerleave',end);
  return()=>ctx.clearRect(0,0,canvas.width,canvas.height);
}
const clearers={sigContratante:setupSignature('sigContratante'),sigRepresentante:setupSignature('sigRepresentante')};
document.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>clearers[b.dataset.clear]());

function save(){
  const data=Object.fromEntries(new FormData(document.getElementById('funeralForm')).entries());
  data.services=[...document.querySelectorAll('.service-row')].filter(r=>r.querySelector('.service-enabled').checked).map(r=>({name:r.dataset.name,qty:r.querySelector('.service-qty').value,price:r.querySelector('.service-price').value}));
  localStorage.setItem('monteSinaiDraft',JSON.stringify(data));alert('Rascunho salvo neste dispositivo.');
}
document.getElementById('saveDraft').onclick=save;
document.getElementById('printForm').onclick=()=>window.print();
document.getElementById('finish').onclick=()=>{save();window.print()};
document.getElementById('newForm').onclick=()=>{if(confirm('Deseja limpar todos os campos?')){localStorage.removeItem('monteSinaiDraft');location.reload()}};

const now=new Date();
document.querySelector('[name=data]').value=now.toISOString().slice(0,10);
document.querySelector('[name=hora]').value=now.toTimeString().slice(0,5);

const saved=localStorage.getItem('monteSinaiDraft');
if(saved){try{const data=JSON.parse(saved);for(const [k,v] of Object.entries(data)){const el=document.querySelector(`[name="${k}"]`);if(el&&typeof v==='string'){if(el.type==='checkbox'||el.type==='radio')el.checked=true;else el.value=v}}}catch{}}
showStep(1);calc();

function fieldValue(name){
  const checked=document.querySelector(`[name="${name}"]:checked`);
  if(checked && (checked.type==='radio'||checked.type==='checkbox')) return checked.value || (checked.checked?'Sim':'Não');
  const el=document.querySelector(`[name="${name}"]`);
  return el ? (el.value || '') : '';
}
function brDate(value){
  if(!value)return '';
  const [y,m,d]=value.split('-');
  return y&&m&&d?`${d}/${m}/${y}`:value;
}
function dateLong(value){
  if(!value)return '_____ de __________________ de ______';
  const dt=new Date(value+'T12:00:00');
  return dt.toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'});
}
function syncPrintDocument(){
  document.querySelectorAll('[data-print]').forEach(el=>{
    const name=el.dataset.print;
    let value=name==='tanato_data_extenso'?dateLong(fieldValue('tanato_data')||fieldValue('data')):fieldValue(name);
    if(name.includes('data') && name!=='tanato_data_extenso') value=brDate(value);
    el.textContent=value || '—';
  });

  const body=document.getElementById('printServicesBody');
  body.innerHTML='';
  const selected=[...document.querySelectorAll('.service-row')].filter(r=>r.querySelector('.service-enabled').checked);
  const rows=selected.length?selected:[];
  rows.forEach(r=>{
    const qty=+r.querySelector('.service-qty').value||0;
    const price=+r.querySelector('.service-price').value||0;
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${qty}</td><td>${qty===1?'UND':'UND'}</td><td>${r.dataset.name}</td><td>${money(qty*price)}</td>`;
    body.appendChild(tr);
  });
  const targetRows=Math.max(10,rows.length);
  for(let i=rows.length;i<targetRows;i++){
    const tr=document.createElement('tr');
    tr.innerHTML='<td>&nbsp;</td><td></td><td></td><td></td>';
    body.appendChild(tr);
  }

  let subtotalValue=0;
  selected.forEach(r=>subtotalValue+=(+r.querySelector('.service-qty').value||0)*(+r.querySelector('.service-price').value||0));
  const disc=+document.getElementById('discount').value||0;
  const add=+document.getElementById('addition').value||0;
  document.getElementById('printSubtotal').textContent=money(subtotalValue);
  document.getElementById('printDiscount').textContent=money(disc);
  document.getElementById('printAddition').textContent=money(add);
  document.getElementById('printTotal').textContent=money(subtotalValue-disc+add);
  document.getElementById('printTanatoPage').classList.toggle('is-disabled',!document.getElementById('autorizaTanato').checked);
}
window.addEventListener('beforeprint',syncPrintDocument);
document.getElementById('printForm').onclick=()=>{syncPrintDocument();window.print()};
document.getElementById('finish').onclick=()=>{save();syncPrintDocument();window.print()};
