import { useState, useEffect, useCallback, useRef } from "react";
import { supabase, IS_RECOVERY } from "../lib/supabase";
import {
  AlertTriangle, Phone, MapPin, Users,
  Shield, Home as HomeIcon, Map, Heart, BookText, User, ChevronRight,
  Bell, Lock, LogOut, Plus, Star, Send, Eye, EyeOff,
  Check, Navigation, PhoneCall, Settings,
  MessageSquare, Info, Search, ArrowLeft,
  Calendar, Trash2, HelpCircle, CheckCircle,
  Battery, Wifi, Signal, Radio
} from "lucide-react";

// ─── CSS keyframes ────────────────────────────────────────────────────────────
const CSS = `
  *{-webkit-tap-highlight-color:transparent;box-sizing:border-box;}
  ::-webkit-scrollbar{display:none;}
  input,textarea,button{font-family:inherit;}
  @keyframes pulse-ring{
    0%{box-shadow:0 12px 48px rgba(237,118,136,.35),0 0 0 0 rgba(237,118,136,0);}
    50%{box-shadow:0 16px 64px rgba(237,118,136,.55),0 0 0 18px rgba(237,118,136,.09);}
    100%{box-shadow:0 12px 48px rgba(237,118,136,.35),0 0 0 0 rgba(237,118,136,0);}
  }
  @keyframes glow-g{0%,100%{box-shadow:0 0 12px rgba(233,133,153,.45);}50%{box-shadow:0 0 28px rgba(233,133,153,.75);}}
  @keyframes fade-up{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:translateY(0);}}
  @keyframes slide-r{from{opacity:0;transform:translateX(20px);}to{opacity:1;transform:translateX(0);}}
  @keyframes toast-pop{from{opacity:0;transform:translateY(16px) scale(.93);}to{opacity:1;transform:translateY(0) scale(1);}}
  @keyframes dot-blink{0%,100%{opacity:1;}50%{opacity:.3;}}
  .screen{animation:fade-up .26s ease-out;}
  .slide{animation:slide-r .24s ease-out;}
  .epulse{animation:pulse-ring 2.4s ease-in-out infinite;}
  .gglow{animation:glow-g 2s ease-in-out infinite;}
  @media (max-width:600px){input,textarea,select{font-size:16px!important}}
`;

// ─── Tokens ───────────────────────────────────────────────────────────────────
const T = {
  bg:    "#FFF5F7", c1:"#FFFFFF", c2:"#FFF0F3", c3:"#FFE4EC",
  bdr:   "rgba(255,166,184,0.22)", bdrB:"rgba(233,133,153,0.38)",
  gray:  "#9087A0", blue:"#5C7D8F", lilac:"#FFA6B8",
  green: "#E98599", red:"#ED7688", redD:"#C95570", white:"#2A1F28",
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────
type Screen =
  | "ob1" | "ob2" | "ob3"
  | "login" | "register" | "recover" | "newpass"
  | "home" | "emergency"
  | "contacts" | "accompany"
  | "map" | "support" | "cdetail"
  | "diary" | "dnew"
  | "fcall" | "dmode"
  | "profile" | "settings" | "feedback";

type Tab = "home" | "map" | "support" | "diary" | "profile";

// ─── Toast ────────────────────────────────────────────────────────────────────
interface IToast { id: number; msg: string; type: "ok" | "info" | "warn"; }
let _tid = 0;
let _add: ((t: Omit<IToast,"id">) => void) | null = null;
const toast = {
  ok:   (m: string) => _add?.({ msg:m, type:"ok" }),
  info: (m: string) => _add?.({ msg:m, type:"info" }),
  warn: (m: string) => _add?.({ msg:m, type:"warn" }),
};

function Toasts() {
  const [list, setList] = useState<IToast[]>([]);
  _add = useCallback((t) => {
    const id = ++_tid;
    setList(l => [...l, { ...t, id }]);
    setTimeout(() => setList(l => l.filter(x => x.id !== id)), 3100);
  }, []);
  const col: Record<IToast["type"],string> = { ok:T.green, info:T.blue, warn:T.red };
  return (
    <div style={{ position:"absolute", bottom:90, left:16, right:16, zIndex:999, display:"flex", flexDirection:"column", gap:8, pointerEvents:"none" }}>
      {list.map(t => (
        <div key={t.id} style={{ background:"rgba(255,255,255,.97)", border:`1px solid ${col[t.type]}55`, borderLeft:`3px solid ${col[t.type]}`, borderRadius:14, padding:"12px 16px", animation:"toast-pop .28s ease-out", display:"flex", gap:10, alignItems:"center", boxShadow:"0 4px 20px rgba(42,31,40,.12)" }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background:col[t.type], flexShrink:0 }}/>
          <span style={{ color:T.white, fontSize:13, fontWeight:500 }}>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Primitives ───────────────────────────────────────────────────────────────
function SBar({ dim }: { dim?: boolean }) {
  const c = dim ? "rgba(255,255,255,.65)" : T.white;
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"14px 22px 8px", flexShrink:0 }}>
      <span style={{ fontSize:13, fontWeight:700, color:c }}>9:41</span>
      <div style={{ display:"flex", gap:5, alignItems:"center", color:c }}>
        <Signal size={13}/><Wifi size={13}/><Battery size={13}/>
      </div>
    </div>
  );
}

function Back({ onBack, dim }: { onBack:()=>void; dim?:boolean }) {
  return (
    <button onClick={onBack} style={{ display:"flex", alignItems:"center", gap:6, color:dim?"rgba(255,255,255,.75)":T.blue, background:"none", border:"none", cursor:"pointer", padding:"4px 0", fontSize:14, fontWeight:500 }}>
      <ArrowLeft size={18}/>Voltar
    </button>
  );
}

type BtnV = "primary"|"secondary"|"danger"|"ghost"|"soft";
function Btn({ label, onClick, icon, v="primary", disabled, sx }: {
  label:string; onClick?:()=>void; icon?:React.ReactNode;
  v?:BtnV; disabled?:boolean; sx?:React.CSSProperties;
}) {
  const vs: Record<BtnV, React.CSSProperties> = {
    primary:   { background:T.green,                         color:"#FFFFFF",  border:"none", fontWeight:800 },
    secondary: { background:"transparent",                   color:T.green,    border:`1.5px solid ${T.bdrB}` },
    danger:    { background:"rgba(237,118,136,.12)",          color:T.red,      border:"1.5px solid rgba(237,118,136,.30)" },
    ghost:     { background:"transparent",                   color:T.gray,     border:`1px solid ${T.bdr}` },
    soft:      { background:"rgba(233,133,153,.10)",         color:T.green,    border:"1px solid rgba(233,133,153,.26)" },
  };
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:9, padding:"16px 24px", borderRadius:15, fontSize:15, cursor:disabled?"not-allowed":"pointer", width:"100%", opacity:disabled?.45:1, transition:"opacity .2s", ...vs[v], ...sx }}>
      {icon}{label}
    </button>
  );
}

function Fld({ label, type="text", placeholder, value, onChange, iconL, note }: {
  label?:string; type?:string; placeholder?:string;
  value?:string; onChange?:(v:string)=>void; iconL?:React.ReactNode; note?:string;
}) {
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
      {label && <label style={{ color:T.blue, fontSize:13, fontWeight:600 }}>{label}</label>}
      <div style={{ position:"relative" }}>
        {iconL && <div style={{ position:"absolute", left:15, top:"50%", transform:"translateY(-50%)", color:T.gray, pointerEvents:"none" }}>{iconL}</div>}
        <input type={type} placeholder={placeholder} value={value} onChange={e=>onChange?.(e.target.value)}
          style={{ width:"100%", padding:iconL?"14px 14px 14px 46px":"14px 16px", background:"rgba(255,166,184,.08)", border:"1px solid rgba(255,166,184,.25)", borderRadius:13, color:T.white, fontSize:15, outline:"none" }}/>
      </div>
      {note && <p style={{ color:T.gray, fontSize:11, margin:"2px 0 0", lineHeight:1.5 }}>{note}</p>}
    </div>
  );
}

function Crd({ children, sx, onClick }: { children:React.ReactNode; sx?:React.CSSProperties; onClick?:()=>void }) {
  return <div onClick={onClick} style={{ background:T.c1, borderRadius:18, padding:18, border:`1px solid ${T.bdr}`, cursor:onClick?"pointer":undefined, boxShadow:"0 2px 12px rgba(42,31,40,.05)", ...sx }}>{children}</div>;
}

function Chip({ label, active, onClick }: { label:string; active?:boolean; onClick?:()=>void }) {
  return (
    <button onClick={onClick} style={{ padding:"8px 18px", borderRadius:20, border:`1px solid ${active?T.green:T.bdr}`, background:active?"rgba(233,133,153,.12)":T.c1, color:active?T.green:T.gray, fontSize:12, fontWeight:600, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0, transition:"all .18s" }}>
      {label}
    </button>
  );
}

function Dots({ total, cur }: { total:number; cur:number }) {
  return (
    <div style={{ display:"flex", gap:7, justifyContent:"center" }}>
      {Array.from({length:total}).map((_,i) => (
        <div key={i} style={{ height:3, borderRadius:2, transition:"all .3s", background:i===cur?T.green:"rgba(255,166,184,.30)", width:i===cur?22:8 }}/>
      ))}
    </div>
  );
}

function SecLabel({ children }: { children:React.ReactNode }) {
  return <div style={{ fontSize:11, color:T.blue, fontWeight:700, textTransform:"uppercase", letterSpacing:1, marginBottom:10 }}>{children}</div>;
}

function PinDot({ on }: { on:boolean }) {
  return <div style={{ width:12, height:12, borderRadius:"50%", background:on?"rgba(233,133,153,.9)":"rgba(144,135,160,.18)", border:`1px solid ${on?"transparent":"rgba(144,135,160,.25)"}`, transition:"background .15s" }}/>;
}

function BNav({ tab, setTab, phone }: { tab:Tab; setTab:(t:Tab)=>void; phone?:boolean }) {
  const items: {id:Tab; icon:React.ReactNode; label:string}[] = [
    {id:"home",    icon:<HomeIcon size={22}/>,    label:"Início"},
    {id:"map",     icon:<Map size={22}/>,     label:"Mapa"},
    {id:"support", icon:<Heart size={22}/>,   label:"Apoio"},
    {id:"diary",   icon:<BookText size={22}/>,label:"Diário"},
    {id:"profile", icon:<User size={22}/>,    label:"Perfil"},
  ];
  return (
    <div style={{ flexShrink:0, background:T.c1, borderTop:`1px solid ${T.bdr}`, display:"flex", padding:phone?"10px 0 max(14px, env(safe-area-inset-bottom, 0px))":"10px 0 26px", boxShadow:"0 -4px 20px rgba(42,31,40,.06)" }}>
      {items.map(item => (
        <button key={item.id} onClick={()=>setTab(item.id)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:4, background:"none", border:"none", cursor:"pointer", color:tab===item.id?T.green:T.gray, transition:"color .2s", padding:0 }}>
          <div style={{ padding:"3px 14px", borderRadius:10, background:tab===item.id?"rgba(233,133,153,.10)":"transparent", transition:"background .2s" }}>{item.icon}</div>
          <span style={{ fontSize:10, fontWeight:600 }}>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Onboarding ───────────────────────────────────────────────────────────────
function OB1({ next }: { next:()=>void }) {
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"space-between", padding:"56px 32px 48px", minHeight:"100%", textAlign:"center" }}>
      <div/>
      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:30 }}>
        <div style={{ position:"relative" }}>
          <div style={{ width:96, height:96, borderRadius:28, background:`linear-gradient(145deg,${T.c3} 0%,${T.green} 100%)`, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:"0 0 60px rgba(233,133,153,.22),0 0 0 1px rgba(255,166,184,.20)" }}>
            <Shield size={46} color="#FFFFFF" strokeWidth={1.8}/>
          </div>
          <div className="gglow" style={{ position:"absolute", bottom:6, right:6, width:16, height:16, borderRadius:"50%", background:T.green, border:`2.5px solid ${T.bg}` }}/>
        </div>
        <div>
          <div style={{ fontSize:44, fontWeight:900, color:T.white, letterSpacing:-2, lineHeight:1 }}>eva</div>
          <div style={{ fontSize:11, color:T.blue, fontWeight:600, letterSpacing:5, textTransform:"uppercase", marginTop:7 }}>segurança e apoio</div>
        </div>
        <div style={{ width:36, height:2, borderRadius:1, background:"linear-gradient(90deg,transparent,rgba(233,133,153,.35),transparent)" }}/>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700, color:T.white, lineHeight:1.35, margin:"0 0 14px", letterSpacing:-.3 }}>Sua segurança começa<br/>com informação.</h1>
          <p style={{ fontSize:15, color:T.gray, lineHeight:1.7, margin:0 }}>O Eva reúne ferramentas de prevenção, apoio e acesso rápido a serviços para que você se sinta segura onde estiver.</p>
        </div>
      </div>
      <div style={{ width:"100%", display:"flex", flexDirection:"column", gap:14 }}>
        <Dots total={3} cur={0}/>
        <Btn label="Começar" onClick={next} sx={{ marginTop:6 }}/>
        <button style={{ background:"none", border:"none", color:T.gray, fontSize:14, cursor:"pointer", padding:"6px 0" }}>Já tenho uma conta</button>
      </div>
    </div>
  );
}

function OB2({ next, back }: { next:()=>void; back:()=>void }) {
  const fs = [
    {icon:<AlertTriangle size={24} color={T.red}/>,   title:"Emergência",  desc:"Alertas instantâneos para seus contatos",      bg:"rgba(237,118,136,.12)"},
    {icon:<Users size={24} color={T.green}/>,         title:"Contatos",    desc:"Pessoas de confiança ao seu lado",             bg:"rgba(233,133,153,.10)"},
    {icon:<MapPin size={24} color={T.blue}/>,         title:"Localização", desc:"Compartilhamento temporário e seguro",         bg:"rgba(92,125,143,.10)"},
    {icon:<Heart size={24} color={T.lilac}/>,         title:"Apoio",       desc:"Serviços e orientação especializados",         bg:"rgba(255,166,184,.12)"},
  ];
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", padding:"16px 24px 48px", minHeight:"100%", gap:26 }}>
      <Back onBack={back}/>
      <div><h1 style={{ fontSize:26, fontWeight:800, color:T.white, margin:"0 0 4px", letterSpacing:-.5 }}>Recursos principais</h1><p style={{ fontSize:14, color:T.gray, margin:0 }}>Tudo que você precisa, sempre ao alcance.</p></div>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, flex:1 }}>
        {fs.map((f,i) => (
          <div key={i} style={{ background:f.bg, borderRadius:22, padding:"22px 18px", border:`1px solid ${T.bdr}`, display:"flex", flexDirection:"column", gap:14 }}>
            <div style={{ width:46, height:46, borderRadius:14, background:"rgba(255,255,255,.55)", display:"flex", alignItems:"center", justifyContent:"center" }}>{f.icon}</div>
            <div><div style={{ color:T.white, fontWeight:700, fontSize:15, marginBottom:5 }}>{f.title}</div><div style={{ color:T.gray, fontSize:12, lineHeight:1.55 }}>{f.desc}</div></div>
          </div>
        ))}
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <Dots total={3} cur={1}/>
        <Btn label="Próximo" onClick={next}/>
      </div>
    </div>
  );
}

function OB3({ next, back }: { next:()=>void; back:()=>void }) {
  const pts = ["Localização ativa somente quando ativada por você","Diário privado protegido por autenticação","Sem venda ou compartilhamento de dados pessoais","Dados armazenados localmente quando possível"];
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", padding:"16px 24px 48px", minHeight:"100%", gap:26 }}>
      <Back onBack={back}/>
      <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:22 }}>
        <div style={{ width:68, height:68, borderRadius:22, background:"rgba(233,133,153,.10)", border:"1px solid rgba(233,133,153,.22)", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <Lock size={34} color={T.green} strokeWidth={1.8}/>
        </div>
        <div>
          <h1 style={{ fontSize:26, fontWeight:800, color:T.white, margin:"0 0 12px", letterSpacing:-.5 }}>Seus dados são importantes.</h1>
          <p style={{ fontSize:15, color:T.gray, lineHeight:1.7, margin:0 }}>O Eva solicita apenas as informações necessárias para seu funcionamento, tratadas com total privacidade.</p>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:13 }}>
          {pts.map((p,i) => (
            <div key={i} style={{ display:"flex", gap:14, alignItems:"flex-start" }}>
              <div style={{ width:22, height:22, borderRadius:7, background:"rgba(233,133,153,.12)", border:"1px solid rgba(233,133,153,.28)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:1 }}>
                <Check size={12} color={T.green}/>
              </div>
              <span style={{ color:T.white, fontSize:14, lineHeight:1.55 }}>{p}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        <Dots total={3} cur={2}/>
        <Btn label="Continuar" onClick={next}/>
      </div>
    </div>
  );
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
function Login({ next, toReg, toRecover }: { next:()=>void; toReg:()=>void; toRecover:()=>void }) {
  const [email,setEmail]=useState(""); const [pass,setPass]=useState(""); const [show,setShow]=useState(false); const [busy,setBusy]=useState(false);
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", padding:"16px 24px 48px", minHeight:"100%" }}>
      <div style={{ flex:1, display:"flex", flexDirection:"column", justifyContent:"center", gap:36 }}>
        <div>
          <div style={{ fontSize:40, fontWeight:900, color:T.white, letterSpacing:-2, lineHeight:1 }}>eva</div>
          <h1 style={{ fontSize:22, fontWeight:700, color:T.white, margin:"12px 0 4px" }}>Bem-vinda de volta</h1>
          <p style={{ fontSize:14, color:T.gray, margin:0 }}>Entre na sua conta para continuar.</p>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          <Fld label="E-mail" type="email" placeholder="seu@email.com" value={email} onChange={setEmail} iconL={<MessageSquare size={16}/>}/>
          <div style={{ display:"flex", flexDirection:"column", gap:7 }}>
            <label style={{ color:T.blue, fontSize:13, fontWeight:600 }}>Senha</label>
            <div style={{ position:"relative" }}>
              <input type={show?"text":"password"} placeholder="••••••••" value={pass} onChange={e=>setPass(e.target.value)}
                style={{ width:"100%", padding:"14px 46px 14px 16px", background:"rgba(255,166,184,.08)", border:"1px solid rgba(255,166,184,.25)", borderRadius:13, color:T.white, fontSize:15, outline:"none" }}/>
              <button onClick={()=>setShow(!show)} style={{ position:"absolute", right:14, top:"50%", transform:"translateY(-50%)", background:"none", border:"none", cursor:"pointer", color:T.gray, display:"flex" }}>
                {show?<EyeOff size={16}/>:<Eye size={16}/>}
              </button>
            </div>
          </div>
          <button onClick={toRecover} style={{ background:"none", border:"none", color:T.blue, fontSize:13, cursor:"pointer", textAlign:"right", padding:0, fontWeight:500 }}>Esqueceu a senha?</button>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          <Btn label={busy?"Entrando...":"Entrar"} disabled={busy} onClick={async()=>{ if(!email.trim()||!pass) return toast.warn("Informe e-mail e senha."); setBusy(true); const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password:pass}); setBusy(false); if(error) return toast.warn("E-mail ou senha incorretos."); next(); }}/>
          <Btn label="Criar conta" onClick={toReg} v="secondary"/>
        </div>
      </div>
    </div>
  );
}

function Register({ next, back }: { next:()=>void; back:()=>void }) {
  const [nm,setNm]=useState(""); const [bd,setBd]=useState(""); const [em,setEm]=useState(""); const [pw,setPw]=useState(""); const [busy,setBusy]=useState(false);
  const create=async()=>{
    if(!nm.trim()||!em.trim()) return toast.warn("Preencha nome e e-mail.");
    if(pw.length<8) return toast.warn("A senha precisa ter no mínimo 8 caracteres.");
    setBusy(true);
    const {data,error}=await supabase.auth.signUp({email:em.trim(),password:pw,options:{data:{full_name:nm.trim(),birth_date:bd||null}}});
    setBusy(false);
    if(error) return toast.warn("Não foi possível criar a conta: "+error.message);
    if(data.session) next(); else { toast.info("Enviamos um e-mail para confirmar sua conta."); back(); }
  };
  return (
    <div className="screen" style={{ padding:"16px 24px 48px", overflowY:"auto" }}>
      <div style={{ marginBottom:24 }}><Back onBack={back}/></div>
      <h1 style={{ fontSize:24, fontWeight:800, color:T.white, margin:"0 0 4px", letterSpacing:-.5 }}>Criar conta</h1>
      <p style={{ fontSize:14, color:T.gray, margin:"0 0 30px" }}>Apenas o essencial para começar.</p>
      <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
        <Fld label="Nome completo" placeholder="Como você quer ser chamada?" value={nm} onChange={setNm} iconL={<User size={16}/>}/>
        <Fld label="Data de nascimento" type="date" value={bd} onChange={setBd} iconL={<Calendar size={16}/>}/>
        <Fld label="E-mail" type="email" placeholder="seu@email.com" value={em} onChange={setEm} iconL={<MessageSquare size={16}/>}/>
        <Fld label="Senha" type="password" placeholder="Mínimo 8 caracteres" value={pw} onChange={setPw} note="Use letras maiúsculas, números e símbolos."/>
        <div style={{ marginTop:8 }}><Btn label={busy?"Criando...":"Criar conta"} disabled={busy} onClick={create}/></div>
        <p style={{ textAlign:"center", fontSize:12, color:T.gray, lineHeight:1.65, margin:0 }}>Ao criar uma conta você concorda com nossa <a href="/privacidade.html" target="_blank" rel="noreferrer" style={{ color:T.blue }}>Política de Privacidade</a> e com os <a href="/privacidade.html#termos" target="_blank" rel="noreferrer" style={{ color:T.blue }}>Termos de Uso</a></p>
      </div>
    </div>
  );
}

function NewPass({ done }: { done:()=>void }) {
  const [pw,setPw]=useState(""); const [pw2,setPw2]=useState(""); const [busy,setBusy]=useState(false);
  const save=async()=>{
    if(pw.length<8) return toast.warn("A senha precisa ter no mínimo 8 caracteres.");
    if(pw!==pw2) return toast.warn("As senhas não são iguais.");
    setBusy(true);
    const {error}=await supabase.auth.updateUser({password:pw});
    setBusy(false);
    if(error) return toast.warn("Não foi possível salvar: "+error.message);
    toast.ok("Senha atualizada."); window.history.replaceState(null,"",window.location.pathname); done();
  };
  return (
    <div className="screen" style={{ padding:"48px 24px" }}>
      <h1 style={{ fontSize:22, fontWeight:800, color:T.white, margin:"0 0 8px" }}>Nova senha</h1>
      <p style={{ fontSize:14, color:T.gray, margin:"0 0 28px", lineHeight:1.65 }}>Escolha uma senha nova para sua conta.</p>
      <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
        <Fld label="Nova senha" type="password" placeholder="Mínimo 8 caracteres" value={pw} onChange={setPw}/>
        <Fld label="Repita a senha" type="password" placeholder="Digite de novo" value={pw2} onChange={setPw2}/>
        <Btn label={busy?"Salvando...":"Salvar senha"} disabled={busy} onClick={save}/>
      </div>
    </div>
  );
}

function Recover({ back }: { back:()=>void }) {
  const [sent,setSent]=useState(false);
  const [em,setEm]=useState(""); const [busy,setBusy]=useState(false);
  const send=async()=>{
    if(!em.trim()) return toast.warn("Informe seu e-mail.");
    setBusy(true);
    const {error}=await supabase.auth.resetPasswordForEmail(em.trim(),{redirectTo:window.location.origin});
    setBusy(false);
    if(error) return toast.warn("Não foi possível enviar: "+error.message);
    setSent(true);
  };
  return (
    <div className="screen" style={{ padding:"16px 24px 48px" }}>
      <div style={{ marginBottom:24 }}><Back onBack={back}/></div>
      {sent ? (
        <div style={{ textAlign:"center", marginTop:40, display:"flex", flexDirection:"column", alignItems:"center", gap:20 }}>
          <div style={{ width:72, height:72, borderRadius:22, background:"rgba(233,133,153,.10)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <CheckCircle size={36} color={T.green}/>
          </div>
          <h1 style={{ fontSize:22, fontWeight:700, color:T.white, margin:0 }}>E-mail enviado!</h1>
          <p style={{ fontSize:14, color:T.gray, lineHeight:1.65, margin:0 }}>Verifique sua caixa de entrada e siga as instruções para redefinir sua senha.</p>
          <Btn label="Voltar ao login" onClick={back} sx={{ marginTop:16 }}/>
        </div>
      ) : (
        <>
          <div style={{ width:60, height:60, borderRadius:18, background:"rgba(92,125,143,.10)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:20 }}>
            <Lock size={28} color={T.blue} strokeWidth={1.8}/>
          </div>
          <h1 style={{ fontSize:22, fontWeight:800, color:T.white, margin:"0 0 8px" }}>Recuperar acesso</h1>
          <p style={{ fontSize:14, color:T.gray, margin:"0 0 28px", lineHeight:1.65 }}>Informe seu e-mail e enviaremos as instruções de redefinição.</p>
          <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
            <Fld label="E-mail" type="email" placeholder="seu@email.com" value={em} onChange={setEm} iconL={<MessageSquare size={16}/>}/>
            <Btn label={busy?"Enviando...":"Enviar instruções"} disabled={busy} onClick={send} icon={<Send size={16}/>}/>
            <Btn label="Voltar ao login" onClick={back} v="ghost"/>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Home ─────────────────────────────────────────────────────────────────────
function HomeScreen({ go }: { go:(s:Screen)=>void }) {
  const myName=useMyName();
  const qa = [
    {icon:<Navigation size={21} color={T.blue}/>,   label:"Me acompanhe",  s:"accompany" as Screen, bg:"rgba(92,125,143,.10)"},
    {icon:<MapPin size={21} color={T.green}/>,       label:"Mapa de apoio", s:"map" as Screen,       bg:"rgba(233,133,153,.09)"},
    {icon:<PhoneCall size={21} color={T.green}/>,    label:"Chamada falsa", s:"fcall" as Screen,     bg:"rgba(233,133,153,.10)"},
    {icon:<Radio size={21} color={T.gray}/>,         label:"Modo discreto", s:"dmode" as Screen,     bg:"rgba(255,166,184,.08)"},
  ];
  const ra = [
    {label:"190",       sub:"Polícia Militar",    icon:<Phone size={20} color={T.red}/>,   bg:"rgba(237,118,136,.12)"},
    {label:"180",       sub:"Central da Mulher",  icon:<Phone size={20} color={T.blue}/>,  bg:"rgba(92,125,143,.12)"},
    {label:"SP Mulher", sub:"Segura",             icon:<Shield size={20} color={T.green}/>,bg:"rgba(233,133,153,.10)"},
  ];
  return (
    <div className="screen" style={{ padding:"0 20px 28px", overflowY:"auto" }}>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", margin:"12px 0 24px" }}>
        <div>
          <div style={{ fontSize:13, color:T.gray }}>Olá,</div>
          <div style={{ fontSize:24, fontWeight:800, color:T.white, letterSpacing:-.5 }}>{myName.split(" ")[0]||"você"}</div>
          <div style={{ fontSize:13, color:T.blue, marginTop:3, display:"flex", alignItems:"center", gap:5 }}>
            <div style={{ width:7, height:7, borderRadius:"50%", background:T.green, animation:"dot-blink 2.4s ease-in-out infinite" }}/>
            Esperamos que você esteja segura.
          </div>
        </div>
        <button onClick={()=>toast.info("Nenhuma notificação nova.")} style={{ width:44, height:44, borderRadius:14, background:T.c1, border:`1px solid ${T.bdr}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", position:"relative", flexShrink:0, boxShadow:"0 2px 8px rgba(42,31,40,.08)" }}>
          <Bell size={20} color={T.gray}/>
          <div style={{ width:8, height:8, borderRadius:"50%", background:T.green, position:"absolute", top:10, right:10, border:`2px solid ${T.bg}` }}/>
        </button>
      </div>

      {/* Emergency */}
      <div onClick={()=>go("emergency")} className="epulse" style={{ background:`linear-gradient(140deg,${T.redD} 0%,#D96075 45%,${T.red} 100%)`, borderRadius:26, padding:"26px 22px", marginBottom:22, cursor:"pointer", position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:-30, right:-30, width:140, height:140, borderRadius:"50%", background:"rgba(255,255,255,.06)" }}/>
        <div style={{ display:"flex", alignItems:"center", gap:16, marginBottom:12, position:"relative" }}>
          <div style={{ width:54, height:54, borderRadius:17, background:"rgba(255,255,255,.20)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <AlertTriangle size={28} color="#FFFFFF"/>
          </div>
          <div>
            <div style={{ fontSize:22, fontWeight:900, color:"#FFFFFF", letterSpacing:.8, lineHeight:1 }}>EMERGÊNCIA</div>
            <div style={{ fontSize:12, color:"rgba(255,255,255,.75)", marginTop:5 }}>Toque para acionar ajuda</div>
          </div>
        </div>
        <div style={{ fontSize:13, color:"rgba(255,255,255,.80)", lineHeight:1.55, position:"relative" }}>
          Pressione para enviar um alerta aos seus contatos de confiança.
        </div>
      </div>

      {/* Quick actions */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:24 }}>
        {qa.map((a,i) => (
          <button key={i} onClick={()=>go(a.s)} style={{ background:T.c1, borderRadius:18, padding:"18px 16px", border:`1px solid ${T.bdr}`, cursor:"pointer", display:"flex", flexDirection:"column", gap:13, textAlign:"left", boxShadow:"0 2px 8px rgba(42,31,40,.05)" }}>
            <div style={{ width:42, height:42, borderRadius:13, background:a.bg, display:"flex", alignItems:"center", justifyContent:"center" }}>{a.icon}</div>
            <span style={{ color:T.white, fontSize:13, fontWeight:600 }}>{a.label}</span>
          </button>
        ))}
      </div>

      {/* Acesso rápido */}
      <div style={{ marginBottom:26 }}>
        <div style={{ fontSize:15, fontWeight:700, color:T.white, marginBottom:12, letterSpacing:-.2 }}>Acesso rápido</div>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {ra.map((item,i) => (
            <div key={i} onClick={()=>toast.info(`Ligando para ${item.label}...`)} style={{ background:T.c1, borderRadius:16, padding:"14px 16px", border:`1px solid ${T.bdr}`, display:"flex", alignItems:"center", gap:14, cursor:"pointer", boxShadow:"0 2px 8px rgba(42,31,40,.04)" }}>
              <div style={{ width:44, height:44, borderRadius:13, background:item.bg, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{item.icon}</div>
              <div style={{ flex:1 }}>
                <div style={{ color:T.white, fontWeight:700, fontSize:16 }}>{item.label}</div>
                <div style={{ color:T.gray, fontSize:12, marginTop:1 }}>{item.sub}</div>
              </div>
              <ChevronRight size={16} color={T.gray}/>
            </div>
          ))}
        </div>
      </div>

      {/* Educação */}
      <div>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
          <div style={{ fontSize:15, fontWeight:700, color:T.white }}>Informação é proteção</div>
          <span onClick={()=>go("support")} style={{ fontSize:12, color:T.blue, cursor:"pointer" }}>Ver mais</span>
        </div>
        <Crd>
          <div style={{ display:"flex", gap:6, alignItems:"center", marginBottom:8 }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background:T.green }}/>
            <span style={{ fontSize:11, color:T.green, fontWeight:700, textTransform:"uppercase", letterSpacing:.6 }}>Destaque</span>
          </div>
          <div style={{ fontSize:15, fontWeight:700, color:T.white, marginBottom:6 }}>O que é violência psicológica?</div>
          <div style={{ fontSize:13, color:T.gray, lineHeight:1.55 }}>Entenda como identificar sinais de abuso emocional em relacionamentos.</div>
        </Crd>
      </div>
    </div>
  );
}

// ─── Emergency ────────────────────────────────────────────────────────────────
function EmergencyCalls() {
  return (
    <div style={{ display:"flex", gap:10, width:"100%" }}>
      {[{n:"190",l:"Polícia"},{n:"180",l:"Central da Mulher"}].map(x=>(
        <a key={x.n} href={`tel:${x.n}`} style={{ flex:1, textAlign:"center", textDecoration:"none", background:"rgba(255,255,255,.10)", color:"#FFFFFF", fontWeight:700, fontSize:14, padding:"14px 8px", borderRadius:14, border:"1px solid rgba(255,255,255,.18)" }}>
          Ligar {x.n}<div style={{ fontSize:11, fontWeight:500, opacity:.7 }}>{x.l}</div>
        </a>
      ))}
    </div>
  );
}

function DBtn({ label, onClick, red }: { label:string; onClick:()=>void; red?:boolean }) {
  return (
    <button onClick={onClick} style={{ width:"100%", background:red?T.red:"rgba(255,255,255,.10)", color:red?"#FFFFFF":"rgba(255,255,255,.85)", fontWeight:red?800:600, fontSize:16, padding:18, borderRadius:16, border:red?"none":"1px solid rgba(255,255,255,.18)", cursor:"pointer" }}>{label}</button>
  );
}

function Emergency({ back }: { back:()=>void }) {
  type Ph = "idle"|"confirm"|"count"|"cancel"|"sending"|"done";
  const [ph,setPh]=useState<Ph>("idle");
  const [left,setLeft]=useState(5);
  const [cs,setCs]=useState<{name:string;role:string;phone:string}[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [confirmOn,setConfirmOn]=useState(true);
  const [res,setRes]=useState<{name:string;ok:boolean}[]>([]);
  const [failed,setFailed]=useState(false);
  const [detail,setDetail]=useState("");
  const locRef=useRef<{lat:number;lng:number}|null>(null);
  const fired=useRef(false);

  useEffect(()=>{
    supabase.from("contacts").select("name,role,phone").order("created_at").then(({data})=>{ setCs(data??[]); setLoaded(true); });
    supabase.from("profiles").select("panic_confirm").maybeSingle().then(({data})=>{ if(data) setConfirmOn(data.panic_confirm); });
    navigator.geolocation?.getCurrentPosition(p=>{ locRef.current={lat:p.coords.latitude,lng:p.coords.longitude}; },()=>{},{enableHighAccuracy:true,timeout:10000});
  },[]);

  const fire=async()=>{
    if(fired.current) return; fired.current=true;
    setPh("sending");
    const l=locRef.current;
    const {data,error}=await supabase.functions.invoke("panic-alert",{body:{lat:l?.lat??null,lng:l?.lng??null}});
    if(error||!data?.results){
      let d=error?.message??"sem resposta da função";
      try{ const c=(error as any)?.context; if(c){ const b=await c.json(); d=`função respondeu ${c.status}: ${b?.error??JSON.stringify(b)}`; } }catch{}
      console.warn("panic-alert:",d); setDetail(d); setFailed(true);
    }
    else {
      setRes(data.results);
      const bad=data.results.find((r:any)=>!r.ok); if(bad?.detail){ setDetail(bad.detail); console.warn("panic-alert:",bad.detail); }
      if(!data.results.some((r:any)=>r.ok)) setFailed(true);
    }
    setPh("done");
  };

  // Contagem: só roda na fase "count". Em "cancel" ela pausa e mantém o tempo restante.
  useEffect(()=>{
    if(ph!=="count") return;
    if(left<=0){ fire(); return; }
    const t=setTimeout(()=>setLeft(x=>x-1),1000);
    return ()=>clearTimeout(t);
  },[ph,left]);

  const startCount=()=>{ setLeft(5); setPh("count"); };
  const start=()=>{ if(confirmOn) setPh("confirm"); else startCount(); };

  const l=locRef.current;
  const msg=encodeURIComponent("Preciso de ajuda. "+(l?`Minha localização: https://maps.google.com/?q=${l.lat},${l.lng}`:"Não consegui obter minha localização."));
  const smsHref=(phone:string)=>{ const d=phone.replace(/\D/g,""); return `sms:${d.length<=11?"+55":"+"}${d}?&body=${msg}`; };

  const shell=(body:any,foot?:any)=>(
    <div className="screen" style={{ display:"flex", flexDirection:"column", padding:"16px 24px 40px", minHeight:"100%", background:"#3C0F1E" }}>
      {ph==="idle" && <Back onBack={back} dim/>}
      <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:22, textAlign:"center" }}>{body}</div>
      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>{foot}</div>
    </div>
  );
  const title=(t:string,sub?:string)=>(
    <div>
      <h1 style={{ fontSize:28, fontWeight:800, color:"#FFFFFF", margin:"0 0 10px" }}>{t}</h1>
      {sub && <p style={{ fontSize:15, color:"rgba(255,255,255,.65)", margin:0, lineHeight:1.65 }}>{sub}</p>}
    </div>
  );
  const rowSt={ textDecoration:"none", background:"rgba(255,255,255,.08)", borderRadius:13, padding:"13px 16px", border:"1px solid rgba(255,255,255,.12)", display:"flex", alignItems:"center", gap:12, width:"100%", textAlign:"left" } as const;

  if(!loaded) return shell(title("Carregando..."));
  if(cs.length===0) return shell(
    title("Nenhum contato cadastrado","Cadastre ao menos um contato de confiança para usar o botão de pânico. Em perigo agora, ligue para o 190 ou 180."),
    <><EmergencyCalls/><DBtn label="Voltar" onClick={back}/></>
  );
  if(ph==="idle") return shell(
    <>
      {title("Precisa de ajuda?",`Ao acionar, sua localização será enviada por SMS para ${cs.length} contato${cs.length>1?"s":""} de confiança.`)}
      <button onClick={start} style={{ width:190, height:190, borderRadius:"50%", background:T.red, border:"none", color:"#FFFFFF", fontWeight:800, fontSize:26, letterSpacing:1, cursor:"pointer", animation:"pulse-ring 2s infinite" }}>PÂNICO</button>
    </>,
    <EmergencyCalls/>
  );
  if(ph==="confirm") return shell(
    title("Enviar alerta agora?",`Sua localização será enviada para: ${cs.map(c=>c.name).join(", ")}.`),
    <><DBtn red label="Confirmar e iniciar" onClick={startCount}/><DBtn label="Voltar" onClick={()=>setPh("idle")}/></>
  );
  if(ph==="count") return shell(
    <>
      <div style={{ fontSize:96, fontWeight:800, color:"#FFFFFF", lineHeight:1 }}>{left}</div>
      {title("Enviando alerta...","Seus contatos receberão sua localização quando o tempo acabar.")}
    </>,
    <DBtn label="Cancelar" onClick={()=>setPh("cancel")}/>
  );
  if(ph==="cancel") return shell(
    title("Cancelar o alerta?",`O tempo está pausado e nada foi enviado. Se voltar, a contagem continua em ${left}s.`),
    <><DBtn red label="Sim, cancelar alerta" onClick={()=>{ back(); toast.info("Alerta cancelado."); }}/><DBtn label="Voltar" onClick={()=>setPh("count")}/></>
  );
  if(ph==="sending") return shell(title("Enviando...","Aguarde um instante."));
  const allOk=!failed && res.length===cs.length && res.every(r=>r.ok);
  return shell(
    <>
      {title(failed?"Não foi possível enviar":allOk?"Alerta enviado.":"Enviado em parte.",
        failed?"Sem conexão ou erro no serviço de SMS. Envie pelos botões abaixo e ligue para o 190 ou 180."
              :"O serviço de SMS aceitou o envio, mas não há confirmação de que foi lido. Se puder, ligue também.")}
      <div style={{ width:"100%", display:"flex", flexDirection:"column", gap:8 }}>
        {cs.map((c,i)=> (!failed && res[i]?.ok)
          ? <div key={i} style={rowSt}><div style={{ flex:1, color:"#FFFFFF", fontSize:14, fontWeight:600 }}>{c.name}</div><div style={{ display:"flex", gap:4, alignItems:"center", color:T.lilac, fontSize:12, fontWeight:600 }}><Check size={14}/>Enviado</div></div>
          : <a key={i} href={smsHref(c.phone)} style={rowSt}><div style={{ flex:1, color:"#FFFFFF", fontSize:14, fontWeight:600 }}>{c.name}</div><div style={{ display:"flex", gap:4, alignItems:"center", color:T.lilac, fontSize:12, fontWeight:600 }}><Send size={14}/>Enviar SMS</div></a>)}
      </div>
    </>,
    <><EmergencyCalls/><DBtn label="Fechar" onClick={back}/></>
  );
}

// ─── Contacts ─────────────────────────────────────────────────────────────────
function Contacts({ back }: { back:()=>void }) {
  const [cs,setCs]=useState<{id:string;name:string;role:string;phone:string}[]>([]);
  const [adding,setAdding]=useState(false); const [nm,setNm]=useState(""); const [rl,setRl]=useState(""); const [ph,setPh]=useState("");
  const load=()=>supabase.from("contacts").select("id,name,role,phone").order("created_at").then(({data})=>setCs(data??[]));
  useEffect(()=>{ load(); },[]);
  const save=async()=>{
    if(!nm.trim()||!ph.trim()) return toast.warn("Informe nome e telefone.");
    const {error}=await supabase.from("contacts").insert({name:nm.trim(),role:rl.trim()||"Contato",phone:ph.trim()});
    if(error) return toast.warn("Não foi possível salvar o contato.");
    setNm(""); setRl(""); setPh(""); setAdding(false); toast.ok("Contato salvo."); load();
  };
  const del=async(id:string)=>{
    const {error}=await supabase.from("contacts").delete().eq("id",id);
    if(error) return toast.warn("Não foi possível remover o contato.");
    setCs(x=>x.filter(c=>c.id!==id)); toast.info("Contato removido.");
  };
  return (
    <div className="screen" style={{ padding:"16px 20px 40px", overflowY:"auto" }}>
      <div style={{ marginBottom:24 }}><Back onBack={back}/></div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:22 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:800, color:T.white, margin:"0 0 4px", letterSpacing:-.5 }}>Pessoas de confiança</h1>
          <p style={{ fontSize:13, color:T.gray, margin:0, lineHeight:1.55 }}>Escolha quem receberá alertas se você precisar de ajuda.</p>
        </div>
        <div style={{ background:"rgba(233,133,153,.10)", borderRadius:10, padding:"4px 10px", border:"1px solid rgba(233,133,153,.24)", whiteSpace:"nowrap", fontSize:12, color:T.green, fontWeight:600 }}>{cs.length}/3</div>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:10, marginBottom:14 }}>
        {cs.map((c,i) => (
          <Crd key={i} sx={{ display:"flex", gap:14, alignItems:"center" }}>
            <div style={{ width:52, height:52, borderRadius:17, background:"rgba(255,166,184,.12)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20, fontWeight:800, color:T.green, flexShrink:0 }}>{c.name[0]?.toUpperCase()}</div>
            <div style={{ flex:1 }}>
              <div style={{ color:T.white, fontWeight:700, fontSize:15 }}>{c.name}</div>
              <div style={{ color:T.blue, fontSize:12, marginTop:2 }}>{c.role}</div>
              <div style={{ color:T.gray, fontSize:12, marginTop:1 }}>{c.phone}</div>
            </div>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:10 }}>
              <div style={{ display:"flex", gap:5, alignItems:"center" }}>
                <div style={{ width:7, height:7, borderRadius:"50%", background:T.green }}/>
                <span style={{ fontSize:11, color:T.green, fontWeight:500 }}>Ativo</span>
              </div>
              <button onClick={()=>del(c.id)} style={{ background:"none", border:"none", cursor:"pointer", color:T.gray, display:"flex" }}>
                <Trash2 size={15}/>
              </button>
            </div>
          </Crd>
        ))}
        {adding && (
          <Crd sx={{ display:"flex", flexDirection:"column", gap:12 }}>
            <Fld label="Nome" placeholder="Nome do contato" value={nm} onChange={setNm}/>
            <Fld label="Relação" placeholder="Amiga, Família..." value={rl} onChange={setRl}/>
            <Fld label="Telefone" type="tel" placeholder="(11) 99999-0000" value={ph} onChange={setPh}/>
            <Btn label="Salvar contato" onClick={save}/>
            <Btn label="Cancelar" onClick={()=>setAdding(false)} v="ghost"/>
          </Crd>
        )}
        {cs.length<3 && !adding && (
          <button onClick={()=>setAdding(true)} style={{ background:"transparent", borderRadius:18, padding:18, border:`1.5px dashed ${T.bdrB}`, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}>
            <div style={{ width:38, height:38, borderRadius:12, background:"rgba(233,133,153,.10)", display:"flex", alignItems:"center", justifyContent:"center" }}><Plus size={20} color={T.green}/></div>
            <span style={{ color:T.green, fontWeight:700, fontSize:14 }}>Adicionar contato</span>
          </button>
        )}
      </div>
      <div style={{ background:"rgba(92,125,143,.07)", borderRadius:14, padding:"13px 16px", border:"1px solid rgba(92,125,143,.14)", display:"flex", gap:10, alignItems:"flex-start" }}>
        <Info size={14} color={T.blue} style={{ flexShrink:0, marginTop:2 }}/>
        <span style={{ fontSize:12, color:T.blue, lineHeight:1.55 }}>Em uma emergência, o app prepara um SMS com sua localização para você enviar a eles. Limite de 3 contatos.</span>
      </div>
    </div>
  );
}

// ─── Accompany ────────────────────────────────────────────────────────────────
function Accompany({ back }: { back:()=>void }) {
  const [active,setActive]=useState(false);
  const [elapsed,setElapsed]=useState(0);
  useEffect(()=>{ if(!active){setElapsed(0);return;} const iv=setInterval(()=>setElapsed(e=>e+1),1000);return()=>clearInterval(iv); },[active]);
  const fmt=(s:number)=>`${String(Math.floor(s/60)).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", padding:"16px 20px 24px", height:"100%", gap:14 }}>
      <Back onBack={back}/>
      <div><h1 style={{ fontSize:22, fontWeight:800, color:T.white, margin:"0 0 2px", letterSpacing:-.5 }}>Me acompanhe até chegar</h1><p style={{ fontSize:13, color:T.gray, margin:0 }}>Compartilhe sua viagem em tempo real.</p></div>
      <div style={{ flex:1, borderRadius:22, overflow:"hidden", position:"relative", background:"linear-gradient(145deg,#EBF3F8 0%,#D6E8F2 100%)", minHeight:190 }}>
        <svg width="100%" height="100%" style={{ position:"absolute", opacity:.2 }}>
          {[...Array(11)].map((_,i)=><line key={`h${i}`} x1="0" y1={i*34} x2="100%" y2={i*34} stroke={T.blue} strokeWidth="1"/>)}
          {[...Array(15)].map((_,i)=><line key={`v${i}`} x1={i*30} y1="0" x2={i*30} y2="100%" stroke={T.blue} strokeWidth="1"/>)}
        </svg>
        <svg style={{ position:"absolute", inset:0, width:"100%", height:"100%" }}>
          <line x1="44%" y1="60%" x2="70%" y2="24%" stroke={T.blue} strokeWidth="2.5" strokeDasharray="9,6" opacity=".6"/>
        </svg>
        <div style={{ position:"absolute", left:"44%", top:"60%", transform:"translate(-50%,-50%)", display:"flex", flexDirection:"column", alignItems:"center" }}>
          <div className={active?"gglow":""} style={{ width:20, height:20, borderRadius:"50%", background:T.green, border:`3.5px solid #FFFFFF` }}/>
          <div style={{ background:"rgba(42,31,40,.75)", borderRadius:9, padding:"3px 10px", marginTop:7, fontSize:10, color:"#FFFFFF", whiteSpace:"nowrap" }}>Você está aqui</div>
        </div>
        <div style={{ position:"absolute", left:"70%", top:"24%", transform:"translate(-50%,-100%)" }}>
          <MapPin size={30} color={T.red} fill={T.red}/>
          <div style={{ background:"rgba(42,31,40,.75)", borderRadius:9, padding:"3px 10px", marginTop:2, fontSize:10, color:"#FFFFFF", textAlign:"center" }}>Destino</div>
        </div>
        <div style={{ position:"absolute", bottom:14, left:14, right:14, background:"rgba(255,255,255,.90)", borderRadius:16, padding:"13px 16px", border:`1px solid ${T.bdr}`, backdropFilter:"blur(14px)" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div><div style={{ fontSize:11, color:T.gray }}>Tempo estimado</div><div style={{ fontSize:21, fontWeight:800, color:T.white }}>12 min</div></div>
            <div style={{ textAlign:"center" }}><div style={{ fontSize:11, color:T.gray }}>Decorrido</div><div style={{ fontSize:18, fontWeight:700, color:active?T.green:T.gray }}>{active?fmt(elapsed):"--:--"}</div></div>
            <div style={{ textAlign:"right" }}><div style={{ fontSize:11, color:T.gray }}>Acompanhando</div><div style={{ fontSize:13, fontWeight:700, color:T.green }}>Ana Clara ✓</div></div>
          </div>
        </div>
      </div>
      {active ? (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          <Btn label="Cheguei em segurança" onClick={()=>{setActive(false);back();toast.ok("Ótimo! Acompanhamento encerrado com segurança.");}} icon={<CheckCircle size={18}/>}/>
          <Btn label="Encerrar acompanhamento" onClick={()=>{setActive(false);toast.info("Acompanhamento encerrado.");}} v="ghost"/>
        </div>
      ) : (
        <Btn label="Iniciar acompanhamento" onClick={()=>{setActive(true);toast.ok("Acompanhamento iniciado. Ana Clara foi notificada.");}} icon={<Navigation size={18}/>}/>
      )}
    </div>
  );
}

// ─── Map ──────────────────────────────────────────────────────────────────────
function MapS() {
  const [f,setF]=useState("Todos");
  const fts=["Todos","Delegacias","DDM","Hospitais","Acolhimento","Psicólogos","ONGs"];
  const pls=[
    {name:"Delegacia da Mulher (DEAM)",     cat:"DDM",        dist:"0.8 km",addr:"Rua Augusta, 400",    c:T.red},
    {name:"Centro de Referência da Mulher", cat:"Acolhimento",dist:"1.2 km",addr:"Al. Santos, 211",     c:T.lilac},
    {name:"Hospital das Clínicas",          cat:"Hospital",   dist:"2.1 km",addr:"Av. Dr. Enéas, 255",  c:T.blue},
    {name:"NUDEM – Defensoria",             cat:"Jurídico",   dist:"2.8 km",addr:"Rua Pamplona, 1200",  c:T.green},
  ];
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", height:"100%" }}>
      <div style={{ padding:"0 20px" }}>
        <h1 style={{ fontSize:20, fontWeight:800, color:T.white, margin:"12px 0 16px", letterSpacing:-.3 }}>Serviços de apoio próximos</h1>
        <div style={{ position:"relative", marginBottom:12 }}>
          <Search size={15} style={{ position:"absolute", left:13, top:"50%", transform:"translateY(-50%)", color:T.gray }}/>
          <input placeholder="Buscar serviços ou endereço..." style={{ width:"100%", padding:"12px 12px 12px 38px", background:T.c1, border:`1px solid ${T.bdr}`, borderRadius:12, color:T.white, fontSize:14, outline:"none" }}/>
        </div>
        <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:14 }}>
          {fts.map(ft=><Chip key={ft} label={ft} active={f===ft} onClick={()=>setF(ft)}/>)}
        </div>
      </div>
      <div style={{ flex:1, background:"linear-gradient(145deg,#F0E8F5 0%,#E8D8F0 100%)", position:"relative", minHeight:170 }}>
        <svg width="100%" height="100%" style={{ position:"absolute", opacity:.15 }}>
          {[...Array(12)].map((_,i)=><line key={`h${i}`} x1="0" y1={i*26} x2="100%" y2={i*26} stroke={T.green} strokeWidth="1"/>)}
          {[...Array(16)].map((_,i)=><line key={`v${i}`} x1={i*26} y1="0" x2={i*26} y2="100%" stroke={T.green} strokeWidth="1"/>)}
        </svg>
        {[{x:"26%",y:"36%",c:T.red},{x:"54%",y:"56%",c:T.lilac},{x:"74%",y:"28%",c:T.blue},{x:"62%",y:"42%",c:T.green}].map((p,i)=>(
          <div key={i} style={{ position:"absolute", left:p.x, top:p.y, transform:"translate(-50%,-50%)" }}>
            <div style={{ width:16, height:16, borderRadius:"50%", background:p.c, border:`2.5px solid #FFFFFF`, boxShadow:`0 0 14px ${p.c}` }}/>
          </div>
        ))}
        <div style={{ position:"absolute", left:"46%", top:"50%", transform:"translate(-50%,-50%)" }}>
          <div style={{ width:20, height:20, borderRadius:"50%", background:T.green, border:`3px solid #FFFFFF`, boxShadow:`0 0 22px ${T.green}` }}/>
        </div>
        <div style={{ position:"absolute", bottom:12, right:12, background:"rgba(255,255,255,.92)", borderRadius:12, padding:"10px 12px", border:`1px solid ${T.bdr}`, backdropFilter:"blur(12px)" }}>
          {[{c:T.red,l:"DDM"},{c:T.blue,l:"Hospital"},{c:T.lilac,l:"Acolhimento"},{c:T.green,l:"Jurídico"}].map((it,i)=>(
            <div key={i} style={{ display:"flex", gap:7, alignItems:"center", marginBottom:i<3?5:0 }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:it.c }}/><span style={{ fontSize:11, color:T.gray }}>{it.l}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ padding:"12px 16px 8px", display:"flex", flexDirection:"column", gap:8, maxHeight:220, overflowY:"auto" }}>
        {pls.map((p,i)=>(
          <div key={i} style={{ background:T.c1, borderRadius:15, padding:"12px 14px", border:`1px solid ${T.bdr}`, display:"flex", gap:12, alignItems:"center", cursor:"pointer", boxShadow:"0 1px 6px rgba(42,31,40,.04)" }}>
            <div style={{ width:10, height:10, borderRadius:"50%", background:p.c, flexShrink:0 }}/>
            <div style={{ flex:1 }}>
              <div style={{ color:T.white, fontWeight:600, fontSize:13 }}>{p.name}</div>
              <div style={{ color:T.blue, fontSize:11, marginTop:1 }}>{p.cat} · {p.dist}</div>
              <div style={{ color:T.gray, fontSize:11, marginTop:1 }}>{p.addr}</div>
            </div>
            <button onClick={()=>toast.info(`Abrindo ${p.name}...`)} style={{ background:"rgba(233,133,153,.10)", color:T.green, fontSize:11, fontWeight:700, padding:"5px 13px", borderRadius:8, border:"1px solid rgba(233,133,153,.26)", cursor:"pointer", whiteSpace:"nowrap" }}>Ver</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Support ──────────────────────────────────────────────────────────────────
function Support({ goCd }: { goCd:()=>void }) {
  const [at,setAt]=useState<"sv"|"ct">("sv");
  const [cat,setCat]=useState("Todos");
  const cats=["Todos","Emergência","Mulher","Direitos","Saúde"];
  const svs=[
    {name:"Ligue 180 – Central de Atendimento à Mulher", desc:"Acolhimento, orientação e denúncia de violência contra a mulher. Gratuito, 24 horas por dia, também por WhatsApp e em Libras.", cat:"Mulher", tel:"180", wa:"5561996100180"},
    {name:"190 – Polícia Militar", desc:"Para quando a violência está acontecendo agora ou há risco imediato.", cat:"Emergência", tel:"190", wa:""},
    {name:"197 – Polícia Civil", desc:"Polícia Civil: registro e investigação de crimes. Em alguns estados, recebe denúncias e informações.", cat:"Emergência", tel:"197", wa:""},
    {name:"192 – SAMU", desc:"Atendimento médico de urgência.", cat:"Saúde", tel:"192", wa:""},
    {name:"100 – Disque Direitos Humanos", desc:"Recebe e encaminha denúncias de violações de direitos humanos. Gratuito.", cat:"Direitos", tel:"100", wa:""},
    {name:"188 – Centro de Valorização da Vida (CVV)", desc:"Apoio emocional e prevenção do suicídio. Gratuito, 24 horas por dia.", cat:"Saúde", tel:"188", wa:""},
  ];
  const tps=["Violência psicológica","Violência física","Violência sexual","Violência patrimonial","Violência moral","Relacionamentos abusivos","Ciclo da violência","Direitos das mulheres","Medida protetiva"];
  return (
    <div className="screen" style={{ display:"flex", flexDirection:"column", height:"100%" }}>
      <div style={{ padding:"0 20px 14px", flexShrink:0 }}>
        <h1 style={{ fontSize:20, fontWeight:800, color:T.white, margin:"12px 0 16px", letterSpacing:-.3 }}>Encontre apoio</h1>
        <div style={{ display:"flex", background:T.c2, borderRadius:14, padding:4, gap:4, border:`1px solid ${T.bdr}` }}>
          {(["sv","ct"] as const).map(t=>(
            <button key={t} onClick={()=>setAt(t)} style={{ flex:1, padding:11, borderRadius:11, border:"none", cursor:"pointer", fontWeight:700, fontSize:13, background:at===t?T.c1:"transparent", color:at===t?T.white:T.gray, transition:"all .2s", boxShadow:at===t?"0 1px 4px rgba(42,31,40,.08)":"none" }}>
              {t==="sv"?"Serviços":"Conteúdo"}
            </button>
          ))}
        </div>
      </div>
      {at==="sv" ? (
        <div style={{ flex:1, overflowY:"auto", padding:"0 20px 24px" }}>
          <div style={{ display:"flex", gap:8, overflowX:"auto", paddingBottom:16 }}>
            {cats.map(c=><Chip key={c} label={c} active={cat===c} onClick={()=>setCat(c)}/>)}
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
            {svs.filter(s=>cat==="Todos"||s.cat===cat).map((s,i)=>(
              <Crd key={i}>
                <span style={{ fontSize:11, color:T.green, fontWeight:700, textTransform:"uppercase", letterSpacing:.5 }}>{s.cat}</span>
                <div style={{ color:T.white, fontWeight:700, fontSize:14, margin:"8px 0 6px" }}>{s.name}</div>
                <div style={{ fontSize:13, color:T.gray, lineHeight:1.55, marginBottom:12 }}>{s.desc}</div>
                <div style={{ display:"flex", gap:8 }}>
                  <a href={`tel:${s.tel}`} style={{ background:T.green, color:"#FFFFFF", fontSize:13, fontWeight:700, padding:"10px 18px", borderRadius:10, textDecoration:"none" }}>Ligar {s.tel}</a>
                  {s.wa && <a href={`https://wa.me/${s.wa}`} target="_blank" rel="noreferrer" style={{ background:"rgba(233,133,153,.12)", color:T.green, fontSize:13, fontWeight:700, padding:"10px 18px", borderRadius:10, textDecoration:"none" }}>WhatsApp</a>}
                </div>
              </Crd>
            ))}
            <p style={{ fontSize:12, color:T.gray, lineHeight:1.6, margin:"4px 0 0" }}>Para achar a Delegacia da Mulher, a Casa da Mulher Brasileira ou um centro de atendimento perto de você, ligue 180: eles informam a rede da sua cidade. Em perigo imediato, ligue 190.</p>
          </div>
        </div>
      ) : (
        <div style={{ flex:1, overflowY:"auto", padding:"0 20px 24px" }}>
          <p style={{ fontSize:13, color:T.gray, margin:"0 0 16px", lineHeight:1.55 }}>Informação também é proteção. Conheça seus direitos.</p>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {tps.map((t,i)=>(
              <button key={i} onClick={i===0?goCd:()=>toast.info("Conteúdo em breve.")} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:T.c1, borderRadius:14, padding:"15px 16px", border:`1px solid ${T.bdr}`, cursor:"pointer", boxShadow:"0 1px 4px rgba(42,31,40,.04)" }}>
                <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                  <div style={{ width:8, height:8, borderRadius:"50%", background:T.lilac, flexShrink:0 }}/>
                  <span style={{ color:T.white, fontSize:14, textAlign:"left" }}>{t}</span>
                </div>
                <ChevronRight size={15} color={T.gray}/>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Content detail ───────────────────────────────────────────────────────────
function CDetail({ back }: { back:()=>void }) {
  return (
    <div className="slide" style={{ padding:"16px 24px 40px", overflowY:"auto" }}>
      <div style={{ marginBottom:20 }}><Back onBack={back}/></div>
      <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:10 }}>
        <span style={{ fontSize:10, color:T.green, fontWeight:700, textTransform:"uppercase", letterSpacing:.8 }}>Tipos de violência</span>
        <span style={{ fontSize:11, color:T.gray }}>· 3 min de leitura</span>
      </div>
      <h1 style={{ fontSize:22, fontWeight:800, color:T.white, margin:"0 0 24px", lineHeight:1.35, letterSpacing:-.3 }}>O que é violência psicológica?</h1>
      <div style={{ display:"flex", flexDirection:"column", gap:18 }}>
        <p style={{ fontSize:15, color:T.white, lineHeight:1.75, margin:0 }}>A violência psicológica é qualquer ação ou omissão que cause dano emocional e diminuição da autoestima, prejudicando o pleno desenvolvimento da mulher.</p>
        <Crd sx={{ background:T.c2 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.white, marginBottom:12 }}>Exemplos incluem:</div>
          {["Humilhações, xingamentos e críticas constantes","Ameaças, intimidações e chantagens","Controle de atividades, amizades e finanças","Ciúme excessivo e possessividade","Isolamento social da família e amigos"].map((ex,i)=>(
            <div key={i} style={{ display:"flex", gap:12, alignItems:"flex-start", marginBottom:i<4?10:0 }}>
              <div style={{ width:6, height:6, borderRadius:"50%", background:T.red, flexShrink:0, marginTop:7 }}/>
              <span style={{ fontSize:13, color:T.gray, lineHeight:1.55 }}>{ex}</span>
            </div>
          ))}
        </Crd>
        <Crd sx={{ background:"rgba(233,133,153,.07)", border:"1px solid rgba(233,133,153,.20)" }}>
          <div style={{ fontSize:13, color:T.white, lineHeight:1.7, marginBottom:12 }}>Se você reconhece esses padrões, você não está sozinha. Existe apoio disponível.</div>
          <a href="tel:180" style={{ background:T.green, color:"#FFFFFF", fontWeight:700, fontSize:14, padding:"12px 20px", borderRadius:12, border:"none", cursor:"pointer" , textDecoration:"none", display:"inline-block" }}>Ligar 180 agora</a>
        </Crd>
      </div>
    </div>
  );
}

// ─── Diary ────────────────────────────────────────────────────────────────────
const sha = async (t:string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)))).map(b=>b.toString(16).padStart(2,"0")).join("");

function Diary({ go }: { go:(s:Screen)=>void }) {
  const [unlocked,setUnlocked]=useState(false);
  const [pin,setPin]=useState("");
  const [hash,setHash]=useState<string|null|undefined>(undefined); const [first,setFirst]=useState("");
  useEffect(()=>{ supabase.from("profiles").select("diary_pin_hash").maybeSingle().then(({data})=>setHash(data?.diary_pin_hash??null)); },[]);
  const [entries,setEntries]=useState<{date:string;time:string;title:string;prev:string}[]>([]);
  useEffect(()=>{
    if(!unlocked) return;
    supabase.from("diary_entries").select("title,body,created_at").order("created_at",{ascending:false}).then(({data})=>setEntries((data??[]).map(e=>({
      date:new Date(e.created_at).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"}),
      time:new Date(e.created_at).toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}),
      title:e.title, prev:e.body.slice(0,90)+(e.body.length>90?"...":""),
    }))));
  },[unlocked]);
  const addPin=(n:string)=>{
    const np=pin+n; setPin(np); if(np.length<4) return;
    setTimeout(async()=>{
      setPin("");
      if(hash===undefined) return;
      const {data:u}=await supabase.auth.getUser(); const uid=u.user!.id; const h=await sha(uid+":"+np);
      if(hash){ if(h===hash) setUnlocked(true); else toast.warn("PIN incorreto."); }
      else if(!first){ setFirst(np); }
      else if(np===first){
        const {error}=await supabase.from("profiles").update({diary_pin_hash:h}).eq("id",uid);
        if(error) return toast.warn("Não foi possível salvar o PIN.");
        setHash(h); setFirst(""); toast.ok("PIN criado."); setUnlocked(true);
      } else { setFirst(""); toast.warn("Os PINs não são iguais. Tente de novo."); }
    },200);
  };
  if(!unlocked) {
    return (
      <div className="screen" style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"40px 32px", minHeight:"100%", gap:32 }}>
        <div style={{ textAlign:"center" }}>
          <div style={{ width:64, height:64, borderRadius:22, background:"rgba(233,133,153,.10)", border:"1px solid rgba(233,133,153,.22)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 20px" }}>
            <Lock size={30} color={T.green} strokeWidth={1.8}/>
          </div>
          <h2 style={{ fontSize:20, fontWeight:700, color:T.white, margin:"0 0 6px" }}>Diário privado</h2>
          <p style={{ fontSize:13, color:T.gray, margin:0 }}>{hash===undefined?"Carregando...":hash?"Digite seu PIN para acessar":first?"Repita o PIN para confirmar":"Crie um PIN de 4 dígitos para proteger seu diário"}</p>
        </div>
        <div style={{ display:"flex", gap:14 }}>
          {[0,1,2,3].map(i=><PinDot key={i} on={i<pin.length}/>)}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12, width:"100%", maxWidth:260 }}>
          {["1","2","3","4","5","6","7","8","9","","0","⌫"].map((k,i)=>(
            k===""?<div key={i}/> : (
              <button key={i} onClick={()=>k==="⌫"?setPin(p=>p.slice(0,-1)):pin.length<4&&addPin(k)} style={{ height:60, borderRadius:14, background:T.c1, border:`1px solid ${T.bdr}`, color:T.white, fontSize:20, fontWeight:600, cursor:"pointer", boxShadow:"0 2px 8px rgba(42,31,40,.06)" }}>{k}</button>
            )
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="screen" style={{ padding:"0 20px 28px", overflowY:"auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", margin:"12px 0 4px" }}>
        <h1 style={{ fontSize:20, fontWeight:800, color:T.white, margin:0, letterSpacing:-.3 }}>Meu diário</h1>
        <div style={{ display:"flex", gap:8 }}>
          <div style={{ display:"flex", gap:5, alignItems:"center", background:"rgba(233,133,153,.09)", padding:"5px 12px", borderRadius:20, border:"1px solid rgba(233,133,153,.22)" }}>
            <Lock size={11} color={T.green}/><span style={{ fontSize:11, color:T.green, fontWeight:600 }}>Privado</span>
          </div>
          <button onClick={()=>setUnlocked(false)} style={{ background:T.c1, border:`1px solid ${T.bdr}`, borderRadius:10, padding:"5px 10px", cursor:"pointer" }}>
            <Lock size={14} color={T.gray}/>
          </button>
        </div>
      </div>
      <p style={{ fontSize:13, color:T.gray, margin:"4px 0 18px", lineHeight:1.55 }}>Registre situações e sentimentos de forma privada.</p>
      <button onClick={()=>go("dnew")} style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, background:"rgba(233,133,153,.08)", color:T.green, fontWeight:700, fontSize:14, padding:14, borderRadius:15, border:"1.5px dashed rgba(233,133,153,.35)", cursor:"pointer", width:"100%", marginBottom:22 }}>
        <Plus size={18}/>Novo registro
      </button>
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {entries.length===0 && <p style={{ fontSize:13, color:T.gray, margin:0 }}>Nenhum registro ainda. Toque em "Novo registro" para começar.</p>}
        {entries.map((e,i)=>(
          <Crd key={i} sx={{ cursor:"pointer" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:8 }}>
              <span style={{ fontSize:12, color:T.blue, fontWeight:500 }}>{e.date}</span>
              <span style={{ fontSize:12, color:T.gray }}>{e.time}</span>
            </div>
            <div style={{ fontSize:15, fontWeight:700, color:T.white, marginBottom:5 }}>{e.title}</div>
            <div style={{ fontSize:13, color:T.gray, lineHeight:1.5 }}>{e.prev}</div>
          </Crd>
        ))}
      </div>
    </div>
  );
}

function DiaryNew({ back }: { back:()=>void }) {
  const [title,setTitle]=useState(""); const [body,setBody]=useState("");
  return (
    <div className="slide" style={{ padding:"16px 24px 40px", display:"flex", flexDirection:"column", minHeight:"100%" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:26 }}>
        <Back onBack={back}/>
        <button onClick={async()=>{ if(!title.trim()&&!body.trim()) return toast.warn("Escreva algo para salvar."); const {error}=await supabase.from("diary_entries").insert({title:title.trim()||"Sem título",body:body.trim()}); if(error) return toast.warn("Não foi possível salvar o registro."); toast.ok("Registro salvo com sucesso."); back(); }} style={{ background:"rgba(233,133,153,.12)", color:T.green, fontSize:13, fontWeight:700, padding:"8px 18px", borderRadius:10, border:"1px solid rgba(233,133,153,.28)", cursor:"pointer" }}>Salvar</button>
      </div>
      <input placeholder="Título do registro..." value={title} onChange={e=>setTitle(e.target.value)} style={{ width:"100%", background:"none", border:"none", color:T.white, fontSize:22, fontWeight:800, outline:"none", marginBottom:6, letterSpacing:-.4 }}/>
      <div style={{ display:"flex", gap:12, alignItems:"center", marginBottom:24 }}>
        <span style={{ fontSize:12, color:T.gray }}>{new Date().toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric"})}</span>
        <span style={{ fontSize:12, color:T.gray }}>·</span>
        <span style={{ fontSize:12, color:T.gray }}>{new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}</span>
        <div style={{ display:"flex", gap:5, alignItems:"center", marginLeft:"auto" }}>
          <Lock size={11} color={T.green}/><span style={{ fontSize:11, color:T.green, fontWeight:500 }}>Privado</span>
        </div>
      </div>
      <textarea placeholder="Escreva o que você está sentindo ou o que aconteceu hoje..." value={body} onChange={e=>setBody(e.target.value)} style={{ flex:1, width:"100%", background:"none", border:"none", color:T.white, fontSize:15, outline:"none", resize:"none", minHeight:260, lineHeight:1.75 }}/>
      <div style={{ marginTop:16, padding:"12px 16px", background:T.c1, borderRadius:13, border:`1px solid ${T.bdr}` }}>
        <div style={{ fontSize:12, color:T.gray }}>Observações opcionais</div>
        <input placeholder="Local, pessoas envolvidas..." style={{ width:"100%", background:"none", border:"none", color:T.gray, fontSize:13, outline:"none", marginTop:4 }}/>
      </div>
    </div>
  );
}

// ─── Fake call ────────────────────────────────────────────────────────────────
function FCall({ back }: { back:()=>void }) {
  type Ph = "idle"|"wait"|"ring"|"call";
  const DELAYS=[{s:5,l:"5s"},{s:10,l:"10s"},{s:30,l:"30s"},{s:60,l:"1 min"}];
  const [delay,setDelay]=useState(10); const [ph,setPh]=useState<Ph>("idle"); const [cnt,setCnt]=useState(0); const [sec,setSec]=useState(0);
  const [name,setName]=useState(()=>{ try{ return localStorage.getItem("eva_fc_name")||"Mãe"; }catch{ return "Mãe"; } });
  const ac=useRef<AudioContext|null>(null); const ringIv=useRef<number|null>(null);
  const saveName=(v:string)=>{ setName(v); try{ localStorage.setItem("eva_fc_name",v); }catch{} };
  const stopRing=()=>{ if(ringIv.current!==null){ clearInterval(ringIv.current); ringIv.current=null; } navigator.vibrate?.(0); };
  const startRing=()=>{
    const c=ac.current;
    const beep=()=>{
      navigator.vibrate?.([800,400,800]);
      if(!c) return;
      const g=c.createGain(); g.gain.value=0.15; g.connect(c.destination);
      [440,480].forEach(f=>{ const o=c.createOscillator(); o.frequency.value=f; o.connect(g); o.start(); o.stop(c.currentTime+1.6); });
    };
    beep(); ringIv.current=window.setInterval(beep,4000);
  };
  // O áudio só é liberado pelo navegador depois de um toque, por isso ele é criado aqui.
  const begin=()=>{
    try{ const C=window.AudioContext||(window as any).webkitAudioContext; ac.current=new C(); ac.current!.resume(); }catch{}
    setPh("wait");
  };
  useEffect(()=>{ if(ph!=="wait") return; setCnt(delay); const iv=setInterval(()=>setCnt(c=>{ if(c<=1){ clearInterval(iv); setPh("ring"); return 0; } return c-1; }),1000); return()=>clearInterval(iv); },[ph]);
  useEffect(()=>{ if(ph!=="ring") return; startRing(); return stopRing; },[ph]);
  useEffect(()=>{ if(ph!=="call") return; setSec(0); const iv=setInterval(()=>setSec(x=>x+1),1000); return()=>clearInterval(iv); },[ph]);
  useEffect(()=>()=>{ stopRing(); ac.current?.close(); },[]);

  const who=name.trim()||"Mãe";
  const fmt=(n:number)=>`${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`;
  const callBg={ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"space-between", padding:"80px 40px 90px", background:"#3C0F1E", height:"100%", gap:32 } as const;
  const avatar=(
    <div style={{ width:96, height:96, borderRadius:"50%", background:"rgba(255,166,184,.14)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 22px", boxShadow:"0 0 0 12px rgba(255,166,184,.08)" }}>
      <User size={44} color={T.lilac} strokeWidth={1.5}/>
    </div>
  );
  const round=(bg:string,onClick:()=>void,rot:boolean,label:string)=>(
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:10 }}>
      <button onClick={onClick} aria-label={label} style={{ width:72, height:72, borderRadius:"50%", background:bg, border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>
        <PhoneCall size={32} color="#FFFFFF" style={rot?{ transform:"rotate(135deg)" }:undefined}/>
      </button>
      <span style={{ fontSize:12, color:"rgba(255,255,255,.65)" }}>{label}</span>
    </div>
  );
  if(ph==="ring") return (
    <div style={callBg}>
      <div style={{ textAlign:"center" }}>
        {avatar}
        <div style={{ fontSize:28, fontWeight:800, color:"#FFFFFF", marginBottom:6 }}>{who}</div>
        <div style={{ fontSize:15, color:"rgba(255,255,255,.65)" }}>Celular · Chamada recebida</div>
        <div style={{ width:8, height:8, borderRadius:"50%", background:T.lilac, margin:"14px auto 0", animation:"dot-blink 1s ease-in-out infinite" }}/>
      </div>
      <div style={{ display:"flex", gap:52, alignItems:"center" }}>
        {round(T.red,()=>setPh("idle"),true,"Recusar")}
        {round(T.green,()=>setPh("call"),false,"Atender")}
      </div>
    </div>
  );
  if(ph==="call") return (
    <div style={callBg}>
      <div style={{ textAlign:"center" }}>
        {avatar}
        <div style={{ fontSize:28, fontWeight:800, color:"#FFFFFF", marginBottom:6 }}>{who}</div>
        <div style={{ fontSize:18, color:"rgba(255,255,255,.75)", fontVariantNumeric:"tabular-nums" }}>{fmt(sec)}</div>
      </div>
      {round(T.red,()=>setPh("idle"),true,"Encerrar")}
    </div>
  );
  return (
    <div className="screen" style={{ padding:"16px 24px 40px", overflowY:"auto" }}>
      <div style={{ marginBottom:24 }}><Back onBack={back}/></div>
      <div style={{ width:66, height:66, borderRadius:22, background:"rgba(92,125,143,.10)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:22 }}>
        <PhoneCall size={32} color={T.blue} strokeWidth={1.8}/>
      </div>
      <h1 style={{ fontSize:24, fontWeight:800, color:T.white, margin:"0 0 8px", letterSpacing:-.3 }}>Chamada falsa</h1>
      <p style={{ fontSize:14, color:T.gray, margin:"0 0 28px", lineHeight:1.65 }}>Precisa de uma desculpa para sair de uma situação desconfortável? Simule uma chamada recebida.</p>
      <div style={{ marginBottom:24 }}>
        <Fld label="Quem está ligando" placeholder="Mãe" value={name} onChange={saveName}/>
      </div>
      <div style={{ marginBottom:26 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.blue, marginBottom:12 }}>Atraso da chamada</div>
        <div style={{ display:"flex", gap:10 }}>
          {DELAYS.map(d=>(
            <button key={d.s} onClick={()=>setDelay(d.s)} style={{ flex:1, padding:"14px 0", borderRadius:13, cursor:"pointer", border:`1.5px solid ${delay===d.s?T.green:T.bdr}`, background:delay===d.s?"rgba(233,133,153,.12)":T.c1, color:delay===d.s?T.green:T.gray, fontWeight:700, fontSize:14 }}>{d.l}</button>
          ))}
        </div>
      </div>
      {ph==="wait" ? (
        <div style={{ textAlign:"center", padding:"20px 0" }}>
          <div style={{ fontSize:54, fontWeight:900, color:T.white, marginBottom:10 }}>{cnt}</div>
          <div style={{ fontSize:14, color:T.gray, marginBottom:20 }}>Chamada chegará em instantes. Mantenha a tela ligada.</div>
          <button onClick={()=>setPh("idle")} style={{ color:T.gray, background:"none", border:"none", fontSize:13, cursor:"pointer" }}>Cancelar</button>
        </div>
      ) : (
        <Btn label="Simular chamada" onClick={begin} icon={<PhoneCall size={18}/>}/>
      )}
      <p style={{ fontSize:12, color:T.gray, lineHeight:1.6, margin:"22px 0 0" }}>O toque e a vibração funcionam melhor no celular. No iPhone o navegador não vibra, e se o aparelho estiver no silencioso o toque pode não tocar, mas a tela da chamada aparece normalmente.</p>
    </div>
  );
}

// ─── Discreet mode ────────────────────────────────────────────────────────────
function DMode({ back }: { back:()=>void }) {
  const [on,setOn]=useState(false);
  const toggle=()=>{ setOn(a=>{toast[a?"info":"ok"](a?"Modo discreto desativado.":"Modo discreto ativado. Volume 3× para emergência.");return!a;}); };
  return (
    <div className="screen" style={{ padding:"16px 24px 40px", overflowY:"auto", background:on?"#1A0810":T.bg, transition:"background .5s" }}>
      <div style={{ marginBottom:24 }}><Back onBack={back} dim={on}/></div>
      <div style={{ width:66, height:66, borderRadius:22, background:on?"rgba(255,166,184,.12)":"rgba(92,125,143,.09)", border:on?"1px solid rgba(255,166,184,.25)":`1px solid ${T.bdr}`, display:"flex", alignItems:"center", justifyContent:"center", marginBottom:22, transition:"all .3s" }}>
        <Radio size={32} color={on?T.lilac:T.blue} strokeWidth={1.8}/>
      </div>
      <h1 style={{ fontSize:24, fontWeight:800, color:on?"#FFFFFF":T.white, margin:"0 0 8px", letterSpacing:-.3 }}>Modo discreto</h1>
      <p style={{ fontSize:14, color:on?"rgba(255,255,255,.60)":T.gray, margin:"0 0 24px", lineHeight:1.65 }}>Acione uma emergência sem chamar atenção. O app pode se disfarçar enquanto monitora silenciosamente sua segurança.</p>
      {on && (
        <div style={{ background:"rgba(255,166,184,.08)", borderRadius:16, padding:16, border:"1px solid rgba(255,166,184,.22)", marginBottom:22 }}>
          <div style={{ display:"flex", gap:10, alignItems:"center", marginBottom:8 }}>
            <div style={{ width:9, height:9, borderRadius:"50%", background:T.lilac, animation:"dot-blink 2s infinite" }}/>
            <span style={{ color:T.lilac, fontSize:14, fontWeight:700 }}>Monitorando ativamente</span>
          </div>
          <p style={{ fontSize:13, color:"rgba(255,255,255,.60)", margin:0, lineHeight:1.55 }}>Para acionar emergência: pressione o botão de volume <strong style={{ color:T.lilac }}>3× rapidamente</strong>.</p>
        </div>
      )}
      <div style={{ display:"flex", flexDirection:"column", gap:8, marginBottom:32 }}>
        <SecLabel>Configurações</SecLabel>
        {[{l:"Gesto de ativação",v:"Volume 3 vezes"},{l:"Modo de disfarce",v:"Calculadora"},{l:"Vibração de confirmação",v:"Ativada"},{l:"Notificação silenciosa",v:"Ativada"}].map((it,i)=>(
          <div key={i} style={{ background:on?"rgba(255,255,255,.07)":T.c1, borderRadius:13, padding:"14px 16px", border:`1px solid ${on?"rgba(255,255,255,.10)":T.bdr}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <span style={{ fontSize:14, color:on?"#FFFFFF":T.white }}>{it.l}</span>
            <span style={{ fontSize:13, color:on?"rgba(255,255,255,.50)":T.gray }}>{it.v}</span>
          </div>
        ))}
      </div>
      <button onClick={toggle} style={{ width:"100%", padding:18, borderRadius:16, border:on?"1.5px solid rgba(237,118,136,.35)":"1.5px solid rgba(233,133,153,.32)", background:on?"rgba(237,118,136,.12)":"rgba(233,133,153,.10)", color:on?T.red:T.green, fontWeight:800, fontSize:16, cursor:"pointer", transition:"all .3s" }}>
        {on?"Desativar modo discreto":"Ativar modo discreto"}
      </button>
    </div>
  );
}

// ─── Profile ──────────────────────────────────────────────────────────────────
function useMyName() {
  const [n,setN]=useState("");
  useEffect(()=>{ supabase.from("profiles").select("full_name").maybeSingle().then(({data})=>setN(data?.full_name??"")); },[]);
  return n;
}

function Profile({ go }: { go:(s:Screen)=>void }) {
  const [info,setInfo]=useState({name:"",email:"",since:"",days:0,contacts:0,entries:0});
  useEffect(()=>{ (async()=>{
    const {data:u}=await supabase.auth.getUser(); const user=u.user; if(!user) return;
    const [p,c,d]=await Promise.all([
      supabase.from("profiles").select("full_name").maybeSingle(),
      supabase.from("contacts").select("id",{count:"exact",head:true}),
      supabase.from("diary_entries").select("id",{count:"exact",head:true}),
    ]);
    const created=new Date(user.created_at);
    setInfo({ name:p.data?.full_name||"", email:user.email??"", since:created.toLocaleDateString("pt-BR",{month:"short",year:"numeric"}),
      days:Math.max(1,Math.ceil((Date.now()-created.getTime())/86400000)), contacts:c.count??0, entries:d.count??0 });
  })(); },[]);
  const stats=[{v:String(info.days),l:"Dias de conta"},{v:String(info.contacts),l:"Contatos"},{v:String(info.entries),l:"Registros"}];
  const items: {icon:React.ReactNode; label:string; s:Screen}[] = [
    {icon:<Users size={18}/>,      label:"Contatos de confiança",  s:"contacts"},
    {icon:<Bell size={18}/>,       label:"Notificações",            s:"settings"},
    {icon:<Lock size={18}/>,       label:"Privacidade e segurança", s:"settings"},
    {icon:<Settings size={18}/>,   label:"Configurações",           s:"settings"},
    {icon:<HelpCircle size={18}/>, label:"Ajuda",                   s:"settings"},
    {icon:<MessageSquare size={18}/>, label:"Feedback",             s:"feedback"},
  ];
  return (
    <div className="screen" style={{ padding:"0 20px 40px", overflowY:"auto" }}>
      <h1 style={{ fontSize:20, fontWeight:800, color:T.white, margin:"12px 0 22px", letterSpacing:-.3 }}>Perfil</h1>
      <Crd sx={{ marginBottom:16 }}>
        <div style={{ display:"flex", gap:16, alignItems:"center", marginBottom:18 }}>
          <div style={{ width:64, height:64, borderRadius:20, background:`linear-gradient(145deg,${T.c3} 0%,${T.green} 100%)`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26, fontWeight:900, color:"#FFFFFF", flexShrink:0 }}>{(info.name||info.email||"?")[0].toUpperCase()}</div>
          <div>
            <div style={{ fontSize:18, fontWeight:800, color:T.white, letterSpacing:-.3 }}>{info.name||"Sem nome"}</div>
            <div style={{ fontSize:13, color:T.gray, marginTop:2 }}>{info.email}</div>
            <div style={{ fontSize:12, color:T.blue, marginTop:4, display:"flex", gap:5, alignItems:"center" }}>
              <div style={{ width:6, height:6, borderRadius:"50%", background:T.green }}/>
              Membro desde {info.since}
            </div>
          </div>
        </div>
        <div style={{ height:1, background:T.bdr, margin:"0 0 14px" }}/>
        <div style={{ display:"flex", justifyContent:"space-around" }}>
          {stats.map((s,i)=>(
            <div key={i} style={{ textAlign:"center" }}>
              <div style={{ fontSize:22, fontWeight:800, color:T.green }}>{s.v}</div>
              <div style={{ fontSize:11, color:T.gray, marginTop:2 }}>{s.l}</div>
            </div>
          ))}
        </div>
      </Crd>
      <SecLabel>Conta</SecLabel>
      <div style={{ display:"flex", flexDirection:"column", gap:4, marginBottom:20 }}>
        {items.map((item,i)=>(
          <button key={i} onClick={()=>go(item.s)} style={{ display:"flex", alignItems:"center", gap:14, padding:"15px 16px", background:T.c1, borderRadius:14, border:`1px solid ${T.bdr}`, cursor:"pointer", marginBottom:4, boxShadow:"0 1px 4px rgba(42,31,40,.04)" }}>
            <div style={{ color:T.blue }}>{item.icon}</div>
            <span style={{ flex:1, color:T.white, fontSize:14, fontWeight:500, textAlign:"left" }}>{item.label}</span>
            <ChevronRight size={16} color={T.gray}/>
          </button>
        ))}
      </div>
      <button onClick={async()=>{ await supabase.auth.signOut(); }} style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, width:"100%", padding:15, borderRadius:14, background:"rgba(237,118,136,.08)", border:"1px solid rgba(237,118,136,.18)", color:T.red, fontSize:14, fontWeight:600, cursor:"pointer" }}>
        <LogOut size={16}/>Sair da conta
      </button>
    </div>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────
function SettingsS({ back }: { back:()=>void }) {
  const [sw,setSw]=useState({loc:true,notif:true,two:false,confirm:true});
  const [delOpen,setDelOpen]=useState(false); const [delTxt,setDelTxt]=useState(""); const [delBusy,setDelBusy]=useState(false);
  const doDelete=async()=>{
    setDelBusy(true);
    const {error}=await supabase.functions.invoke("delete-account",{body:{confirm:"EXCLUIR"}});
    if(error){ setDelBusy(false); return toast.warn("Não foi possível excluir a conta. Tente de novo."); }
    await supabase.auth.signOut({scope:"local"});
    toast.ok("Conta excluída.");
  };
  useEffect(()=>{ supabase.from("profiles").select("panic_confirm,pref_location,pref_notif").maybeSingle().then(({data})=>{ if(data) setSw(s=>({...s,confirm:data.panic_confirm,loc:data.pref_location,notif:data.pref_notif})); }); },[]);
  const COLS={loc:"pref_location",notif:"pref_notif",confirm:"panic_confirm"} as const;
  const toggle=(k:"loc"|"notif"|"two"|"confirm")=>{
    if(k==="two") return;
    const v=!sw[k]; setSw(s=>({...s,[k]:v}));
    supabase.auth.getUser().then(({data:u})=>supabase.from("profiles").update({[COLS[k]]:v}).eq("id",u.user!.id)).then(({error})=>{
      if(error){ setSw(s=>({...s,[k]:!v})); toast.warn("Não foi possível salvar."); }
    });
  };
  const Toggle=({on,onChange}:{on:boolean;onChange:()=>void})=>(
    <button onClick={onChange} style={{ width:44, height:26, borderRadius:13, background:on?"rgba(233,133,153,.9)":"rgba(144,135,160,.18)", border:"none", cursor:"pointer", position:"relative", transition:"background .25s", flexShrink:0 }}>
      <div style={{ position:"absolute", top:3, left:on?20:3, width:20, height:20, borderRadius:"50%", background:"#FFFFFF", transition:"left .25s", boxShadow:"0 1px 4px rgba(0,0,0,.18)" }}/>
    </button>
  );
  if(delOpen) return (
    <div className="screen" style={{ padding:"16px 24px 40px" }}>
      <div style={{ marginBottom:24 }}><Back onBack={()=>{ setDelOpen(false); setDelTxt(""); }}/></div>
      <h1 style={{ fontSize:22, fontWeight:800, color:T.red, margin:"0 0 10px" }}>Excluir conta</h1>
      <p style={{ fontSize:14, color:T.gray, lineHeight:1.65, margin:"0 0 22px" }}>Isso apaga de forma definitiva sua conta e todos os seus dados: perfil, contatos de confiança, registros do diário e feedbacks. Não dá para desfazer.</p>
      <Fld label="Digite EXCLUIR para confirmar" placeholder="EXCLUIR" value={delTxt} onChange={setDelTxt}/>
      <div style={{ height:16 }}/>
      <Btn label={delBusy?"Excluindo...":"Excluir minha conta"} v="danger" disabled={delBusy||delTxt.trim().toUpperCase()!=="EXCLUIR"} onClick={doDelete}/>
    </div>
  );
  const secs=[
    {title:"Botão de pânico",items:[
      {l:"Confirmação antes de acionar",sub:"Pede um toque de confirmação antes da contagem de 5 segundos",sw:"confirm" as const},
    ]},
    {title:"Localização",items:[
      {l:"Compartilhamento de localização",sub:"Ativo durante emergências",sw:"loc" as const},
      {l:"Localização em emergência",sub:"Sempre ativo para sua segurança"},
    ]},
    {title:"Notificações",items:[
      {l:"Alertas de segurança",sub:"Notificações críticas",sw:"notif" as const},
      {l:"Lembretes diários",sub:"Dicas e conteúdo educativo"},
    ]},
    {title:"Segurança da conta",items:[
      {l:"Autenticação de dois fatores",sub:"Em breve"},
      {l:"Dados pessoais",sub:"Editar suas informações"},
      {l:"Segurança da conta",sub:"Senha e dispositivos"},
      {l:"Excluir conta",sub:"Remover todos os dados",danger:true},
    ]},
  ];
  return (
    <div className="screen" style={{ padding:"16px 20px 40px", overflowY:"auto" }}>
      <div style={{ marginBottom:20 }}><Back onBack={back}/></div>
      <h1 style={{ fontSize:22, fontWeight:800, color:T.white, margin:"0 0 26px", letterSpacing:-.3 }}>Privacidade e segurança</h1>
      <div style={{ display:"flex", flexDirection:"column", gap:22 }}>
        {secs.map((sec,si)=>(
          <div key={si}>
            <SecLabel>{sec.title}</SecLabel>
            <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
              {sec.items.map((it,ii)=>(
                <div key={ii} onClick={()=>{ if((it as any).danger) setDelOpen(true); }} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", background:T.c1, borderRadius:13, padding:"14px 16px", border:`1px solid ${T.bdr}`, cursor:"pointer", boxShadow:"0 1px 4px rgba(42,31,40,.04)" }}>
                  <div>
                    <div style={{ color:(it as any).danger?T.red:T.white, fontSize:14 }}>{it.l}</div>
                    <div style={{ color:T.gray, fontSize:11, marginTop:2 }}>{it.sub}</div>
                  </div>
                  {(it as any).sw ? <Toggle on={sw[(it as any).sw]} onChange={()=>toggle((it as any).sw)}/>
                    : <ChevronRight size={15} color={T.gray}/>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Feedback ─────────────────────────────────────────────────────────────────
function Feedback({ back }: { back:()=>void }) {
  const [r,setR]=useState(0); const [hov,setHov]=useState(0); const [cat,setCat]=useState(""); const [txt,setTxt]=useState("");
  const sub=async()=>{ if(!r){toast.warn("Selecione uma avaliação.");return;} const {error}=await supabase.from("feedback").insert({rating:r,category:cat||null,comment:txt.trim()||null}); if(error){toast.warn("Não foi possível enviar.");return;} toast.ok("Obrigada pelo seu feedback!"); back(); };
  return (
    <div className="screen" style={{ padding:"16px 24px 40px", overflowY:"auto" }}>
      <div style={{ marginBottom:24 }}><Back onBack={back}/></div>
      <h1 style={{ fontSize:24, fontWeight:800, color:T.white, margin:"0 0 6px", letterSpacing:-.3 }}>Como podemos melhorar?</h1>
      <p style={{ fontSize:14, color:T.gray, margin:"0 0 32px" }}>Sua opinião é fundamental para o Eva.</p>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.blue, marginBottom:14 }}>Avaliação geral</div>
        <div style={{ display:"flex", gap:10 }}>
          {[1,2,3,4,5].map(s=>(
            <button key={s} onMouseEnter={()=>setHov(s)} onMouseLeave={()=>setHov(0)} onClick={()=>setR(s)} style={{ background:"none", border:"none", cursor:"pointer", padding:4, transition:"transform .15s", transform:(hov||r)>=s?"scale(1.15)":"scale(1)" }}>
              <Star size={36} color="#FFD700" fill={(hov||r)>=s?"#FFD700":"none"} strokeWidth={1.5}/>
            </button>
          ))}
        </div>
        {r>0 && <p style={{ fontSize:12, color:T.gray, margin:"8px 0 0" }}>{["","Horrível","Ruim","Regular","Bom","Excelente!"][r]}</p>}
      </div>
      <div style={{ marginBottom:22 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.blue, marginBottom:12 }}>Categoria</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
          {["Funcionalidade","Design","Emergência","Segurança","Conteúdo","Privacidade","Outro"].map(c=>(
            <button key={c} onClick={()=>setCat(c)} style={{ padding:"7px 16px", borderRadius:20, border:`1px solid ${cat===c?T.green:T.bdr}`, background:cat===c?"rgba(233,133,153,.12)":T.c1, color:cat===c?T.green:T.gray, fontSize:12, fontWeight:500, cursor:"pointer", transition:"all .18s" }}>{c}</button>
          ))}
        </div>
      </div>
      <div style={{ marginBottom:28 }}>
        <div style={{ fontSize:13, fontWeight:600, color:T.blue, marginBottom:10 }}>Comentário <span style={{ color:T.gray, fontWeight:400 }}>(opcional)</span></div>
        <textarea value={txt} onChange={e=>setTxt(e.target.value)} placeholder="Conte o que você pensa sobre o Eva..." style={{ width:"100%", padding:"14px 16px", background:"rgba(255,166,184,.07)", border:"1px solid rgba(255,166,184,.22)", borderRadius:15, color:T.white, fontSize:14, outline:"none", resize:"none", minHeight:120, lineHeight:1.65 }}/>
      </div>
      <Btn label="Enviar feedback" onClick={sub} icon={<Send size={16}/>}/>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────
const TABS: Tab[] = ["home","map","support","diary","profile"];
const T2S: Record<Tab,Screen> = {home:"home",map:"map",support:"support",diary:"diary",profile:"profile"};
const BACK: Partial<Record<Screen,Screen>> = {
  ob2:"ob1", ob3:"ob2",
  register:"login", recover:"login",
  emergency:"home", contacts:"home", accompany:"home",
  fcall:"home", dmode:"home",
  cdetail:"support", dnew:"diary",
  settings:"profile", feedback:"profile",
};

function useIsPhone() {
  const q = "(max-width: 600px)";
  const [p, setP] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const h = () => setP(m.matches);
    m.addEventListener("change", h);
    return () => m.removeEventListener("change", h);
  }, []);
  return p;
}

export default function App() {
  const phone = useIsPhone();
  const [s,setS]=useState<Screen>(IS_RECOVERY?"newpass":"ob1");
  const [tab,setTab]=useState<Tab>("home");
  useEffect(()=>{
    supabase.auth.getSession().then(({data})=>{ if(data.session) setS(c=>c==="ob1"?"home":c); });
    const {data:sub}=supabase.auth.onAuthStateChange((ev)=>{ if(ev==="SIGNED_OUT") setS("login"); if(ev==="PASSWORD_RECOVERY") setS("newpass"); });
    return ()=>sub.subscription.unsubscribe();
  },[]);
  const go=(sc:Screen)=>setS(sc);
  const back=()=>setS(BACK[s]??"home");
  const onTab=(t:Tab)=>{setTab(t);setS(T2S[t]);};
  const showNav=TABS.includes(s as Tab);

  const render=()=>{
    switch(s){
      case "ob1":       return <OB1 next={()=>go("ob2")}/>;
      case "ob2":       return <OB2 next={()=>go("ob3")} back={()=>go("ob1")}/>;
      case "ob3":       return <OB3 next={()=>go("login")} back={()=>go("ob2")}/>;
      case "login":     return <Login next={()=>go("home")} toReg={()=>go("register")} toRecover={()=>go("recover")}/>;
      case "register":  return <Register next={()=>go("home")} back={back}/>;
      case "recover":   return <Recover back={back}/>;
      case "newpass":   return <NewPass done={()=>go("home")}/>;
      case "home":      return <HomeScreen go={go}/>;
      case "emergency": return <Emergency back={back}/>;
      case "contacts":  return <Contacts back={back}/>;
      case "accompany": return <Accompany back={back}/>;
      case "map":       return <MapS/>;
      case "support":   return <Support goCd={()=>go("cdetail")}/>;
      case "cdetail":   return <CDetail back={back}/>;
      case "diary":     return <Diary go={go}/>;
      case "dnew":      return <DiaryNew back={back}/>;
      case "fcall":     return <FCall back={back}/>;
      case "dmode":     return <DMode back={back}/>;
      case "profile":   return <Profile go={go}/>;
      case "settings":  return <SettingsS back={back}/>;
      case "feedback":  return <Feedback back={back}/>;
      default:          return <HomeScreen go={go}/>;
    }
  };

  return (
    <>
      <style>{CSS}</style>
      <div style={{ height:phone?"100dvh":undefined, minHeight:phone?undefined:"100vh", display:"flex", alignItems:"center", justifyContent:"center", background:phone?T.bg:"linear-gradient(150deg,#F8D0DC 0%,#FEF0F5 40%,#F8D0DC 100%)", padding:phone?0:24, fontFamily:"'Inter',system-ui,-apple-system,sans-serif" }}>
        <div style={phone ? { width:"100%", height:"100%", background:T.bg, overflow:"hidden", display:"flex", flexDirection:"column", position:"relative", paddingTop:"env(safe-area-inset-top, 0px)" } : { width:390, height:844, borderRadius:48, background:T.bg, overflow:"hidden", boxShadow:"0 40px 100px rgba(201,85,112,.22),0 0 0 1px rgba(255,166,184,.25),inset 0 0 0 1px rgba(255,166,184,.12)", display:"flex", flexDirection:"column", position:"relative" }}>
          {!phone && <div style={{ position:"absolute", top:0, left:"50%", transform:"translateX(-50%)", width:120, height:32, background:T.bg, borderBottomLeftRadius:16, borderBottomRightRadius:16, zIndex:10 }}/>}
          {!phone && <SBar/>}
          <div style={{ flex:1, overflowY:"auto", overflowX:"hidden" }}>{render()}</div>
          {showNav && <BNav tab={tab} setTab={onTab} phone={phone}/>}
          <Toasts/>
        </div>
      </div>
    </>
  );
}
