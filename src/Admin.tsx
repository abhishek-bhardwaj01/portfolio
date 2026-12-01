import { useEffect, useState, useCallback, useRef } from "react";
import type { CMSData, ProjectItem } from "./cms/types";
import { defaultCMS } from "./cms/defaults";
import { REPO, IMAGES_DIR, uploadImageToGitHub, uploadPdfToGitHub, deleteImageFromGitHub } from "./cms/mediaUpload";

const CMS_PATH = "public/content/cms.json";
type Sid = "dashboard"|"media"|"site"|"seo"|"navigation"|"socials"|"hero"|"stats"|"about"|"projects"|"skills"|"experience"|"cta"|"contact"|"footer";
const NAV: {id:Sid;label:string}[] = [
  {id:"dashboard",label:"Dashboard"},{id:"media",label:"Media"},{id:"site",label:"Site"},{id:"seo",label:"SEO"},
  {id:"navigation",label:"Nav"},{id:"socials",label:"Socials"},{id:"hero",label:"Hero"},
  {id:"stats",label:"Stats"},{id:"about",label:"About"},{id:"projects",label:"Projects"},
  {id:"skills",label:"Skills"},{id:"experience",label:"Experience"},{id:"cta",label:"CTA"},
  {id:"contact",label:"Contact"},{id:"footer",label:"Footer"},
];
const ic = "w-full rounded-lg border border-white/10 bg-[#0b0f19] px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500";
const lb = "mb-1.5 block text-xs font-medium text-white/50";
const btn = "rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500 disabled:opacity-50";
function F({label,children}:{label:string;children:React.ReactNode}){return <div><label className={lb}>{label}</label>{children}</div>;}
function C({title,children}:{title:string;children:React.ReactNode}){return <div className="rounded-xl border border-white/8 bg-[#121826] p-6"><h2 className="mb-5 text-base font-semibold text-white">{title}</h2><div className="space-y-4">{children}</div></div>;}

function ShowHide({on,onChange}:{on:boolean;onChange:(v:boolean)=>void}){
  return (
    <button type="button" onClick={()=>onChange(!on)} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${on?"bg-emerald-500/15 text-emerald-300":"bg-white/5 text-white/45"}`}>
      <span className={`h-2 w-2 rounded-full ${on?"bg-emerald-400":"bg-white/30"}`}/>
      {on?"Showing on site":"Hidden from site"}
    </button>
  );
}

function ProjectPreview({project,onClose}:{project:ProjectItem;onClose:()=>void}){
  const images = [project.image, ...(project.gallery || [])].filter(Boolean) as string[];
  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/70 p-4 pt-12" onClick={onClose}>
      <div className="mb-10 w-full max-w-2xl rounded-3xl border border-white/10 bg-[#080b12] p-6" onClick={e=>e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.2em] text-white/40 uppercase">{project.type || project.category}</p>
            <h3 className="mt-1 text-2xl font-semibold">{project.title}</h3>
          </div>
          <button type="button" onClick={onClose} className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70">Close</button>
        </div>
        {images.length > 0 ? (
          <div className="space-y-2">
            <img src={images[0]} alt="" className="aspect-[16/10] w-full rounded-2xl object-contain bg-black/40"/>
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {images.map((src,i)=>(
                  <img key={src+i} src={src} alt="" className="h-16 w-24 shrink-0 rounded-lg object-contain bg-black/40 border border-white/10"/>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex aspect-[16/10] items-center justify-center rounded-2xl border border-dashed border-white/15 text-sm text-white/30">No image</div>
        )}
        <p className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed text-white/70">{project.fullDescription || project.shortDescription || "No description yet."}</p>
        {project.tags.length>0 && <div className="mt-4 flex flex-wrap gap-2">{project.tags.map(t=><span key={t} className="rounded-full bg-white/5 px-3 py-1 text-[12px] text-white/55">{t}</span>)}</div>}
        <p className="mt-4 text-xs text-white/35">This is how the popup looks when someone clicks the project on the site.</p>
      </div>
    </div>
  );
}

function ImageField({label,value,onChange,token}:{label:string;value:string;onChange:(v:string)=>void;token:string|null}){
  const ref=useRef<HTMLInputElement>(null);
  const [up,setUp]=useState(false);
  const [err,setErr]=useState("");
  const onFile=async(e:React.ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];e.target.value="";
    if(!file||!token)return;setUp(true);setErr("");
    const res=await uploadImageToGitHub(token,file);setUp(false);
    if(res.error){setErr(res.error);return;}
    onChange(res.path);
  };
  return(
    <div>
      <label className={lb}>{label}</label>
      <div className="flex flex-wrap items-start gap-3">
        {value?<img src={value} alt="" className="h-16 w-16 rounded-lg border border-white/10 object-cover bg-black/40"/>:<div className="flex h-16 w-16 items-center justify-center rounded-lg border border-dashed border-white/15 text-[10px] text-white/30">No img</div>}
        <div className="min-w-[180px] flex-1 space-y-1.5">
          <input className={ic} value={value} onChange={e=>onChange(e.target.value)} placeholder="/images/file.png"/>
          <div className="flex gap-2">
            <button type="button" disabled={!token||up} onClick={()=>ref.current?.click()} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 hover:bg-white/5 disabled:opacity-50">{up?"Uploading…":"Upload"}</button>
          </div>
          {err&&<p className="text-xs text-red-400">{err}</p>}
        </div>
      </div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={onFile}/>
    </div>
  );
}

function GalleryAddButton({token,onAdd}:{token:string|null;onAdd:(path:string)=>void}){
  const ref=useRef<HTMLInputElement>(null);
  const [up,setUp]=useState(false);
  const [path,setPath]=useState("");
  const [err,setErr]=useState("");
  const onFile=async(e:React.ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];e.target.value="";
    if(!file||!token)return;setUp(true);setErr("");
    const res=await uploadImageToGitHub(token,file);setUp(false);
    if(res.error){setErr(res.error);return;}
    onAdd(res.path);
  };
  return(
    <div className="flex flex-wrap items-end gap-2">
      <div className="min-w-[180px] flex-1">
        <input className={ic} value={path} onChange={e=>setPath(e.target.value)} placeholder="/images/extra.png"/>
      </div>
      <button type="button" className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70 hover:bg-white/5" onClick={()=>{if(path.trim()){onAdd(path.trim());setPath("");}}}>Add path</button>
      <button type="button" disabled={!token||up} onClick={()=>ref.current?.click()} className="rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70 hover:bg-white/5 disabled:opacity-50">{up?"Uploading…":"Upload image"}</button>
      {err&&<p className="w-full text-xs text-red-400">{err}</p>}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={onFile}/>
    </div>
  );
}

export default function Admin(){
  const [token,setToken]=useState<string|null>(null);
  const [user,setUser]=useState<{login?:string}|null>(null);
  const [section,setSection]=useState<Sid>("dashboard");
  const [cms,setCms]=useState<CMSData>(defaultCMS);
  const [loaded,setLoaded]=useState(false);
  const [saving,setSaving]=useState(false);
  const [message,setMessage]=useState("");
  const [mediaList,setMediaList]=useState<{path:string;sha?:string}[]>([]);
  const [removing,setRemoving]=useState<string|null>(null);
  const [mediaUp,setMediaUp]=useState(false);
  const [previewProject,setPreviewProject]=useState<ProjectItem|null>(null);
  const mediaRef=useRef<HTMLInputElement>(null);

  useEffect(()=>{
    const p=new URLSearchParams(window.location.search);
    const t=p.get("token");
    if(t){localStorage.setItem("gh_token",t);setToken(t);window.history.replaceState({},"","/admin");}
    else{const s=localStorage.getItem("gh_token");if(s)setToken(s);}
  },[]);
  useEffect(()=>{
    if(!token)return;
    fetch("https://api.github.com/user",{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>r.json()).then(u=>{if(u.login)setUser(u);else{localStorage.removeItem("gh_token");setToken(null);}})
      .catch(()=>{localStorage.removeItem("gh_token");setToken(null);});
  },[token]);
  useEffect(()=>{
    fetch("/content/cms.json",{cache:"no-store"}).then(r=>r.ok?r.json():null)
      .then(j=>{if(j)setCms({...defaultCMS,...j,site:{...defaultCMS.site,...j.site}});setLoaded(true);})
      .catch(()=>setLoaded(true));
  },[]);

  useEffect(()=>{
    if(!token||section!=="media")return;
    fetch(`https://api.github.com/repos/${REPO}/contents/${IMAGES_DIR}`,{headers:{Authorization:`Bearer ${token}`}})
      .then(r=>r.ok?r.json():[]).then(arr=>{
        if(!Array.isArray(arr))return;
        const names=arr.filter((f:any)=>f.type==="file"&&f.name).map((f:any)=>({path:`/images/${f.name}`,sha:f.sha as string|undefined}));
        if(names.length)setMediaList(names);
      }).catch(()=>{});
  },[token,section]);

  const patch=<K extends keyof CMSData>(k:K,v:CMSData[K])=>setCms(p=>({...p,[k]:v}));
  const sectionVisible=(id:Sid):boolean|null=>{
    if(id==="hero")return cms.hero.enabled;
    if(id==="stats")return cms.statsEnabled!==false;
    if(id==="about")return cms.about.enabled;
    if(id==="projects")return cms.projects.enabled;
    if(id==="skills")return cms.skills.enabled;
    if(id==="experience")return cms.experience.enabled;
    if(id==="cta")return cms.cta.enabled;
    if(id==="contact")return cms.contact.enabled;
    if(id==="footer")return cms.footer.enabled;
    return null;
  };
  const setSectionVisible=(id:Sid,on:boolean)=>{
    if(id==="hero")patch("hero",{...cms.hero,enabled:on});
    else if(id==="stats")setCms(p=>({...p,statsEnabled:on}));
    else if(id==="about")patch("about",{...cms.about,enabled:on});
    else if(id==="projects")patch("projects",{...cms.projects,enabled:on});
    else if(id==="skills")patch("skills",{...cms.skills,enabled:on});
    else if(id==="experience")patch("experience",{...cms.experience,enabled:on});
    else if(id==="cta")patch("cta",{...cms.cta,enabled:on});
    else if(id==="contact")patch("contact",{...cms.contact,enabled:on});
    else if(id==="footer")patch("footer",{...cms.footer,enabled:on});
  };
  const publish=useCallback(async()=>{
    if(!token)return;setSaving(true);setMessage("");
    try{
      const get=await fetch(`https://api.github.com/repos/${REPO}/contents/${CMS_PATH}`,{headers:{Authorization:`Bearer ${token}`}});
      let sha:string|undefined;if(get.ok)sha=(await get.json()).sha;
      const content=btoa(unescape(encodeURIComponent(JSON.stringify(cms,null,2))));
      const put=await fetch(`https://api.github.com/repos/${REPO}/contents/${CMS_PATH}`,{
        method:"PUT",headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},
        body:JSON.stringify({message:"CMS: update via admin",content,sha,branch:"main"}),
      });
      setMessage(put.ok?"Published! Site updates in 1-2 min.":"Publish failed.");
    }catch(e){setMessage(e instanceof Error?e.message:"Error");}
    setSaving(false);
  },[token,cms]);

  if(!token||!user)return(
    <div className="flex min-h-screen items-center justify-center bg-[#0b0f19] px-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#121826] p-8 text-center">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white">AB</div>
        <h1 className="text-2xl font-bold text-white">Portfolio CMS</h1>
        <p className="mt-2 text-sm text-white/50">Login with GitHub to manage content</p>
        <button onClick={()=>window.location.href="/api/auth/login"} className="mt-8 w-full rounded-xl bg-white px-6 py-3.5 font-semibold text-black">Login with GitHub</button>
      </div>
    </div>
  );
  if(!loaded)return <div className="flex min-h-screen items-center justify-center bg-[#0b0f19]"><div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"/></div>;

  return(
    <div className="flex min-h-screen bg-[#0b0f19] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-white/8 bg-[#121826]">
        <div className="flex items-center gap-2 px-4 py-5"><div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold">AB</div><span className="text-sm font-semibold">CMS</span></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          {NAV.map(i=>{
            const vis=sectionVisible(i.id);
            return (
              <div key={i.id} className={`flex items-center rounded-lg pr-1 ${section===i.id?"bg-white/10":"hover:bg-white/5"}`}>
                <button onClick={()=>setSection(i.id)} className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left text-sm ${section===i.id?"text-white":"text-white/50"}`}>{i.label}</button>
                {vis!==null && (
                  <button
                    type="button"
                    title={vis?"Hide on site":"Show on site"}
                    onClick={()=>setSectionVisible(i.id,!vis)}
                    className={`relative h-5 w-9 shrink-0 rounded-full transition ${vis?"bg-emerald-500":"bg-white/15"}`}
                    aria-label={vis?"Hide "+i.label:"Show "+i.label}
                  >
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${vis?"left-4":"left-0.5"}`}/>
                  </button>
                )}
              </div>
            );
          })}
        </nav>
        <div className="border-t border-white/8 p-3">
          <p className="mb-1 truncate text-xs text-white/40">@{user.login}</p>
          <button onClick={()=>{localStorage.removeItem("gh_token");setToken(null);setUser(null);}} className="text-sm text-red-400">Logout</button>
        </div>
      </aside>
      <div className="ml-56 flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/8 bg-[#0b0f19]/90 px-6 py-4 backdrop-blur">
          <h1 className="text-lg font-semibold capitalize">{section}</h1>
          <button onClick={publish} disabled={saving} className={btn}>{saving?"Publishing...":"Publish"}</button>
        </header>
        <main className="flex-1 overflow-y-auto px-6 py-6">
          {message&&<div className="mb-4 rounded-lg border border-white/10 bg-[#121826] px-4 py-3 text-sm">{message}</div>}
          {section==="dashboard"&&(
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[["Projects",cms.projects.items.length],["Skills",cms.skills.items.length],["Experience",cms.experience.items.length],["Stats",cms.stats.length]].map(([l,v])=>(
                  <div key={String(l)} className="rounded-xl border border-white/8 bg-[#121826] p-5"><p className="text-3xl font-bold">{v}</p><p className="mt-1 text-sm text-white/45">{l}</p></div>
                ))}
              </div>
              <C title="Page sections — show or hide">
                <p className="text-sm text-white/45">Hidden sections stay in the CMS but do not appear on the live site. Publish after changing.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {[
                    ["Hero", cms.hero.enabled, (v:boolean)=>patch("hero",{...cms.hero,enabled:v})],
                    ["Stats", cms.statsEnabled!==false, (v:boolean)=>setCms(p=>({...p,statsEnabled:v}))],
                    ["About", cms.about.enabled, (v:boolean)=>patch("about",{...cms.about,enabled:v})],
                    ["Contact info", cms.contactInfo.enabled, (v:boolean)=>patch("contactInfo",{...cms.contactInfo,enabled:v})],
                    ["Projects", cms.projects.enabled, (v:boolean)=>patch("projects",{...cms.projects,enabled:v})],
                    ["Skills", cms.skills.enabled, (v:boolean)=>patch("skills",{...cms.skills,enabled:v})],
                    ["Experience", cms.experience.enabled, (v:boolean)=>patch("experience",{...cms.experience,enabled:v})],
                    ["CTA", cms.cta.enabled, (v:boolean)=>patch("cta",{...cms.cta,enabled:v})],
                    ["Contact form", cms.contact.enabled, (v:boolean)=>patch("contact",{...cms.contact,enabled:v})],
                    ["Footer", cms.footer.enabled, (v:boolean)=>patch("footer",{...cms.footer,enabled:v})],
                  ].map(([label,on,set])=>(
                    <div key={String(label)} className="flex items-center justify-between rounded-lg border border-white/8 bg-[#0b0f19] px-3 py-2.5">
                      <span className="text-sm">{String(label)}</span>
                      <ShowHide on={Boolean(on)} onChange={set as (v:boolean)=>void}/>
                    </div>
                  ))}
                </div>
              </C>
            </div>
          )}

          {section==="media"&&(
            <div className="space-y-4">
              <C title="Media library">
                <p className="text-sm text-white/50">Upload → GitHub <code className="text-white/70">public/images/</code>. Max 4MB.</p>
                <button className={btn} disabled={mediaUp} onClick={()=>mediaRef.current?.click()}>{mediaUp?"Uploading…":"+ Upload image"}</button>
                <input ref={mediaRef} type="file" accept="image/*" className="hidden" onChange={async e=>{
                  const file=e.target.files?.[0];e.target.value="";
                  if(!file||!token)return;setMediaUp(true);setMessage("");
                  const res=await uploadImageToGitHub(token,file);setMediaUp(false);
                  if(res.error){setMessage(res.error);return;}
                  setMediaList(prev=>prev.some(m=>m.path===res.path)?prev:[{path:res.path},...prev]);
                  setMessage("Uploaded "+res.path);
                }}/>
              </C>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {mediaList.map(item=>(
                  <div key={item.path} className="overflow-hidden rounded-xl border border-white/8 bg-[#121826]">
                    <div className="aspect-square bg-black/40"><img src={item.path} alt="" className="h-full w-full object-cover"/></div>
                    <div className="p-2 space-y-1">
                      <p className="truncate text-[11px] text-white/70">{item.path}</p>
                      <button type="button" className="w-full rounded-lg border border-white/15 px-2 py-1 text-[10px] text-white/70" onClick={()=>{navigator.clipboard?.writeText(item.path);setMessage("Copied: "+item.path);}}>Copy path</button>
                      <button type="button" disabled={removing===item.path} className="w-full rounded-lg border border-red-500/40 px-2 py-1 text-[10px] text-red-400 hover:bg-red-500/10 disabled:opacity-50" onClick={async()=>{
                        if(!token)return;
                        if(!confirm("Remove this image from the site?"))return;
                        setRemoving(item.path);setMessage("");
                        const res=await deleteImageFromGitHub(token,item.path,item.sha);
                        setRemoving(null);
                        if(!res.ok){setMessage(res.error||"Remove failed");return;}
                        setMediaList(prev=>prev.filter(m=>m.path!==item.path));
                        setMessage("Removed "+item.path);
                      }}>{removing===item.path?"Removing…":"Remove"}</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {section==="site"&&(
            <C title="Site Settings">
              <div className="grid gap-4 sm:grid-cols-2">
                <F label="Site name"><input className={ic} value={cms.site.siteName} onChange={e=>patch("site",{...cms.site,siteName:e.target.value})}/></F>
                <F label="Logo text"><input className={ic} value={cms.site.logoText} onChange={e=>patch("site",{...cms.site,logoText:e.target.value})}/></F>
                <F label="Tagline"><input className={ic} value={cms.site.tagline} onChange={e=>patch("site",{...cms.site,tagline:e.target.value})}/></F>
                <F label="Email"><input className={ic} value={cms.site.email} onChange={e=>patch("site",{...cms.site,email:e.target.value})}/></F>
                <F label="Phone"><input className={ic} value={cms.site.phone} onChange={e=>patch("site",{...cms.site,phone:e.target.value})}/></F>
                <F label="Location"><input className={ic} value={cms.site.location} onChange={e=>patch("site",{...cms.site,location:e.target.value})}/></F>
              </div>
            </C>
          )}

          {section==="seo"&&(
            <C title="SEO">
              <F label="SEO Title"><input className={ic} value={cms.site.seoTitle} onChange={e=>patch("site",{...cms.site,seoTitle:e.target.value})}/></F>
              <F label="SEO Description"><textarea className={ic} rows={3} value={cms.site.seoDescription} onChange={e=>patch("site",{...cms.site,seoDescription:e.target.value})}/></F>
              <ImageField label="OG Image" value={cms.site.ogImage} token={token} onChange={v=>patch("site",{...cms.site,ogImage:v})}/>
            </C>
          )}

          {section==="navigation"&&(
            <C title="Navigation">
              {cms.navigation.map((n,i)=>(
                <div key={n.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-[#0b0f19] p-3">
                  <input className={ic+" max-w-[120px]"} value={n.label} onChange={e=>{const nav=[...cms.navigation];nav[i]={...n,label:e.target.value};patch("navigation",nav);}}/>
                  <input className={ic+" max-w-[100px]"} value={n.href} onChange={e=>{const nav=[...cms.navigation];nav[i]={...n,href:e.target.value};patch("navigation",nav);}}/>
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={n.enabled} onChange={e=>{const nav=[...cms.navigation];nav[i]={...n,enabled:e.target.checked};patch("navigation",nav);}}/> On</label>
                </div>
              ))}
            </C>
          )}

          {section==="socials"&&(
            <C title="Socials">
              {cms.socials.map((s,i)=>(
                <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-[#0b0f19] p-3">
                  <input className={ic+" max-w-[100px]"} value={s.platform} onChange={e=>{const arr=[...cms.socials];arr[i]={...s,platform:e.target.value};patch("socials",arr);}}/>
                  <input className={ic+" flex-1"} value={s.url} onChange={e=>{const arr=[...cms.socials];arr[i]={...s,url:e.target.value};patch("socials",arr);}}/>
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" checked={s.enabled} onChange={e=>{const arr=[...cms.socials];arr[i]={...s,enabled:e.target.checked};patch("socials",arr);}}/> On</label>
                </div>
              ))}
            </C>
          )}

          {section==="hero"&&(
            <C title="Hero">
              <ShowHide on={cms.hero.enabled} onChange={v=>patch("hero",{...cms.hero,enabled:v})}/>
              <F label="Greeting"><input className={ic} value={cms.hero.greeting} onChange={e=>patch("hero",{...cms.hero,greeting:e.target.value})}/></F>
              <F label="Headline line 1"><input className={ic} value={cms.hero.headlineLine1} onChange={e=>patch("hero",{...cms.hero,headlineLine1:e.target.value})}/></F>
              <F label="Headline highlight"><input className={ic} value={cms.hero.headlineHighlight} onChange={e=>patch("hero",{...cms.hero,headlineHighlight:e.target.value})}/></F>
              <F label="Headline line 2"><input className={ic} value={cms.hero.headlineLine2} onChange={e=>patch("hero",{...cms.hero,headlineLine2:e.target.value})}/></F>
              <F label="Description"><textarea className={ic} rows={3} value={cms.hero.description} onChange={e=>patch("hero",{...cms.hero,description:e.target.value})}/></F>
              <ImageField label="Hero image" value={cms.hero.image} token={token} onChange={v=>patch("hero",{...cms.hero,image:v})}/>
            </C>
          )}

          {section==="stats"&&(
            <C title="Stats">
              <ShowHide on={cms.statsEnabled!==false} onChange={v=>setCms(p=>({...p,statsEnabled:v}))}/>
              {cms.stats.map((s,i)=>(
                <div key={s.id} className="grid gap-2 sm:grid-cols-3">
                  <input className={ic} value={s.value} onChange={e=>{const arr=[...cms.stats];arr[i]={...s,value:e.target.value};patch("stats",arr);}} placeholder="Value"/>
                  <input className={ic} value={s.label} onChange={e=>{const arr=[...cms.stats];arr[i]={...s,label:e.target.value};patch("stats",arr);}} placeholder="Label"/>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.enabled} onChange={e=>{const arr=[...cms.stats];arr[i]={...s,enabled:e.target.checked};patch("stats",arr);}}/> Enabled</label>
                </div>
              ))}
            </C>
          )}

          {section==="about"&&(
            <C title="About">
              <ShowHide on={cms.about.enabled} onChange={v=>patch("about",{...cms.about,enabled:v})}/>
              <F label="Badge"><input className={ic} value={cms.about.badge} onChange={e=>patch("about",{...cms.about,badge:e.target.value})}/></F>
              <F label="Heading"><input className={ic} value={cms.about.heading} onChange={e=>patch("about",{...cms.about,heading:e.target.value})}/></F>
              <F label="Paragraphs (one per line)"><textarea className={ic} rows={4} value={cms.about.paragraphs.join("\n")} onChange={e=>patch("about",{...cms.about,paragraphs:e.target.value.split("\n")})}/></F>
              <ImageField label="About image" value={cms.about.image} token={token} onChange={v=>patch("about",{...cms.about,image:v})}/>
            </C>
          )}

          {section==="projects"&&(
            <div className="space-y-4">
              <C title="Projects section">
                <ShowHide on={cms.projects.enabled} onChange={v=>patch("projects",{...cms.projects,enabled:v})}/>
                <F label="Badge"><input className={ic} value={cms.projects.badge} onChange={e=>patch("projects",{...cms.projects,badge:e.target.value})}/></F>
                <F label="Heading"><input className={ic} value={cms.projects.heading} onChange={e=>patch("projects",{...cms.projects,heading:e.target.value})}/></F>
                <p className="text-xs text-white/40">Clicking a project on the site opens a popup with the image and full description. There is no external link.</p>
              </C>

              <C title="Categories / Tabs (filter buttons on site)">
                <p className="text-xs text-white/40 mb-2">These appear as filter tabs (All, UI/UX, Graphic…). Edit names, add new tabs, or hide ones you don’t need. Use the slug in project Category field.</p>
                {(cms.projects.categories || []).sort((a,b)=>a.order-b.order).map((cat) => (
                  <div key={cat.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-[#0b0f19] p-3">
                    <input className={ic+" max-w-[140px]"} value={cat.label} onChange={e=>{
                      const cats=[...cms.projects.categories];
                      const i=cats.findIndex(c=>c.id===cat.id);
                      if(i>=0){cats[i]={...cat,label:e.target.value};patch("projects",{...cms.projects,categories:cats});}
                    }} placeholder="Label (shown on tab)"/>
                    <input className={ic+" max-w-[120px]"} value={cat.slug} onChange={e=>{
                      const cats=[...cms.projects.categories];
                      const i=cats.findIndex(c=>c.id===cat.id);
                      if(i>=0){cats[i]={...cat,slug:e.target.value.toLowerCase().replace(/\s+/g,"-")};patch("projects",{...cms.projects,categories:cats});}
                    }} placeholder="slug"/>
                    <label className="flex items-center gap-1 text-xs whitespace-nowrap">
                      <input type="checkbox" checked={cat.enabled} onChange={e=>{
                        const cats=[...cms.projects.categories];
                        const i=cats.findIndex(c=>c.id===cat.id);
                        if(i>=0){cats[i]={...cat,enabled:e.target.checked};patch("projects",{...cms.projects,categories:cats});}
                      }}/> Show
                    </label>
                    {cat.slug !== "all" && (
                      <button type="button" className="text-xs text-red-400" onClick={()=>{
                        if(!confirm("Remove this category tab?"))return;
                        patch("projects",{...cms.projects,categories:cms.projects.categories.filter(c=>c.id!==cat.id)});
                      }}>Delete</button>
                    )}
                  </div>
                ))}
                <button type="button" className={btn} onClick={()=>{
                  const id="cat"+Date.now();
                  const slug="new-category";
                  patch("projects",{...cms.projects,categories:[...(cms.projects.categories||[]),{id,label:"New Category",slug,order:(cms.projects.categories||[]).length,enabled:true}]});
                }}>+ Add category / tab</button>
              </C>

              <button className={btn} onClick={()=>patch("projects",{...cms.projects,items:[...cms.projects.items,{id:"p"+Date.now(),title:"New project",shortDescription:"",fullDescription:"",category:(cms.projects.categories.find(c=>c.slug!=="all")||{slug:"uiux"}).slug,type:"",image:"",imageAlt:"",gallery:[],tags:[],technologies:[],liveUrl:"",githubUrl:"",client:"",date:"",featured:false,published:true,order:cms.projects.items.length}]})}>+ Add Project</button>
              {cms.projects.items.map((p,idx)=>(
                <C key={p.id} title={p.title}>
                  <F label="Title"><input className={ic} value={p.title} onChange={e=>{const items=[...cms.projects.items];items[idx]={...p,title:e.target.value};patch("projects",{...cms.projects,items});}}/></F>
                  <F label="Category">
                    <select className={ic} value={p.category} onChange={e=>{const items=[...cms.projects.items];items[idx]={...p,category:e.target.value};patch("projects",{...cms.projects,items});}}>
                      {(cms.projects.categories||[]).filter(c=>c.slug!=="all" && c.enabled).map(c=>(
                        <option key={c.id} value={c.slug}>{c.label}</option>
                      ))}
                      {!(cms.projects.categories||[]).some(c=>c.slug===p.category) && p.category && (
                        <option value={p.category}>{p.category}</option>
                      )}
                    </select>
                  </F>
                  <ImageField label="Project image (card / cover)" value={p.image} token={token} onChange={v=>{const items=[...cms.projects.items];items[idx]={...p,image:v};patch("projects",{...cms.projects,items});}}/>
                  <div>
                    <label className={lb}>Gallery images (shown in View details popup)</label>
                    <div className="space-y-2">
                      {(p.gallery || []).map((gSrc, gIdx) => (
                        <div key={gSrc + gIdx} className="flex items-center gap-3 rounded-lg border border-white/10 bg-[#0b0f19] p-2">
                          <img src={gSrc} alt="" className="h-12 w-16 rounded object-contain bg-black/40"/>
                          <input className={ic + " flex-1"} value={gSrc} onChange={e=>{
                            const items=[...cms.projects.items];
                            const gallery=[...(p.gallery||[])];
                            gallery[gIdx]=e.target.value;
                            items[idx]={...p,gallery};
                            patch("projects",{...cms.projects,items});
                          }}/>
                          <button type="button" className="rounded-lg border border-red-500/40 px-2 py-1 text-[11px] text-red-400 hover:bg-red-500/10" onClick={()=>{
                            const items=[...cms.projects.items];
                            const gallery=(p.gallery||[]).filter((_,i)=>i!==gIdx);
                            items[idx]={...p,gallery};
                            patch("projects",{...cms.projects,items});
                          }}>Delete</button>
                        </div>
                      ))}
                      <GalleryAddButton token={token} onAdd={v=>{
                          if(!v) return;
                          const items=[...cms.projects.items];
                          const gallery=[...(p.gallery||[]), v];
                          items[idx]={...p,gallery};
                          patch("projects",{...cms.projects,items});
                        }}/>
                      <p className="text-[11px] text-white/40">Upload or paste path to add more images for the popup. Main "Project image" is used as the card thumbnail.</p>
                    </div>
                  </div>
                  <F label="Full description (shown in the popup)"><textarea className={ic} rows={5} value={p.fullDescription} onChange={e=>{const items=[...cms.projects.items];items[idx]={...p,fullDescription:e.target.value};patch("projects",{...cms.projects,items});}}/></F>
                  <F label="Type (e.g. UI Mockup)"><input className={ic} value={p.type||""} onChange={e=>{const items=[...cms.projects.items];items[idx]={...p,type:e.target.value};patch("projects",{...cms.projects,items});}}/></F>
                  <F label="Tags"><input className={ic} value={p.tags.join(", ")} onChange={e=>{const items=[...cms.projects.items];items[idx]={...p,tags:e.target.value.split(",").map(t=>t.trim()).filter(Boolean)};patch("projects",{...cms.projects,items});}}/></F>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={p.published} onChange={e=>{const items=[...cms.projects.items];items[idx]={...p,published:e.target.checked};patch("projects",{...cms.projects,items});}}/> Published</label>
                  <div className="flex gap-3">
                    <button type="button" className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80" onClick={()=>setPreviewProject({...cms.projects.items[idx]})}>Preview popup</button>
                    <button type="button" className="text-xs text-red-400" onClick={()=>patch("projects",{...cms.projects,items:cms.projects.items.filter(x=>x.id!==p.id)})}>Remove</button>
                  </div>
                </C>
              ))}
            </div>
          )}

          {section==="skills"&&(
            <C title="Skills">
              <ShowHide on={cms.skills.enabled} onChange={v=>patch("skills",{...cms.skills,enabled:v})}/>
              {cms.skills.items.map((s,i)=>(
                <div key={s.id} className="grid gap-2 sm:grid-cols-3">
                  <input className={ic} value={s.name} onChange={e=>{const arr=[...cms.skills.items];arr[i]={...s,name:e.target.value};patch("skills",{...cms.skills,items:arr});}} placeholder="Name"/>
                  <input className={ic} value={s.category} onChange={e=>{const arr=[...cms.skills.items];arr[i]={...s,category:e.target.value};patch("skills",{...cms.skills,items:arr});}} placeholder="Category"/>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={s.enabled} onChange={e=>{const arr=[...cms.skills.items];arr[i]={...s,enabled:e.target.checked};patch("skills",{...cms.skills,items:arr});}}/> On</label>
                </div>
              ))}
              <button className={btn} onClick={()=>patch("skills",{...cms.skills,items:[...cms.skills.items,{id:"sk"+Date.now(),name:"New skill",category:"Design",color:"#8b7cff",icon:"",enabled:true,order:cms.skills.items.length}]})}>+ Add skill</button>
            </C>
          )}

          {section==="experience"&&(
            <C title="Experience">
              <ShowHide on={cms.experience.enabled} onChange={v=>patch("experience",{...cms.experience,enabled:v})}/>
              {cms.experience.items.map((e,i)=>(
                <div key={e.id} className="space-y-2 rounded-lg border border-white/8 bg-[#0b0f19] p-3">
                  <input className={ic} value={e.title} onChange={ev=>{const arr=[...cms.experience.items];arr[i]={...e,title:ev.target.value};patch("experience",{...cms.experience,items:arr});}} placeholder="Title"/>
                  <input className={ic} value={e.company} onChange={ev=>{const arr=[...cms.experience.items];arr[i]={...e,company:ev.target.value};patch("experience",{...cms.experience,items:arr});}} placeholder="Company"/>
                  <input className={ic} value={e.period} onChange={ev=>{const arr=[...cms.experience.items];arr[i]={...e,period:ev.target.value};patch("experience",{...cms.experience,items:arr});}} placeholder="Period"/>
                  <textarea className={ic} rows={2} value={e.description} onChange={ev=>{const arr=[...cms.experience.items];arr[i]={...e,description:ev.target.value};patch("experience",{...cms.experience,items:arr});}} placeholder="Description"/>
                  <div className="flex gap-2">
                    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={e.enabled} onChange={ev=>{const arr=[...cms.experience.items];arr[i]={...e,enabled:ev.target.checked};patch("experience",{...cms.experience,items:arr});}}/> Enabled</label>
                    <button type="button" className="text-xs text-red-400" onClick={()=>patch("experience",{...cms.experience,items:cms.experience.items.filter(x=>x.id!==e.id)})}>Remove</button>
                  </div>
                </div>
              ))}
              <button className={btn} onClick={()=>patch("experience",{...cms.experience,items:[...cms.experience.items,{id:"e"+Date.now(),title:"New role",company:"Company",employmentType:"",period:"",startDate:"",endDate:"",isCurrent:false,description:"",responsibilities:[],technologies:[],location:"",companyUrl:"",logo:"",enabled:true,order:cms.experience.items.length}]})}>+ Add experience</button>
            </C>
          )}
          {section==="cta"&&(
            <C title="CTA">
              <ShowHide on={cms.cta.enabled} onChange={v=>patch("cta",{...cms.cta,enabled:v})}/>
              <F label="Heading"><input className={ic} value={cms.cta.heading} onChange={e=>patch("cta",{...cms.cta,heading:e.target.value})}/></F>
              <F label="Description"><input className={ic} value={cms.cta.description} onChange={e=>patch("cta",{...cms.cta,description:e.target.value})}/></F>
              <F label="Button"><input className={ic} value={cms.cta.button.text} onChange={e=>patch("cta",{...cms.cta,button:{...cms.cta.button,text:e.target.value}})}/></F>
            </C>
          )}
          {section==="contact"&&(
            <C title="Contact">
              <ShowHide on={cms.contact.enabled} onChange={v=>patch("contact",{...cms.contact,enabled:v})}/>
              <F label="Heading"><input className={ic} value={cms.contact.heading} onChange={e=>patch("contact",{...cms.contact,heading:e.target.value})}/></F>
              <F label="Highlight"><input className={ic} value={cms.contact.headingHighlight} onChange={e=>patch("contact",{...cms.contact,headingHighlight:e.target.value})}/></F>
              <F label="Description"><textarea className={ic} rows={2} value={cms.contact.description} onChange={e=>patch("contact",{...cms.contact,description:e.target.value})}/></F>
            </C>
          )}
          {section==="footer"&&(
            <C title="Footer">
              <ShowHide on={cms.footer.enabled} onChange={v=>patch("footer",{...cms.footer,enabled:v})}/>
              <F label="Copyright"><input className={ic} value={cms.footer.copyright} onChange={e=>patch("footer",{...cms.footer,copyright:e.target.value})}/></F>
            </C>
          )}
        </main>
      </div>
      {previewProject && <ProjectPreview project={previewProject} onClose={()=>setPreviewProject(null)}/>}
    </div>
  );
}
