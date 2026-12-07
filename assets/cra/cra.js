/* Public CRA navigation, filtering and comparison. No review or approval state. */
(function(){'use strict';
 const selected=group=>new Set(Array.from(group.querySelectorAll('input:checked')).map(e=>e.value));
 document.querySelectorAll('.cra-check-dropdown').forEach(group=>group.addEventListener('toggle',()=>{if(group.open)document.querySelectorAll('.cra-check-dropdown').forEach(other=>{if(other!==group)other.open=false;});}));
 document.addEventListener('click',event=>document.querySelectorAll('.cra-check-dropdown').forEach(group=>{if(!group.contains(event.target))group.open=false;}));
 document.querySelectorAll('[data-cra-mappings]').forEach(block=>{
  const input=block.querySelector('[data-cra-filter]'),rows=Array.from(block.querySelectorAll('tbody tr')),count=block.querySelector('[data-cra-count]'),level=block.querySelector('#cra-mapping-level');
  const render=()=>{const q=input.value.trim().toLowerCase(),levels=level?selected(level):new Set();let visible=0;
   rows.forEach(row=>{row.hidden=!row.dataset.craSearch.toLowerCase().includes(q)||(levels.size&&!levels.has(row.dataset.craLevel));if(!row.hidden)visible++;});
   count.textContent=visible+' of '+rows.length+' supporting mappings';
   if(level)level.querySelector('[data-selected]').textContent=levels.size?Array.from(levels).join(', '):'All';
  };
  input.addEventListener('input',render);
  if(level)level.querySelectorAll('input').forEach(e=>e.addEventListener('change',render));
  const reset=block.querySelector('[data-cra-reset]');if(reset)reset.addEventListener('click',()=>{input.value='';level.querySelectorAll('input').forEach(e=>e.checked=false);render();});
 });
 const disclosure=document.getElementById('dropdown-btn-cra-clauses');
 if(disclosure){const content=document.getElementById('dropdown-list-cra-clauses');const update=()=>disclosure.setAttribute('aria-expanded',String(getComputedStyle(content).display!=='none'));update();disclosure.addEventListener('click',update);}
 const root=document.querySelector('[data-cra-matrix]');if(!root)return;
 const data=JSON.parse(document.getElementById('cra-matrix-data').textContent),base=root.dataset.baseurl||'';
 const byPair=new Map(data.records.map(r=>[r.clause+'|'+r.mitigation_id,r])),clauses=new Map(data.clauses.map(c=>[c.id,c])),mitigations=new Map(data.mitigations.map(m=>[m.id,m]));
 const $=id=>document.getElementById(id),query=$('cra-matrix-query'),clauseFilter=$('cra-matrix-clause'),role=$('cra-matrix-role'),app=$('cra-matrix-app'),level=$('cra-matrix-level'),dialog=$('cra-matrix-detail');
 const element=(tag,text,attrs={})=>{const e=document.createElement(tag);if(text!==null)e.textContent=text;for(const [k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;};
 const link=(text,url)=>element('a',text,{href:base+url});
 for(const c of data.clauses)clauseFilter.append(element('option',c.title,{value:c.id}));
 let selections={roles:new Set(),apps:new Set(),levels:new Set()};
 function updateFilters(){
  const roles=selected(role),onlyNo=roles.size===1&&roles.has('No identified support');
  app.querySelector('fieldset').disabled=onlyNo;
  if(onlyNo)app.querySelectorAll('input').forEach(e=>e.checked=false);
  const apps=selected(app),levels=selected(level);selections={roles,apps,levels};
  for(const [group,values] of [[role,roles],[app,apps],[level,levels]]){
   const text=values.size?Array.from(values).join(', '):'All';
   group.querySelector('[data-selected]').textContent=text;
  }
  const count=roles.size+apps.size+(clauseFilter.value?1:0);$('cra-filter-count').textContent=count?'('+count+' selected)':'';
 }
 const matches=r=>(!selections.roles.size||selections.roles.has(r.contribution))&&(!selections.apps.size||selections.apps.has(r.applicability));
 const filterPanel=$('cra-matrix-filters'),mobile=window.matchMedia('(max-width:700px)');
 filterPanel.open=!mobile.matches;mobile.addEventListener('change',event=>filterPanel.open=!event.matches);
 let focusBeforeDialog=null;
 function show(cid,mid){const r=byPair.get(cid+'|'+mid);if(!r)return;const c=clauses.get(cid),m=mitigations.get(mid),body=$('cra-matrix-detail-content');body.replaceChildren();
  body.append(element('h2','Mapping detail',{id:'cra-matrix-detail-title'}));
  const clauseIdentity=element('p',null),mitigationIdentity=element('p',null);
  clauseIdentity.append(element('span','CRA clause',{class:'cra-detail-label'}),link(c.title,c.url+'#'+(r.mapping_status==='explicit_no'?'no-'+mid.toLowerCase():r.contribution==='No identified support'?'basis-for-exclusion':mid.toLowerCase())));
  mitigationIdentity.append(element('span','EMB3D mitigation',{class:'cra-detail-label'}),link(mid+' — '+m.title,m.url+'#description'));
  const badge=element('a',r.contribution+(r.applicability?' · '+r.applicability:''),{class:'cra-classification-badge',href:base+'/cra/#mapping-categories',title:'Read mapping category definitions','data-role':r.contribution.split(' ')[0]});
  const classification=element('p',null);classification.append(badge);body.append(clauseIdentity,mitigationIdentity,classification);
  if(r.mapping_scope==='umbrella_risk_alignment')body.append(element('p','Umbrella risk alignment: this is not support for a specific requirement.',{class:'cra-note'}));
  body.append(element('h3',r.mapping_status==='implied_no'?'Clause-level exclusion rationale':'Mapping rationale'),element('p',r.mapping_rationale||'No support is identified under the clause boundary; this intentionally omitted pair has no separate pair-specific rationale.'));
  body.append(element('p','Share this mapping using the current page address.',{class:'cra-note'}));
  if(!dialog.open){focusBeforeDialog=document.activeElement;dialog.showModal();}
 }
 function render(){updateFilters();const choice=clauseFilter.value,q=query.value.trim().toLowerCase();const cols=data.clauses.filter(c=>!choice||choice==='part-i'&&c.id.startsWith('CRA.I.')&&c.id!=='CRA.I.1'||choice==='part-ii'&&c.id.startsWith('CRA.II.')||choice===c.id);
  const mids=data.mitigations.filter(m=>(m.id+' '+m.title).toLowerCase().includes(q)&&(!selections.levels.size||selections.levels.has(m.level))&&cols.some(c=>matches(byPair.get(c.id+'|'+m.id))));
  const table=element('table',null),caption=element('caption','CRA contribution and applicability by mitigation',{class:'visually-hidden'}),head=element('thead',null),hr=element('tr',null);hr.append(element('th','Mitigation',{scope:'col'}));
  cols.forEach(c=>{const th=element('th',null,{scope:'col',title:c.title});if(c.id==='CRA.I.1')th.className='cra-umbrella';th.append(link(c.id.replace('CRA.',''),c.url));hr.append(th);});head.append(hr);table.append(caption,head);const body=element('tbody',null);
  mids.forEach(m=>{const tr=element('tr',null),th=element('th',null,{scope:'row'});th.append(link(m.id+' — '+m.title,m.url+'#cra-mappings'));tr.append(th);
   cols.forEach(c=>{const td=element('td',null),r=byPair.get(c.id+'|'+m.id);if(c.id==='CRA.I.1')td.className='cra-umbrella';
    if(matches(r)){const short={'Direct support':'D','Enabling support':'E','Assurance support':'A'}[r.contribution];const marker=short?short+'·'+r.applicability[0]:(r.mapping_status==='explicit_no'?'No*':'No');const b=element('button',marker,{type:'button',class:'cra-matrix-cell'+(r.mapping_status==='explicit_no'?' cra-explicit-no':''),'aria-label':c.id+' / '+m.id+': '+r.contribution+(r.applicability?', '+r.applicability:'')+(r.mapping_status==='explicit_no'?', pair-specific exclusion rationale':''),'data-role':r.contribution.split(' ')[0]});b.addEventListener('click',()=>{location.hash=c.id+'/'+m.id;});td.append(b);}else td.append(element('span','—',{'aria-label':'Outside selected filters'}));tr.append(td);});body.append(tr);});
  table.append(body);$('cra-matrix-table').replaceChildren(table);$('cra-matrix-count').textContent=mids.length+' mitigation'+(mids.length===1?'':'s')+' × '+cols.length+' clause'+(cols.length===1?'':'s')+(mids.length?'':'. No mappings match these filters.');
 }
 function route(){const [cid,mid]=location.hash.slice(1).split('/');if(byPair.has(cid+'|'+mid))show(cid,mid);else if(dialog.open)dialog.close();}
 function close(){dialog.close();history.replaceState(null,'',location.pathname+location.search);if(focusBeforeDialog&&focusBeforeDialog.isConnected)focusBeforeDialog.focus();}
 $('cra-matrix-close').addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 query.addEventListener('input',render);clauseFilter.addEventListener('change',render);[role,app,level].forEach(group=>group.querySelectorAll('input').forEach(e=>e.addEventListener('change',render)));
 $('cra-matrix-reset').addEventListener('click',()=>{query.value=clauseFilter.value='';[role,app,level].forEach(group=>group.querySelectorAll('input').forEach(e=>e.checked=false));render();});
 window.addEventListener('hashchange',route);render();route();
})();
