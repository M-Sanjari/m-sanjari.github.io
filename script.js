'use strict';
// All ten public Google Sheets tabs are connected. Routine updates are made in Google Sheets.
const SHEET_ROOT = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSHqpnY6PymlIewd-llxnLt0J1Xup8aHTU2_rj04S47sIJndnI0I1luSAElWTFCcHouHerqdR73Qz1x/pub';
const SHEETS = { Profile:1719957707, Positions:1930756755, Publications:0, Projects:1818888674, Current_Teaching:1156149324, Awards:756700003, News:288886391, Research_Team:1877243001, Research_Impact:1562198262, Contact:1056721187 };
const $ = id => document.getElementById(id);
const norm = x => String(x ?? '').trim().toLowerCase().replace(/[^a-z0-9]/g,'');
const clean = x => String(x ?? '').trim();
const uniq = xs => [...new Set(xs.filter(Boolean))];
const join = (xs,sep=' · ') => xs.filter(Boolean).join(sep);
const val = (obj,...keys) => {for(const key of keys){const v=obj[norm(key)];if(clean(v))return clean(v);}return '';};
const el = (tag,cls,text) => {let a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;return a;};
const add = (p,tag,text,cls='') => {if(clean(text))p.append(el(tag,cls,text));};
const put = (id,text) => {if($(id))$(id).textContent=text??'';};
const show = (id,visible=true) => {if($(id))$(id).hidden=!visible;};

function parseCSV(input){
  const s=input.replace(/^\uFEFF/,''); const rows=[]; let row=[],field='',quoted=false;
  for(let i=0;i<s.length;i++){
    const ch=s[i];
    if(quoted){if(ch==='"'){if(s[i+1]==='"'){field+='"';i++;}else quoted=false;}else field+=ch;}
    else if(ch==='"'&&field==='')quoted=true;
    else if(ch===','){row.push(field);field='';}
    else if(ch==='\r'||ch==='\n'){row.push(field);rows.push(row);row=[];field='';if(ch==='\r'&&s[i+1]==='\n')i++;}
    else field+=ch;
  }
  if(quoted)throw Error('Incomplete CSV file');
  if(field!==''||row.length){row.push(field);rows.push(row);}
  return rows.filter(r=>r.some(c=>clean(c)));
}
const pending={};
async function load(sheet){
  if(pending[sheet])return pending[sheet];
  pending[sheet]=(async()=>{
    const source=SHEETS[sheet];
    if(source===null||source===undefined||source===''){const err=new Error('Spreadsheet tab not linked yet');err.pendingLink=true;throw err;}
    let url;
    if(typeof source==='number')url=SHEET_ROOT+'?gid='+source+'&single=true&output=csv';
    else{const supplied=new URL(source);if(supplied.protocol!=='https:'||supplied.hostname!=='docs.google.com'||!/^\/spreadsheets\/d\/e\//.test(supplied.pathname))throw Error('Invalid published Sheets link');
      supplied.pathname=supplied.pathname.replace(/\/pubhtml$/,'/pub');
      supplied.searchParams.set('single','true');supplied.searchParams.set('output','csv');url=supplied.href;}

    const res=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(18000)});
    if(!res.ok)throw Error('HTTP '+res.status);
    const text=await res.text();
    if(/^\s*<(?:!doctype|html|head|body)/i.test(text))throw Error('Google returned a web page instead of CSV.');
    const rows=parseCSV(text);
    if(['Profile','Research_Impact','Contact'].includes(sheet)){
      const fields={};
      const headers=rows[0]?.map(norm)||[];
      // Field/Value or Metric/Value; also accept a single horizontal metrics/contact row.
      if(sheet!=='Profile'&&headers.length>1&&!['field','key','metric'].includes(headers[0])&&headers.some(x=>['citations','hindex','i10index','email','phone','postaladdress'].includes(x))&&headers.filter(Boolean).length>1&&headers.slice(1).some(x=>['citations','hindex','i10index','email','phone','postaladdress','asof','date'].includes(x))){
        const r=rows[1]||[];headers.forEach((key,i)=>{if(key)fields[key]=clean(r[i]);});return fields;
      }
      for(const r of rows){
        const field=norm(r[0]);if(!field||['field','key','metric'].includes(field))continue;
        const key=sheet==='Profile'&&['researchinterests','researchareas','researcharea'].includes(field)?'researchinterests':field;
        if(key==='researchinterests')fields[key]=join([fields[key],clean(r[1])],'\n');else fields[key]=clean(r[1]);
      }
      return fields;
    }
    if(!rows.length)return [];
    const keys=rows.shift().map(norm);
    if(!keys.some(Boolean)||!keys.some(k=>['title','course','year','award','name','date','position','projecttitle','papertitle'].includes(k)))throw Error('Unrecognised spreadsheet headings');
    return rows.map(row=>Object.fromEntries(keys.map((k,i)=>[k,clean(row[i])]))).filter(r=>Object.values(r).some(Boolean));
  })();
  return pending[sheet];
}

async function run(sheet,id,render){
  try{await render(await load(sheet));put(id,'');}
  catch(e){console.warn('Unable to load '+sheet,e);if($(id)){put(id,e.pendingLink?'This section is awaiting its Google Sheets connection.':'This information is temporarily unavailable. Please refresh the page to try again.');$(id).classList.add('error');}}
}

function validLink(raw,relative=false){
  raw=clean(raw);
  if(!raw)return '';
  // Google Sheets may publish a web address without the https:// scheme.
  // Only recognise a plausible dotted hostname, not placeholder labels such as "weblink".
  if(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}(?::[0-9]{1,5})?(?:[/?#][^\s]*)?$/i.test(raw))raw='https://'+raw;
  try{
    if(/^https?:\/\//i.test(raw)){const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.href:'';}
    if(relative&&/^(?:\.\/)?(?:images|files)\/[\w .()/-]+$/i.test(raw)&&!raw.split('/').includes('..'))return raw;
  }catch{}
  return '';
}
function doiLink(raw){raw=clean(raw);return validLink(raw)||(/^10\.\d{4,9}\/\S+$/i.test(raw)?'https://doi.org/'+raw:'');}
function link(parent,label,raw,relative=false,cls=''){
  const url=validLink(raw,relative);
  if(!url)return;
  const a=el('a',cls,label);a.href=url;
  if(/^https?:/.test(url)){a.target='_blank';a.rel='noopener noreferrer';}
  parent.append(a);
}
function linkedHeading(parent,text,raw){
  if(!clean(text))return;
  const heading=el('h3');
  if(validLink(raw))link(heading,text,raw,false,'record-link');
  else heading.textContent=text;
  parent.append(heading);
}
function emailLink(parent,email){
  if(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email))return;
  const a=el('a','',email);a.href='mailto:'+email;parent.append(a);
}
function image(target,raw,alt,onError){
  const src=validLink(raw,true);
  if(!src)return false;
  target.alt=alt;target.hidden=false;
  target.addEventListener('error',()=>{target.hidden=true;if(onError)onError();},{once:true});
  target.src=src;return true;
}
function addImage(parent,raw,alt,cls){
  if(!validLink(raw,true))return;
  const im=el('img',cls);im.loading='lazy';parent.append(im);image(im,raw,alt,()=>im.remove());
}
function fullname(p){
  const name=val(p,'Name','Full_Name')||'Dr Mohammad Sanjari';
  const title=val(p,'Academic_Title','Title');
  return title&&!name.toLowerCase().startsWith(title.toLowerCase()+' ')?title+' '+name:name;
}
function setIdentity(p){const name=fullname(p);put('footer-name',name);return name;}
function profileLinks(p,parent,includeEmail=false){
  for(const [label,keys] of [['Google Scholar',['Google_Scholar','Scholar']],['ORCID',['ORCID']],['LinkedIn',['LinkedIn']],['ResearchGate',['ResearchGate']],['Scopus',['Scopus']]]){
    link(parent,label,val(p,...keys));
  }
  if(includeEmail)emailLink(parent,val(p,'Email'));
}
const orderValue = r => {const n=val(r,'Display_Order','dis-order','Order');return n&&Number.isFinite(+n)?+n:Infinity;};
const ordered = rows => [...rows].sort((a,b)=>orderValue(a)-orderValue(b)||yearNumber(val(b,'Year','Start_Year'))-yearNumber(val(a,'Year','Start_Year')));
const yearNumber = x => Number(clean(x).match(/\d{4}/)?.[0]||0);
const positionTitle = r => val(r,'Title','Position','Role');
const organisation = r => val(r,'Organisation','Organization','University','Institution');
const period = r => {const start=val(r,'Start_Year','Start','Year');const end=val(r,'End_Year','End');return join(uniq([start,end]),' – ');};
const status = r => norm(val(r,'Status','ststus','Teaching_Status'));
function positions(rows){return {current:ordered(rows.filter(r=>status(r)==='current'||status(r)==='present'||(!status(r)&&norm(val(r,'End_Year'))==='present'))),previous:ordered(rows.filter(r=>['previous','past','former','completed'].includes(status(r))||(!status(r)&&norm(val(r,'End_Year'))!=='present'&&val(r,'End_Year'))))};}
function positionLines(r){return [positionTitle(r),val(r,'Department'),organisation(r)].filter(Boolean);}
function positionArticle(parent,r){const a=el('article');add(a,'h3',positionTitle(r));add(a,'p',join([organisation(r),val(r,'Department'),period(r)]),'meta');add(a,'p',val(r,'Description'),'description');link(a,'More information',val(r,'Link'),false,'text-link');parent.append(a);}
function empty(parent,text){parent.append(el('p','empty-message',text));}

async function bio(){
  await Promise.all([
    run('Profile','profile-status',p=>{
      const name=setIdentity(p);put('bio-name',name);document.title=name+' | Power Systems and Renewable Energy';
      put('tagline',val(p,'Tagline','Headline'));put('biography',val(p,'Biography','Bio'));
      const initials=val(p,'Name','Full_Name').split(/\s+/).filter(Boolean).slice(0,3).map(x=>x[0].toUpperCase()).join('');
      put('initials',initials||'MS');
      const photo=$('portrait-image');
      if(image(photo,val(p,'Photo','Profile_Photo','Picture')||'images/profile.jpg','Portrait of '+name,()=>show('portrait-fallback'))){
        photo.addEventListener('load',()=>show('portrait-fallback',false),{once:true});
      }
      profileLinks(p,$('profile-links'));
      const schema=$('profile-schema');
      if(schema){
        const data=JSON.parse(schema.textContent);
        const links=Array.from(document.querySelectorAll('#profile-links a[href]'),a=>a.href).filter(url=>/^https?:/.test(url));
        if(links.length)data.mainEntity.sameAs=links;
        schema.textContent=JSON.stringify(data);
      }
    }),
    run('Positions','positions-status',rows=>{
      const p=positions(rows);
      if(p.current.length){show('current-positions-section');p.current.forEach(r=>positionArticle($('current-positions'),r));}
      if(p.previous.length){show('previous-positions-section');p.previous.forEach(r=>positionArticle($('previous-positions'),r));}
    })
  ]);
}
const projectTitle=r=>val(r,'Title','Project_Title','Name');
const projectId=r=>val(r,'Project_ID','ID')||projectTitle(r);
// Current Projects sheet: Project_ID, Title, Description, Collaborators, Status,
// Link, picture, Funding_Organisation, Funding_Amount, Start_Year, End_Year,
// Objectives, Outcomes, Grant_Reference. Older headings remain compatible.
const projectPhoto=r=>val(r,'picture','Cover_Image','Image','Photo','Project_Image');
const projectDesc=r=>val(r,'Description','Full_Description','Introduction','Short_Description');
const projectFunder=r=>val(r,'Funding_Organisation','Funding_Organization','Funding_Body','Funding_Agency','Funder','Sponsor');
const projectAmount=r=>val(r,'Funding_Amount','Grant_Amount');
const projectPeriod=r=>{
  const start=val(r,'Start_Year','Start','Year'),end=val(r,'End_Year','End');
  if(start&&end)return join(uniq([start,end]),' – ');
  if(start)return 'Started '+start;
  if(end)return 'End: '+end;
  return val(r,'Duration','Project_Period','Period');
};
// Resource URLs belong to individual records, rather than replacing project navigation.
function recordLinkDestination(raw){
  raw=clean(raw);
  if(/^(?:\.\/)?(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.html(?:[?#][^\s]*)?$/i.test(raw)&&!raw.split(/[/?#]/).includes('..'))
    return {url:raw,external:false};
  const url=validLink(raw);
  return url?{url,external:true}:null;
}
function recordLinks(r,aliases){
  const keys=aliases.map(norm),found=new Map();
  for(const [key,value] of Object.entries(r)){
    if(!keys.some(k=>key===k||new RegExp('^'+k+'[0-9]+$').test(key)))continue;
    // One URL per line; do not split commas or punctuation inside URLs.
    for(const raw of clean(value).split(/\r?\n/)){
      const dest=recordLinkDestination(raw);
      if(dest&&!found.has(dest.url))found.set(dest.url,dest);
    }
  }
  return [...found.values()];
}
const PROJECT_LINK_FIELDS=['Link','Links','Project_Link','Project_Links','Project_URL','URL','URLs','Website','Project_Page'];
const NEWS_LINK_FIELDS=['Link','Links','URL','URLs','News_Link','News_URL','Article_Link','Article_URL','Website'];
function resourceAnchor(dest,label,cls=''){
  const a=el('a',cls,label);a.href=dest.url;
  if(dest.external){a.target='_blank';a.rel='noopener noreferrer';}
  return a;
}
function readMoreLinks(parent,links,title){
  links.forEach((dest,i)=>{
    const label=links.length===1?'Read more':'Read more ('+(i+1)+')';
    const a=resourceAnchor(dest,label,'text-link read-more-link');
    a.setAttribute('aria-label',label+' about '+title);
    parent.append(a);
  });
}
function projectAnchor(r,label,cls=''){
  return resourceAnchor({url:'project.html?id='+encodeURIComponent(projectId(r)),external:false},label,cls);
}
function projectImageSource(raw){
  raw=clean(raw);
  // Allow common image paths within this GitHub Pages repository, including root filenames.
  if(/^(?:\.\/)?(?:[\w .()-]+\/)*[\w .()-]+\.(?:png|jpe?g|webp|gif|avif|svg|bmp|ico)$/i.test(raw)&&!raw.split('/').includes('..'))return raw;
  return validLink(raw,true);
}
function projectImageFrame(parent,raw,title,detail=false){
  if(!clean(raw))return; // no picture specified: do not add a frame
  const frame=el('figure',detail?'project-image-frame project-image-detail':'project-image-frame project-image-card');
  const fallback=el('div','project-image-placeholder');
  add(fallback,'span','Project photograph','project-image-label');
  const message=el('small','','Image pending');fallback.append(message);frame.append(fallback);parent.append(frame);
  const src=projectImageSource(raw);
  if(!src){message.textContent='Image unavailable';return;}
  const img=el('img','project-image-content');img.alt={
    'microgrid-edb.png':'Microgrid combining demand response, power quality conditioning and hybrid energy storage',
    'net-zero-microgrid.png':'Renewable generation and storage in a net-zero microgrid',
    'ocean-wave-energy.png':'Australian wave energy potential and conversion of ocean waves into grid electricity',
    'off-grid-sustainability.png':'Off-grid living and sustainable energy supply for eco-pods',
    'offshore-hybrid.png':'Market-based site selection for hybrid offshore renewable energy',
    'offshore-wind-solar-mcdm.png':'Multi-criteria assessment of offshore wind and floating solar sites',
    'wams.png':'Wide-area power grid monitoring using synchronised phasor measurements'
  }[src.split(/[?#]/)[0].split('/').pop()]||title;img.loading=detail?'eager':'lazy';img.decoding='async';
  img.addEventListener('load',()=>{img.classList.add('is-loaded');fallback.hidden=true;},{once:true});
  img.addEventListener('error',()=>{img.hidden=true;fallback.hidden=false;message.textContent='Image unavailable';},{once:true});
  frame.append(img);img.src=src;
}

function research(){
  return Promise.all([
    run('Profile','interests-status',p=>{setIdentity(p);
      const interests=val(p,'Research_Interests','Research_Areas').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
      for(const area of interests)add($('research-interests'),'li',area);
      if(!interests.length)add($('research-interests'),'li','No research areas have been added yet.');
    }),
    run('Projects','project-index-status',rows=>{
      const list=$('project-index');
      for(const r of ordered(rows)){const title=projectTitle(r);if(!title)continue;const li=el('li');li.append(projectAnchor(r,title));list.append(li);}
      if(!list.children.length)add(list,'li','No research projects have been added yet.');
    })
  ]);
}
function projects(){
  return run('Projects','load-status',rows=>{
    const parent=$('projects');let count=0;
    for(const r of ordered(rows)){
      const title=projectTitle(r);if(!title)continue;count++;
      const a=el('article'),copy=el('div','project-copy'),h=el('h3');
      h.append(projectAnchor(r,title,'entry-link'));copy.append(h);
      add(copy,'p',projectDesc(r),'description');
      add(copy,'p',join([projectFunder(r)||val(r,'Funding'),projectPeriod(r),val(r,'Status')]),'meta');
      copy.append(projectAnchor(r,'View project','text-link'));a.append(copy);
      projectImageFrame(a,projectPhoto(r),title);parent.append(a);
    }
    if(!count)empty(parent,'No research projects have been added yet.');
  });
}
// The Publications cell contains the user's already-formatted references.
function projectPublicationEntries(r){
  const raw=val(r,'Publications','Project_Publications','Related_Publications','References');
  return raw.split(/\r?\n/).map(clean).filter(Boolean);
}
function appendProjectCitation(parent,reference){
  // Preserve citation text exactly; make explicitly supplied web/DOI URLs clickable.
  let cursor=0;
  for(const match of reference.matchAll(/https?:\/\/[^\s<>"']+/gi)){
    let raw=match[0],url=raw.replace(/[.,;]+$/,'');
    while(url.endsWith(')')&&(url.match(/\)/g)||[]).length>(url.match(/\(/g)||[]).length)url=url.slice(0,-1);
    const href=validLink(url);
    if(!href)continue;
    parent.append(document.createTextNode(reference.slice(cursor,match.index)));
    parent.append(resourceAnchor({url:href,external:true},url,'record-resource-link'));
    parent.append(document.createTextNode(raw.slice(url.length)));
    cursor=match.index+raw.length;
  }
  parent.append(document.createTextNode(reference.slice(cursor)));
}
// Match complete IDs, case-insensitively. Multiple IDs may be separated by
// commas, semicolons, or newlines. Do not match partial IDs (V2G is not V2G2).
const projectKey=value=>clean(value).toLowerCase();
const linkedProjectKeys=r=>new Set(val(r,'Linked_Projects','Linked to project','Linked to projects','Linked_Project','Project_Labels')
  .split(/[,;\r\n]+/).map(projectKey).filter(Boolean));

async function projectPublications(r){
  const list=$('project-publications');
  if(!list)return;
  list.replaceChildren();
  show('project-publications-section',false);
  put('project-publications-status','');
  const key=projectKey(val(r,'Project_ID','Label','Project_Label'));
  if(key){
    // Once a project has an ID, its publications have a single source of truth:
    // the Publications tab. Do not duplicate legacy manual project citations.
    try{
      const rows=await load('Publications');
      const related=rows.filter(pub=>publicationTitle(pub)&&linkedProjectKeys(pub).has(key))
        .sort((a,b)=>yearNumber(val(b,'Year','Publication_Year'))-yearNumber(val(a,'Year','Publication_Year')));
      for(const pub of related){
        const li=el('li');li.append(renderCitation(pub,publicationType(pub)));list.append(li);
      }
    }catch(e){
      console.warn('Unable to load related publications',e);
      const message='Related publications are temporarily unavailable. Please refresh the page to try again.';
      if($('project-publications-status'))put('project-publications-status',message);
      else list.append(el('li','load-status',message));
      show('project-publications-section');
      return;
    }
  }else{
    // Preserve existing projects without an ID during the transition.
    for(const reference of projectPublicationEntries(r)){
      const li=el('li');appendProjectCitation(li,reference);list.append(li);
    }
  }
  show('project-publications-section',list.children.length>0);
}

function updateProjectSEO(r){
  const url='https://m-sanjari.github.io/project.html?id='+encodeURIComponent(projectId(r));
  const desc=(projectDesc(r)||'').replace(/\s+/g,' ').trim();
  const summary=desc.length>160?desc.slice(0,157).replace(/\s+\S*$/,'')+'…':desc;
  let canonical=document.querySelector('link[rel="canonical"]');
  if(!canonical){
    canonical=document.createElement('link');canonical.rel='canonical';document.head.append(canonical);
  }
  canonical.href=url;
  function setMeta(key,value){
    const attr=key.startsWith('og:')?'property':'name';
    let tag=document.querySelector('meta['+attr+'="'+key+'"]');
    if(!tag){
      tag=document.createElement('meta');tag.setAttribute(attr,key);document.head.append(tag);
    }
    tag.content=value;
  }
  setMeta('og:url',url);
  for(const key of ['og:title','twitter:title'])setMeta(key,document.title);
  if(summary)for(const key of ['description','og:description','twitter:description'])setMeta(key,summary);
}

function project(){
  const id=new URLSearchParams(location.search).get('id');
  return run('Projects','load-status',async rows=>{
    // Keep old title-based and legacy ID links working after new IDs are assigned.
    const r=rows.find(x=>id&&projectId(x)===id)
      ||rows.find(x=>id&&(projectTitle(x)===id||val(x,'ID')===id))
      ||rows.find(x=>id&&projectKey(projectId(x))===projectKey(id));
    if(!r){empty($('project-title').parentElement,'Project not found. Return to the research page to choose a project.');return;}
    const title=projectTitle(r);put('project-title',title);document.title=title+' | Dr Mohammad Sanjari';updateProjectSEO(r);
    const meta=join([projectPeriod(r),val(r,'Status')]);
    put('project-meta',meta);show('project-meta',!!meta);
    const intro=projectDesc(r);
    put('project-description',intro);show('project-intro-section',!!intro);
    const picture=projectPhoto(r);
    show('project-image-slot',!!picture);
    if(picture)projectImageFrame($('project-image-slot'),picture,title,true);

    const funder=projectFunder(r),amount=projectAmount(r);
    // Only supplied values get a label. A legacy Funding cell remains supported
    // when neither of the current funding columns has a value.
    const fields=[
      ['Funding organisation',funder],
      ['Funding amount',amount],
      ['Funding',!funder&&!amount?val(r,'Funding'):''],
      ['Collaborators',val(r,'Collaborators','Partners','Project_Partners')],
      ['Grant reference',val(r,'Grant_Reference','Grant_ID')]
    ];
    const details=$('project-fields');
    for(const [label,v] of fields){
      if(v){add(details,'dt',label);add(details,'dd',v);}
    }
    show('project-info-section',details.children.length>0);

    for(const [id,keys] of [['objectives',['Objectives','Research_Objectives']],['outcomes',['Outcomes','Research_Outcomes','Impact','Project_Impact']]]){
      const v=val(r,...keys);put('project-'+id,v);show('project-'+id+'-section',!!v);
    }
    const links=recordLinks(r,PROJECT_LINK_FIELDS);
    if(links.length)readMoreLinks($('project-links'),links,title);
    show('project-links-section',links.length>0);
    show('project-detail');
    // The project remains readable even if the Publications sheet fails to load.
    put('load-status','');
    await projectPublications(r);
    // A title-only project needs no empty body. Keep the navigation links visible.
    const sections=['project-image-slot','project-intro-section','project-info-section',
      'project-objectives-section','project-outcomes-section','project-links-section','project-publications-section'];
    if($('project-intro-section'))show('project-detail',sections.some(id=>$(id)&&!$(id).hidden));
  });
}
const publicationTitle=r=>val(r,'Title','Paper_Title','Publication_Title');
// Follow the reference-list order and labels used in the supplied bibliography.
const PUB_GROUPS=[
  {key:'journal',label:'Journal articles and reviews',prefix:'J'},
  {key:'book',label:'Books',prefix:'B'},
  {key:'chapter',label:'Book chapters',prefix:'H'},
  {key:'conference',label:'Conference proceedings',prefix:'C'},
  {key:'editorial',label:'Editorials',prefix:'E'},
  {key:'public',label:'Public-facing articles',prefix:'D'},
  {key:'other',label:'Other publications',prefix:'O'}
];
function publicationType(r){
  const t=norm(val(r,'article','Article_Type','Type','Publication_Type','Category'));
  if(['journal','journals','journalarticle','journalarticles','journalarticlesandreviews','journalarticleandreview','review','reviewarticle'].includes(t))return 'journal';
  if(['book','books','editedbook','editedbooks','monograph'].includes(t))return 'book';
  if(['bookchapter','bookchapters','chapter','chapters'].includes(t))return 'chapter';
  if(['conference','conferences','conferencepaper','conferencepapers','conferenceproceeding','conferenceproceedings','proceeding','proceedings'].includes(t))return 'conference';
  if(['publicfacingarticle','publicfacingarticles','publicfacing','publicarticle','publicarticles','mediaarticle','mediaarticles'].includes(t))return 'public';
  if(['editorial','editorials'].includes(t))return 'editorial';
  return 'other'; // Do not lose records that have not yet been classified.
}
function citationText(parent,text){if(text)parent.append(document.createTextNode(text));}
function citationEnd(parent){
  const text=parent.textContent.trim();
  if(text&&!/[.!?]$/.test(text))citationText(parent,'.');
}
function citationAuthors(r){
  const text=val(r,'Authors','Author','Editors');
  // Preserve the author's exact submitted name format. Only semicolon-delimited
  // lists unambiguously identify separate authors.
  if(!text.includes(';'))return text.replace(/[;,]\s*$/,'');
  const names=text.split(';').map(x=>x.trim()).filter(Boolean);
  return names.length>2?names.slice(0,-1).join(', ')+', and '+names.at(-1):names.join(' and ');
}
function citationPage(r,prefix=false){
  const pages=val(r,'Pages','Page','Page_Range');
  if(!pages)return '';
  if(!prefix||/^pp?\.?\s/i.test(pages))return pages;
  return (/[-–—]/.test(pages)?'pp. ':'p. ')+pages;
}
const sentencePart=s=>clean(s).replace(/[.,;]+$/,'');
function renderCitation(r,cat){
  const p=el('p','citation-text');
  const authors=citationAuthors(r),title=publicationTitle(r).replace(/^["“](.*)["”]$/,'$1');
  const year=val(r,'Year','Publication_Year');
  const generic=val(r,'Journal','Venue','Source','Publication','Outlet');
  // Some existing bibliography data supplies an already formatted source field.
  // Only remove an exact duplicated trailing year, not years inside titles.
  const stripYear=s=>/^\d{4}$/.test(year)?s.replace(new RegExp(',\\s*'+year+'\\.?$'),''):s;
  const source=sentencePart(stripYear(generic));
  const publisher=sentencePart(val(r,'Publisher','Publishing_House'));
  const container=sentencePart(val(r,'Book_Title','Book_Name','In_Book','Container_Title'));
  const conference=sentencePart(val(r,'Conference_Title','Conference_Name','Proceedings'));
  const volume=val(r,'Volume','Vol'),issue=val(r,'Issue','Number','No');
  const volIssue=volume?volume+(issue?'('+issue+')':''):issue?'no. '+issue:'';
  const articleNumber=val(r,'Article_Number','Article_No','Article_ID','ArticleNumber');
  const pages=citationPage(r,cat==='chapter'||cat==='conference');
  if(authors)citationText(p,authors+', ');
  if(cat==='book')p.append(el('em','',title));
  else citationText(p,'“'+title+'”');
  if(cat==='book'){
    let edition=val(r,'Edition');
    if(edition&&!/\bed\.?$/i.test(edition)&&/\d/.test(edition))edition+=' ed.';
    if(edition){citationText(p,', '+edition);citationEnd(p);}
    const info=uniq([publisher,source,year]).join(', ');
    if(info)citationText(p,(edition?' ':', ')+info);
  }else if(cat==='chapter'&&container){
    citationText(p,', in ');p.append(el('em','',container));
    const info=uniq([publisher,source&&source!==container?source:'',year,pages]).join(', ');
    if(info)citationText(p,', '+info);
  }else if(cat==='conference'&&(conference||source)){
    citationText(p,', in '+(conference||source).replace(/^in\s+/i,''));
    if(year)citationText(p,', '+year);
    if(publisher&&publisher!==(conference||source))citationText(p,year?': '+publisher:', '+publisher);
    if(pages)citationText(p,', '+pages);
    if(articleNumber)citationText(p,', '+articleNumber);
  }else{
    // Journal/public-facing/other and chapters without a separately supplied book title.
    if(year){citationText(p,', '+year);citationEnd(p);}
    const info=uniq([source,publisher,volIssue,pages,articleNumber]).join(', ');
    if(info)citationText(p,year?' '+info:', '+info);
  }
  citationEnd(p);
  const doi=val(r,'DOI').replace(/^doi:\s*/i,'');
  const doiUrl=doiLink(doi);
  if(doiUrl){
    citationText(p,' DOI: ');
    link(p,doi.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,''),doiUrl,false,'citation-doi');
    citationText(p,'.');
  }
  const notes=val(r,'Notes','Note','Publication_Notes');
  if(notes){citationText(p,' '+notes);citationEnd(p);}
  const full=val(r,'PDF_Link','PDF','Full_Text','Link','URL');
  const fullUrl=validLink(full,true);
  if(fullUrl&&fullUrl!==doiUrl){citationText(p,' ');link(p,'Full text',fullUrl,true,'citation-fulltext');}
  return p;
}
function publications(){
  return run('Publications','load-status',rows=>{
    rows=rows.filter(r=>publicationTitle(r)).sort((a,b)=>yearNumber(val(b,'Year','Publication_Year'))-yearNumber(val(a,'Year','Publication_Year')));
    const parent=$('publication-list');
    if(!rows.length){empty(parent,'No publications have been added yet.');return;}
    const counts={};
    const records=rows.map(row=>{const type=publicationType(row);const group=PUB_GROUPS.find(g=>g.key===type);counts[type]=(counts[type]||0)+1;return {row,type,label:group.prefix+counts[type]};});
    const types=PUB_GROUPS.filter(g=>counts[g.key]);
    const years=uniq(rows.map(r=>val(r,'Year','Publication_Year'))).sort((a,b)=>yearNumber(b)-yearNumber(a));
    for(const y of years){const o=el('option','',y);o.value=y;$('pub-year').append(o);}
    for(const g of types){const o=el('option','',g.label);o.value=g.key;$('pub-type').append(o);}
    const draw=()=>{
      const search=$('pub-search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      const filtered=records.filter(r=>(!$('pub-year').value||val(r.row,'Year','Publication_Year')===$('pub-year').value)&&(!$('pub-type').value||r.type===$('pub-type').value)&&search.every(x=>(r.label+' '+Object.values(r.row).join(' ')).toLowerCase().includes(x)));
      parent.replaceChildren();put('publication-count','Showing '+filtered.length+' of '+rows.length+' publications');
      for(const g of types){
        const subset=filtered.filter(r=>r.type===g.key);if(!subset.length)continue;
        const group=el('section','publication-group bibliography-group');
        const count=subset.length===counts[g.key]?String(subset.length):subset.length+' of '+counts[g.key];
        add(group,'h2',g.label+' ('+count+')');const list=el('ol','bibliography-list');
        for(const record of subset){
          const r=record.row,li=el('li','bibliography-record');li.id='ref-'+record.label;
          li.append(el('span','citation-label','['+record.label+']'));
          const body=el('div','citation-body');body.append(renderCitation(r,g.key));
          const abs=val(r,'Abstract');if(abs){const d=el('details');add(d,'summary','Abstract');add(d,'p',abs);body.append(d);}
          li.append(body);list.append(li);
        }
        group.append(list);parent.append(group);
      }
      if(!filtered.length)empty(parent,'No publications match your search.');
    };
    ['pub-search','pub-year','pub-type'].forEach(id=>$(id).addEventListener(id==='pub-search'?'input':'change',draw));
    $('clear-filters').addEventListener('click',()=>{['pub-search','pub-year','pub-type'].forEach(id=>$(id).value='');draw();$('pub-search').focus();});
    show('publication-controls');draw();
  });
}
function teaching(){
  return run('Current_Teaching','load-status',rows=>{
    const curr=ordered(rows.filter(r=>status(r)==='current')),prev=ordered(rows.filter(r=>['previous','past','former'].includes(status(r))));
    const teachingTitle=r=>val(r,'Title','Course','Course_Title');
    if(curr.length){show('current-teaching-section');for(const r of curr){const a=el('article');add(a,'h3',join(uniq([val(r,'Course_Code'),teachingTitle(r)]),' · '));add(a,'p',join([val(r,'Year'),organisation(r),val(r,'Role'),val(r,'Level')]),'meta');add(a,'p',val(r,'Description'),'description');link(a,'Course information',val(r,'Link'),false,'text-link');$('current-teaching').append(a);}}
    if(prev.length){show('previous-teaching-section');for(const r of prev){const tr=el('tr');[val(r,'Year'),organisation(r),teachingTitle(r)].forEach(x=>tr.append(el('td','',x)));$('previous-teaching').append(tr);}}
    if(!curr.length&&!prev.length){show('current-teaching-section');empty($('current-teaching'),'No teaching entries have been added yet.');}
    const unclassified=rows.filter(r=>!['current','previous','past','former'].includes(status(r)));if(unclassified.length)console.warn('Teaching rows without Current or Previous status:',unclassified.length);
  });
}
function awards(){return run('Awards','load-status',rows=>{const parent=$('awards');for(const r of ordered(rows)){const title=val(r,'Title','Award');if(!title)continue;const a=el('article');add(a,'h3',title);add(a,'p',join([val(r,'Year'),organisation(r)]),'meta');add(a,'p',val(r,'Description'),'description');link(a,'More information',val(r,'Link'),false,'text-link');parent.append(a);}if(!parent.children.length)empty(parent,'No awards have been added yet.');});}
function news(){return run('News','load-status',rows=>{
  const parent=$('news');const dateNum=x=>Date.parse(x)||yearNumber(x)*31557600000;
  for(const r of [...rows].sort((a,b)=>dateNum(val(b,'Date'))-dateNum(val(a,'Date')))){
    const title=val(r,'Title','Headline');if(!title)continue;const a=el('article'),links=recordLinks(r,NEWS_LINK_FIELDS);add(a,'time',val(r,'Date'));
    add(a,'h3',title);
    add(a,'p',val(r,'Description'),'description');addImage(a,val(r,'Image','Picture'),title,'news-image');
    if(links.length){const group=el('div','read-more-links news-resource-links');readMoreLinks(group,links,title);a.append(group);}
    parent.append(a);
  }if(!parent.children.length)empty(parent,'No news has been added yet.');
});}
function team(){
  return run('Research_Team','load-status',rows=>{
    const people=rows.filter(r=>val(r,'Name','Researcher_Name'));
    const level=r=>{const l=norm(val(r,'Level'));return ({phd:'PhD',undergraduate:'Undergraduate',postdoc:'Postdoc',postdoctoral:'Postdoc',masters:'Masters',master:'Masters'})[l]||val(r,'Level')||'Other researchers';};
    // Accept both legacy statuses and the new Google Sheets terminology.
    const currentStatuses=['ongoing','current','active','currentmember','currentmembers'];
    const alumniStatuses=['alumni','alumnus','alumna','completed','past','former'];
    const groups=[
      ['Current Members',r=>currentStatuses.includes(status(r))],
      ['Alumni',r=>alumniStatuses.includes(status(r))],
      ['Status not specified',r=>![...currentStatuses,...alumniStatuses].includes(status(r))]
    ];
    const parent=$('team-list');
    for(const [heading,match] of groups){const members=people.filter(match);if(!members.length)continue;
      const section=el('section','content-section team-group');add(section,'h2',heading);
      // Keep research fellows and postdoctoral researchers ahead of PhD and undergraduate members.
      const levelRank=name=>{
        const l=norm(name);
        if(l.startsWith('researchfellow'))return 0;
        if(l.startsWith('postdoc'))return 1;
        if(l.startsWith('phd')||l.startsWith('doctoral'))return 2;
        if(l.startsWith('undergrad'))return 3;
        if(l.startsWith('master'))return 4;
        return 99;
      };
      const levels=uniq(members.map(level)).sort((a,b)=>levelRank(a)-levelRank(b)||a.localeCompare(b));
      for(const name of levels){add(section,'h3',name,'team-level');const list=el('div','two-col');
        for(const r of ordered(members.filter(r=>level(r)===name))){
          const article=el('article');
          const profileURL=['Link','URL','Profile_Link','Researcher_Link','Website','Profile_URL','Researcher_URL','Personal_Website']
            .map(key=>validLink(val(r,key))).find(Boolean)||'';
          // Only the researcher's name is linked, and only when a valid profile URL exists.
          linkedHeading(article,val(r,'Name','Researcher_Name'),profileURL);
          add(article,'p',val(r,'Project_Title','Title_of_Project','Title','Project'),'description');
          add(article,'p',val(r,'Year'),'meta');list.append(article);
        }section.append(list);
      }parent.append(section);
    }
    if(!people.length)empty(parent,'No researchers have been added yet.');
  });
}
function impact(){
  return run('Research_Impact','load-status',p=>{
    const metrics=[['Citations',val(p,'Citations','Citation_Count')],['h-index',val(p,'h-index','H_Index')],['i10-index',val(p,'i10-index','i-10 index','I10_Index')]];
    const parent=$('metrics');
    for(const [label,value] of metrics){if(!value)continue;const metric=el('div');add(metric,'strong',value);add(metric,'span',label);parent.append(metric);}
    show('metrics',parent.children.length>0);
    const date=val(p,'As_of','Date','Updated','Last_Updated');put('metrics-date',date?'As of '+date:'');
    if(!parent.children.length){show('metrics');empty(parent,'No publication metrics have been entered yet.');}
  });
}
function contact(){
  return run('Contact','load-status',p=>{
    const fields=$('contact-fields');
    for(const [label,value] of [['Email',val(p,'Email')],['Phone',val(p,'Phone','Telephone')],['Postal address',val(p,'Postal_Address','Address')]]){
      if(!value)continue;
      add(fields,'dt',label);const dd=el('dd');
      if(label==='Email'&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value))emailLink(dd,value);
      else if(label==='Phone'&&/^\+?[0-9 ()-]{6,}$/.test(value)){const a=el('a','',value);a.href='tel:'+value.replace(/[^+0-9]/g,'');dd.append(a);}
      else dd.textContent=value;
      fields.append(dd);
    }
    show('contact-details');if(!fields.children.length)empty($('contact-details'),'No contact information has been added yet.');
  });
}
const pages={index:bio,research,projects,project,publications,teaching,awards,news,team,impact,contact};
const current=document.body.dataset.page;
if(pages[current])pages[current]();
/* Independent visual enhancements. No spreadsheet data is modified. */
(function initVisualIdentity(){
  const header=document.querySelector('.site-header');
  const nav=header?.querySelector('.nav');
  const row=header?.querySelector('.nav-row');
  if(!header||!nav||!row||header.classList.contains('menu-ready'))return;
  if(!document.querySelector('link[rel~="icon"]')){
    const favicon=document.createElement('link');
    favicon.rel='icon';favicon.type='image/x-icon';favicon.href='favicon.ico';
    document.head.append(favicon);
  }
  const currentLink=nav.querySelector('[aria-current="page"]');
  const label=document.createElement('span');
  label.className='mobile-page';label.textContent=currentLink?.textContent.trim()||'Menu';
  nav.id=nav.id||'primary-nav';
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='menu-toggle';
  toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls',nav.id);
  const glyph=document.createElement('span');glyph.setAttribute('aria-hidden','true');glyph.textContent='☰';
  toggle.append(glyph,document.createTextNode('Menu'));
  row.insertBefore(label,nav);row.insertBefore(toggle,nav);
  header.classList.add('menu-ready');
  function setOpen(open){nav.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));glyph.textContent=open?'×':'☰';}
  toggle.addEventListener('click',()=>setOpen(toggle.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',event=>{if(event.target.closest('a'))setOpen(false);});
  document.addEventListener('click',event=>{if(!header.contains(event.target))setOpen(false);});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('is-open')){setOpen(false);toggle.focus();}});
  const desktop=window.matchMedia('(min-width:761px)');
  desktop.addEventListener('change',()=>setOpen(false));
  const top=document.createElement('button');
  top.type='button';top.className='back-to-top';top.textContent='↑ Top';
  top.setAttribute('aria-label','Back to top');top.hidden=true;
  document.body.append(top);
  function updateTop(){top.hidden=window.scrollY<350;}
  window.addEventListener('scroll',updateTop,{passive:true});updateTop();
  top.addEventListener('click',()=>{setOpen(false);window.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
})();
