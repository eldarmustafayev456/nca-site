'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const menu=$('.menu-toggle'),nav=$('#main-nav');
function closeMenu(){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');document.body.classList.remove('menu-open');}
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);document.body.classList.toggle('menu-open',open);});
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){closeMenu();menu.focus();}});
window.matchMedia('(min-width: 851px)').addEventListener('change',e=>{if(e.matches)closeMenu();});
function snapshot(id){const n=$(id);return n?JSON.parse(n.textContent):null;}
const projects=snapshot('#projects-snapshot')||[];
const marketData=snapshot('#markets-snapshot');
if(marketData){
 const tabs=$$('[data-market]'),select=$('#market-select');
 const codes=tabs.map(b=>b.dataset.market);
 const labels={'AG.SRF.TOTL.K2':'Surface area','SP.POP.TOTL':'Population','NY.GDP.MKTP.CD':'Nominal GDP'};
 function setCountry(code,push=false){
  if(!codes.includes(code))code='UZ';const c=marketData.countries[code];if(!c)return;
  tabs.forEach(b=>{const active=b.dataset.market===code;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;});select.value=code;
  $('#country-panel').setAttribute('aria-labelledby','country-'+code);$('#profile-country').textContent=c.name;$('#profile-capital').textContent='Capital: '+c.capital;
  const dl=$('#profile-values');dl.replaceChildren();
  Object.entries(labels).forEach(([key,label])=>{const datum=c.values[key];const row=document.createElement('div');const dt=document.createElement('dt');dt.textContent=label;const dd=document.createElement('dd');
   if(datum&&datum.value!==null){const value=document.createElement('strong');value.textContent=new Intl.NumberFormat('en-US',{maximumFractionDigits:key==='NY.GDP.MKTP.CD'?2:0}).format(datum.value);const meta=document.createElement('span');meta.textContent=' '+datum.unit+' · '+datum.year+' ';const a=document.createElement('a');a.href=datum.source_url;a.textContent='Source';a.target='_blank';a.rel='noopener';dd.append(value,meta,a);}else dd.textContent='Not available';
   row.append(dt,dd);dl.append(row);
  });
  const note=$('#profile-methodology');note.replaceChildren();note.hidden=!c.methodology_note;if(c.methodology_note){const a=document.createElement('a');a.href=c.methodology_note.source_url;a.target='_blank';a.rel='noopener';a.textContent='Methodology source';note.append(document.createTextNode(c.methodology_note.text+' '),a);}
  const related=$('#country-projects');related.replaceChildren();const heading=document.createElement('h3');heading.textContent='Published projects';related.append(heading);
  const review=document.body.dataset.buildMode==='review';
  const published=projects.filter(p=>p.country===code&&(p.publication_status==='approved'||(review&&p.publication_status==='preview_draft')));
  if(review&&published.some(p=>p.publication_status==='preview_draft'))heading.textContent='Projects in this preview';
  if(published.length){const list=document.createElement('ul');published.forEach(p=>{const li=document.createElement('li'),a=document.createElement('a');a.href='/opportunities/'+p.slug+'/';a.textContent=p.title+(p.publication_status==='preview_draft'?' — Draft for preview':'');li.append(a);list.append(li);});related.append(list);}else{const p=document.createElement('p');p.textContent='No projects are published for this country yet.';related.append(p);}
  $('#market-contact').href='/contact/?country='+code;
  const url=new URL(location.href);url.searchParams.set('country',code);if(push)history.pushState({country:code},'',url);else history.replaceState({country:code},'',url);
 }
 tabs.forEach((b,i)=>{b.addEventListener('click',()=>setCountry(b.dataset.market,true));b.addEventListener('keydown',e=>{let index;if(['ArrowDown','ArrowRight'].includes(e.key))index=(i+1)%tabs.length;if(['ArrowUp','ArrowLeft'].includes(e.key))index=(i-1+tabs.length)%tabs.length;if(e.key==='Home')index=0;if(e.key==='End')index=tabs.length-1;if(index!==undefined){e.preventDefault();tabs[index].focus();setCountry(tabs[index].dataset.market,true);}});});
 select.addEventListener('change',()=>setCountry(select.value,true));window.addEventListener('popstate',()=>setCountry(new URLSearchParams(location.search).get('country')));
 setCountry(new URLSearchParams(location.search).get('country'));
}
const form=$('#contact-form');
if(form){
 const params=new URLSearchParams(location.search),id=params.get('project'),project=projects.find(p=>p.id===id);
 if(project){$('#project-context').hidden=false;$('#selected-project').value=project.title;$('#project-id').value=project.id;$('#interest').value='projects';$('#country').value=project.country_name;$('#message').value='I would like to discuss '+project.title+'.';}
 else if(id){$('#form-status').textContent='This project is not available in the current version. You can still make a general enquiry.';}
 const countries={UZ:'Uzbekistan',KZ:'Kazakhstan',KG:'Kyrgyzstan',TJ:'Tajikistan',TM:'Turkmenistan'};
 if(!project&&countries[params.get('country')]){$('#country').value=countries[params.get('country')];$('#interest').value='entry';}
 if(!project&&['general','projects','partnership','entry'].includes(params.get('interest')))$('#interest').value=params.get('interest');
 form.addEventListener('submit',async e=>{
  e.preventDefault();let first;form.querySelectorAll('[required]').forEach(input=>{const invalid=!input.value.trim()||!input.validity.valid;input.setAttribute('aria-invalid',String(invalid));if(invalid&&!first)first=input;});
  const status=$('#form-status');$('#test-payload').hidden=true;
  if(first){status.textContent='Please enter your name, a valid business email and a message. Your selected project has been kept. Nothing has been sent.';first.focus();return;}
  // FormData is the request contract for the later server handler. In this review it is NOT transmitted.
  const payload=Object.fromEntries(new FormData(form));
  if(payload.project_id&&!projects.some(p=>p.id===payload.project_id)){status.textContent='The selected project is unavailable. Please return to the projects list.';return;}
  if(form.dataset.endpoint){
   const button=form.querySelector('button[type="submit"]');button.disabled=true;status.textContent='Sending your enquiry…';
   try{
    const response=await fetch(form.dataset.endpoint,{method:'POST',body:new URLSearchParams(payload),mode:'cors',credentials:'omit'});
    const result=await response.json();
    if(!response.ok||!result.ok)throw new Error(result.message||'Delivery is temporarily unavailable.');
    status.textContent='Your enquiry has been accepted for delivery. Reference: '+result.reference+'.';
    form.reset();if(project){$('#selected-project').value=project.title;$('#project-id').value=project.id;$('#interest').value='projects';}
   }catch(error){status.textContent='We could not confirm delivery. Your message is still here. Please try again or email project@nordiccentralasia.com directly.';}
   finally{button.disabled=false;}
   return;
  }
  status.textContent='Demonstration check complete'+(project?' for '+project.title:'')+'. Nothing has been sent or stored.';
  $('#payload-output').textContent=JSON.stringify({mode:'demonstration — not delivered',project_id:payload.project_id||null,interest:payload.interest,required_fields:'valid'},null,2);$('#test-payload').hidden=false;
 });
 form.querySelectorAll('input:not([type=hidden]),textarea').forEach(input=>input.addEventListener('input',()=>{input.removeAttribute('aria-invalid');$('#form-status').textContent='';$('#test-payload').hidden=true;}));
}

// The country name is always rendered independently of its decorative flag.
$$('img[data-country-flag]').forEach(image=>{
 const hideBroken=()=>{image.hidden=true;};
 image.addEventListener('error',hideBroken);
 if(image.complete&&image.naturalWidth===0)hideBroken();
});

const contactEmail=$('#contact-email');
if(contactEmail){
 const query=new URLSearchParams(location.search),project=projects.find(p=>p.id===query.get('project'));
 const countryNames={UZ:'Uzbekistan',KZ:'Kazakhstan',KG:'Kyrgyzstan',TJ:'Tajikistan',TM:'Turkmenistan'};
 const country=countryNames[query.get('country')];
 const subject=project?'NCA project enquiry — '+project.title:country?'NCA market enquiry — '+country:'NCA business enquiry';
 contactEmail.href='mailto:project@nordiccentralasia.com?subject='+encodeURIComponent(subject)+(project?'&body='+encodeURIComponent('Project reference: '+project.id+'\nProject: '+project.title+'\n\n'): '');
}
