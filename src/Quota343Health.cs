using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  // No account identifier, website address, response body, raw DOM, quota numeric value or credentials.
  // This bounded local receipt contains only a session timestamp and fixed diagnostic enums.
  readonly List<Obj> quota343Health=new List<Obj>();
  readonly Dictionary<int,string> quota343HealthAccounts=new Dictionary<int,string>();
  long quota343BootAt;int quota343Ordinal;
  readonly HashSet<string> quota343AutoSeen=new HashSet<string>(StringComparer.Ordinal);
  int quota343StartupCount;
  bool Quota343FixtureMode {get{return test&&(quota342||quota343||quota344||quota345||quota346||quota347)&&fixture;}}
  bool Quota343Diagnostics {get{return !test||quota343||quota344||quota345||quota346||quota347||official412;}}
  bool Quota345Diagnostics {get{return !test||quota345||quota346||quota347;}}
  bool Quota345StartupAvailable(){
    if(test)return quota343StartupCount<2;
    // 3.4.7 live verification is explicitly selected manual/new bind only.
    if(Quota347Mode)return false;
    if(quota343StartupCount>=1)return false;
    try{string d=Path.Combine(root,"build");if(Directory.Exists(d)&&(File.GetAttributes(d)&FileAttributes.ReparsePoint)!=0)return false;return !File.Exists(Path.Combine(d,"quota347-verification.json"));}catch{return false;}
  }
  // The single remaining production verification is reserved before issuing normal website navigation.
  // A failed read is not silently retried after restart. Explicit later user binds/refreshes remain separate.
  bool Quota345ReserveStartup(){
    if(test)return quota343StartupCount<2;
    if(!Quota345StartupAvailable())return false;
    try{string d=Path.Combine(root,"build");Directory.CreateDirectory(d);if((File.GetAttributes(d)&FileAttributes.ReparsePoint)!=0)return false;
      using(var f=new FileStream(Path.Combine(d,"quota347-verification.json"),FileMode.CreateNew,FileAccess.Write,FileShare.None))
      using(var writer=new StreamWriter(f))writer.Write(js.Serialize(new{mode="live",attempted=true,timestamp=Quota342Now()}));
      return true;
    }catch{return false;}
  }
  string Quota345Origin(string source){
    Uri u;if(!Uri.TryCreate(source,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||!String.IsNullOrEmpty(u.UserInfo))return "other";
    return u.Host=="muse.ai"?"main":u.Host=="www.muse.ai"?"www":u.Host=="app.muse.ai"?"app":Quota343FixtureMode&&u.Host=="fixture.example"?"fixture":"other";
  }
  readonly Dictionary<string,string> quota345FixtureOverride=new Dictionary<string,string>(StringComparer.Ordinal);
  string Quota345FixtureReason(string account,string side){
    string reason;
    if(!test||!quota345||!quota345FixtureOverride.TryGetValue(account,out reason))return null;
    if(!reason.StartsWith(side+"-",StringComparison.Ordinal))return null;
    return reason.EndsWith("-environment",StringComparison.Ordinal)?"environment-mismatch":reason.EndsWith("-path",StringComparison.Ordinal)?"profile-path-mismatch":reason.EndsWith("-private",StringComparison.Ordinal)?"private-profile":reason.EndsWith("-name",StringComparison.Ordinal)?"profile-mismatch":null;
  }
  string Quota345Identity(Microsoft.Web.WebView2.Core.CoreWebView2 core,string account,Quota344Binding binding,out Obj evidence){
    evidence=new Obj{{"environmentMatch",false},{"wrapperRefEqual",false},{"profileNameMatch",false},{"profilePathMatch",false},{"nonPrivate",false},{"boundComparison",binding!=null}};
    try{
      var environment=core.Environment;var profile=core.Profile;
      bool equal=environment!=null&&!String.IsNullOrEmpty(environment.UserDataFolder)&&environment.UserDataFolder==env.UserDataFolder&&(binding==null||environment.UserDataFolder==binding.DataFolder);
      bool name=profile!=null&&profile.ProfileName=="Muse_"+account;
      bool path=profile!=null&&!String.IsNullOrEmpty(profile.ProfilePath)&&(binding==null||profile.ProfilePath==binding.ProfilePath);
      bool nonPrivate=profile!=null&&!profile.IsInPrivateModeEnabled;
      string simulated=Quota345FixtureReason(account,binding!=null?"reader":"bound");
      if(simulated=="environment-mismatch")equal=false;if(simulated=="profile-path-mismatch")path=false;if(simulated=="private-profile")nonPrivate=false;if(simulated=="profile-mismatch")name=false;
      evidence["environmentMatch"]=equal;evidence["wrapperRefEqual"]=Object.ReferenceEquals(environment,env);evidence["profileNameMatch"]=name;evidence["profilePathMatch"]=path;evidence["nonPrivate"]=nonPrivate;
      return !equal?"environment-mismatch":!name?"profile-mismatch":!path?"profile-path-mismatch":!nonPrivate?"private-profile":null;
    }catch{return "profile-inspection-failed";}
  }
  Obj Quota345LayoutProjection(Obj input){
    if(input==null)return null;
    var d=new Obj();foreach(string k in new[]{"ready","viewport","login","loginAutocomplete","loginLabel","loginHeading","challenge"})d[k]=input.ContainsKey(k)&&true.Equals(input[k]);
    foreach(string k in new[]{"knownMenu","menuNav","menuMain","menuMainNav","menuHit","menuLower","iconOnlyLower","settingsKnown","settingsExpand","settingsDialog","usageLabel"}){int n;d[k]=Int32.TryParse(Str(input,k),out n)?Math.Max(0,Math.Min(2,n)):0;}
    return d;
  }
  Obj Quota345AssetProjection(Obj input){
    var d=new Obj();foreach(string k in new[]{"available","complete","found","unique"})d[k]=input!=null&&input.ContainsKey(k)&&true.Equals(input[k]);
    foreach(string k in new[]{"checked","candidates"}){int n;d[k]=input!=null&&Int32.TryParse(Str(input,k),out n)?Math.Max(0,Math.Min(33,n)):0;}
    return d;
  }
  async Task<Obj> Quota345LayoutProbe(Microsoft.Web.WebView2.Core.CoreWebView2 core){
    try{
      string script=Asset("quota342-page.js").Replace("/*quota345-diag*/'none'","/*quota345-diag*/'layout'");
      var task=core.ExecuteScriptAsync(script);if(await Task.WhenAny(task,Task.Delay(1500))!=task){Quota342ObserveFault(task);return null;}
      return Quota345LayoutProjection(js.DeserializeObject(await task) as Obj);
    }catch{return null;}
  }
  async Task<Obj> Quota345AssetProbe(Microsoft.Web.WebView2.Core.CoreWebView2 core){
    try{
      // Await a local JS diagnostic in the existing authorized view. Only public, already-loaded static
      // cache entries are inspected by the script with credentials omitted; no private action invocation.
      string script=Asset("quota342-page.js").Replace("/*quota345-assets*/'none'","/*quota345-assets*/'assets'");
      var task=core.CallDevToolsProtocolMethodAsync("Runtime.evaluate",js.Serialize(new{expression=script,awaitPromise=true,returnByValue=true,silent=true}));
      if(await Task.WhenAny(task,Task.Delay(4200))!=task){Quota342ObserveFault(task);return Quota345AssetProjection(null);}
      var raw=js.DeserializeObject(await task) as Obj;var result=raw!=null&&raw.ContainsKey("result")?raw["result"] as Obj:null;
      return Quota345AssetProjection(result!=null&&result.ContainsKey("value")?result["value"] as Obj:null);
    }catch{return Quota345AssetProjection(null);}
  }
  void Quota345BoundEvidence(Obj diag,Quota344Binding b){
    if(diag==null||b==null||!Quota345Diagnostics)return;
    diag["boundOrigin"]=Quota345Origin(b.Source);diag["boundIdentity"]=b.Identity;
    if(b.Layout!=null)diag["boundLayout"]=b.Layout;if(b.PublicAssets!=null)diag["publicAssets"]=b.PublicAssets;
  }
  Task<object> Quota345PerturbFixture(Obj a){
    if(!test||!quota345||!fixture)throw new Exception("仅隔离验收。");
    string id=Key(a),scene=Str(a,"scene");
    if(scene=="clear")quota345FixtureOverride.Remove(id);
    else if(System.Text.RegularExpressions.Regex.IsMatch(scene,"^(bound|reader)-(environment|path|private|name)$"))quota345FixtureOverride[id]=scene;
    else throw new Exception("未知合成条件。");
    return Task.FromResult<object>(true);
  }
  sealed class Quota344Binding {
    public string Account,Slot,Token,Source,Profile,DataFolder,ProfilePath;
    public Obj Identity,Layout,PublicAssets;
    public Microsoft.Web.WebView2.WinForms.WebView2 View;
    public LoginState Visit;
    public int Step;
  }
  readonly HashSet<string> quota344ProofReasons=new HashSet<string>(StringComparer.Ordinal){
    "environment-mismatch","profile-path-mismatch","private-profile","profile-inspection-failed","token-missing","owner-mismatch","view-missing","visit-not-current","visit-not-ready","area-blocked","profile-mismatch","profile-case","source-not-official","source-changed","token-changed","binding-changed","marker-missing","login-visible","editor-not-ready","proof-not-ready","proof-timeout","proof-error","awaiting-reply","busy","user-active","generation-active","foreign-popup","lease-lost","cleanup-unavailable","visible-view"
  };
  bool quota344Proving=false;
  string Quota344Capture(string account,string slot,out Quota344Binding snapshot){
    snapshot=null;
    if(active)return "busy";
    if(String.IsNullOrEmpty(slot))return "token-missing";
    if(awaitingReply.ContainsKey(slot))return "awaiting-reply";
    string token,owner;
    if(!tokens.TryGetValue(slot,out token)||String.IsNullOrEmpty(token))return "token-missing";
    if(!owners.TryGetValue(slot,out owner)||owner!=account)return "owner-mismatch";
    Microsoft.Web.WebView2.WinForms.WebView2 view;LoginState visit;
    if(!tabs.TryGetValue(slot,out view)||view==null||view.IsDisposed||view.CoreWebView2==null)return "view-missing";
    if(!visits.TryGetValue(slot,out visit)||!Current(visit))return "visit-not-current";
    // Area is a lossy monitor cache: a delayed observation of 'page' must not negate a genuine binding.
    // Explicit login/error states remain a rejection; readiness is actively proved on the bound document.
    if(visit.Area=="form"||visit.Area=="failed")return "area-blocked";
    if(visit.Initial&&visit.Area=="waiting")return "visit-not-ready";
    var profile=view.CoreWebView2.Profile.ProfileName;string expected="Muse_"+account;
    string source=view.CoreWebView2.Source;
    if(!IsChat(source))return "source-not-official";
    Obj identity;var identityError=Quota345Identity(view.CoreWebView2,account,null,out identity);
    snapshot=new Quota344Binding{Account=account,Slot=slot,Token=token,Source=source,Profile=profile,View=view,Visit=visit,Step=visit.Step,Identity=identity};
    if(profile!=expected)return String.Equals(profile,expected,StringComparison.OrdinalIgnoreCase)?"profile-case":"profile-mismatch";
    if(identityError!=null)return identityError;
    snapshot.DataFolder=view.CoreWebView2.Environment.UserDataFolder;snapshot.ProfilePath=view.CoreWebView2.Profile.ProfilePath;
    return null;
  }
  string Quota344Check(Quota344Binding original){
    if(original==null)return "binding-changed";
    Quota344Binding current;var reason=Quota344Capture(original.Account,original.Slot,out current);
    if(reason!=null)return reason;
    if(current.Token!=original.Token)return "token-changed";
    if(current.Source!=original.Source)return "source-changed";
    if(current.View!=original.View||current.Visit!=original.Visit||current.Step!=original.Step||current.Profile!=original.Profile||current.DataFolder!=original.DataFolder||current.ProfilePath!=original.ProfilePath)return "binding-changed";
    return null;
  }
  async Task<string> Quota344LiveProof(Quota344Binding snapshot){
    var reason=Quota344Check(snapshot);if(reason!=null)return reason;
    try{
      // 'quotaProof' is an early-return bridge operation on the exact existing bound view; no draft or message content.
      var task=PageAction(snapshot.Slot,"quotaProof",new{token=snapshot.Token});
      if(await Task.WhenAny(task,Task.Delay(1600))!=task){Quota342ObserveFault(task);return "proof-timeout";}
      var result=await task;
      reason=Quota344Check(snapshot);if(reason!=null)return reason;
      if(result!=null&&result.ContainsKey("ok")&&true.Equals(result["ok"])&&Str(result,"reason")=="verified")return null;
      string reported=result==null?"":Str(result,"reason");
      return quota344ProofReasons.Contains(reported)?reported:"proof-error";
    }catch{return Quota344Check(snapshot)??"proof-error";}
  }
  bool Quota343BoundSlot(string account,string slot){Quota344Binding s;return Quota344Capture(account,slot,out s)==null;}
  async Task<object> Quota344PerturbFixture(Obj a){
    if(!test||!quota344||!fixture)throw new Exception("仅隔离验收。");
    string id=Key(a),scene=Str(a,"scene");
    if(!tabs.ContainsKey(id)||!visits.ContainsKey(id))throw new Exception("合成账号网页未打开。");
    var visit=visits[id];var w=tabs[id].CoreWebView2;
    switch(scene){
      case "stale-area":visit.Area="page";break;
      case "form-area":visit.Area="form";break;
      case "marker-missing":await w.ExecuteScriptAsync("delete window.__roundtableSelectedInput");break;
      case "login":await w.ExecuteScriptAsync("document.body.insertAdjacentHTML('beforeend','<input type=password id=quota344login>')");break;
      case "clear-login":await w.ExecuteScriptAsync("document.getElementById('quota344login')?.remove()");break;
      case "source-change":await w.ExecuteScriptAsync("history.replaceState(null,'','/chat.html?quota344changed=1')");break;
      case "source-restore":await w.ExecuteScriptAsync("history.replaceState(null,'','/chat.html?room="+id+"')");break;
      case "owner-change":
        string peer=Str(a,"peer");if(!System.Text.RegularExpressions.Regex.IsMatch(peer,"^[A-F0-9]{12}$"))throw new Exception("合成参数无效。");owners[id]=peer;break;
      case "owner-restore":
        if(w.Profile.ProfileName!="Muse_"+id)throw new Exception("合成配置不匹配。");owners[id]=id;break;
      case "token-missing":InvalidateBinding(id);break;
      default:throw new Exception("未知合成场景。");
    }
    return new{area=visit.Area,bound=tokens.ContainsKey(id)};
  }
  void Quota343InitHealth(){
    if(!Quota343Diagnostics)return;
    quota343BootAt=Quota342Now();Quota343WriteHealth();
  }
  void Quota343WriteHealth(){
    if(!Quota343Diagnostics)return;
    try{
      string dir=Path.Combine(root,"build");Directory.CreateDirectory(dir);
      if((File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)return;
      string path=Path.Combine(dir,test?(official412?"quota412-health-fixture.json":quota347?"quota348-health-fixture.json":quota346?"quota346-health-fixture.json":quota345?"quota345-health-fixture.json":quota344?"quota344-health-fixture.json":"quota343-health-fixture.json"):"quota348-health.json");
      if(File.Exists(path)&&(File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)return;
      string temp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
      string state=quota343Health.Count==0?"waiting-confirmed-bind":Str(quota343Health[quota343Health.Count-1],"result")=="pending"?"reading":"attempt-completed";
      try{
        using(var f=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None))
        using(var writer=new StreamWriter(f))writer.Write(js.Serialize(new{mode=test?"fixture":"live",timestamp=quota343BootAt,state=state,attempts=quota343Health}));
        if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);
      }finally{if(File.Exists(temp))File.Delete(temp);}
    }catch{}
  }
  Obj Quota343BeginHealth(string account,string trigger,bool attempted=true){
    if(trigger!="startup"&&trigger!="bind")trigger="manual";
    if(!Quota343Diagnostics)return null;
    var d=new Obj{{"ordinal",++quota343Ordinal},{"timestamp",Quota342Now()},{"trigger",trigger},{"attempted",attempted},{"phase","opening"},{"result","pending"},{"reason","waiting"},{"metricKind","unknown"},{"validated",false},{"cacheCommitted",false},{"cacheResult","pending"}};
    quota343Health.Add(d);quota343HealthAccounts[quota343Ordinal]=account;if(quota343Health.Count>64){quota343HealthAccounts.Remove(Convert.ToInt32(quota343Health[0]["ordinal"]));quota343Health.RemoveAt(0);}
    if(attempted)Quota343Stage(d,account,"opening");return d;
  }
  object Quota343Reject(string account,string trigger,string status,string reason,Quota344Binding binding=null){
    if(test&&quota343&&!quota344&&!quota345&&quota344ProofReasons.Contains(reason)&&reason!="busy")reason="binding-lost";
    string phase=quota344ProofReasons.Contains(reason)||reason=="binding-lost"?"proof":"opening";
    var d=Quota343BeginHealth(account,trigger,false);Quota345BoundEvidence(d,binding);Quota343FinishHealth(d,phase,status,reason);
    return new{status=status,account=account,slot="refresh",phase=phase,reason=reason,attempted=false};
  }
  void Quota343Stage(Obj d,string account,string phase){
    if(d==null)return;
    if(!(phase=="proof"||phase=="opening"||phase=="menu"||phase=="settings"||phase=="usage"||phase=="await-settings"||phase=="general"||phase=="read"))return;
    d["phase"]=phase;d["timestamp"]=Quota342Now();Quota343WriteHealth();
    try{Emit(new{@event="quota343Progress",account=account,phase=phase});}catch{}
  }
  void Quota343FinishHealth(Obj d,string phase,string status,string reason,string kind=null){
    if(d==null)return;
    if(!(phase=="proof"||phase=="opening"||phase=="menu"||phase=="settings"||phase=="usage"||phase=="await-settings"||phase=="general"||phase=="read"))phase="read";
    if(!(status=="ok"||status=="cancelled"||status=="timeout"||status=="auth"||status=="blocked"||status=="ambiguous-nav"||status=="not-usage"||status=="unrecognized"||status=="not-visible"||status=="busy"||status=="limit"||status=="throttled"||status=="waiting"))status="unrecognized";
    if(!quota344ProofReasons.Contains(reason)&&!(reason=="validated"||reason=="cancelled"||reason=="timeout"||reason=="auth"||reason=="blocked-route"||reason=="blocked-sensitive-route"||reason=="unexpected-official-route"||reason=="unexpected-query"||reason=="other-origin"||reason=="ambiguous-control"||reason=="missing-control"||reason=="resource-changed"||reason=="unrecognized-fields"||reason=="navigation-failed"||reason=="reader-error"||reason=="binding-lost"||reason=="busy"||reason=="limit"||reason=="throttled"))reason="reader-error";
    bool validated=status=="ok"&&(kind=="usedPct"||kind=="remainingPct"||kind=="tokens"||kind=="limited");
    if(status=="ok"&&!validated){status="unrecognized";reason="unrecognized-fields";}
    d["phase"]=phase;d["result"]=status;d["reason"]=reason;d["timestamp"]=Quota342Now();d["validated"]=validated;d["metricKind"]=validated?kind:"unknown";d["cacheResult"]=validated?"pending":"not-applicable";
    Quota343WriteHealth();
  }
  Task<object> Quota343Commit(Obj a){
    if(!Quota343Diagnostics)return Task.FromResult<object>(false);
    string account=Key(a),bound,result=Str(a,"status");int ordinal;
    if(!Int32.TryParse(Str(a,"ordinal"),out ordinal)||!quota343HealthAccounts.TryGetValue(ordinal,out bound)||bound!=account||
       !(result=="committed"||result=="save-failed"||result=="rejected"))return Task.FromResult<object>(false);
    var d=quota343Health.Find(x=>Convert.ToInt32(x["ordinal"])==ordinal);
    if(d==null||!true.Equals(d["validated"])||Str(d,"cacheResult")!="pending")return Task.FromResult<object>(false);
    d["cacheCommitted"]=result=="committed";d["cacheResult"]=result;d["timestamp"]=Quota342Now();Quota343WriteHealth();
    if(result=="committed"&&Str(d,"readPath")=="direct-subscription"&&d.ContainsKey("entryVerified")&&true.Equals(d["entryVerified"])&&d.ContainsKey("requestAttempted")&&true.Equals(d["requestAttempted"])){Quota347RememberVerified();DirectQuota412NoteCommit(account,d);}
    return Task.FromResult<object>(true);
  }
  Task<object> Quota343HealthFixture(Obj a){
    if(!test||!(quota343||quota344||quota345||quota346||quota347))throw new Exception("仅隔离验收。");
    return Task.FromResult<object>(new{mode="fixture",attempts=quota343Health});
  }
}
class Quota343ReaderWindow : Form {
  readonly bool auto;
  public Quota343ReaderWindow(bool automatic){auto=automatic;}
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr hwnd,IntPtr after,int x,int y,int cx,int cy,uint flags);
  public void ShowIndependent(Form main){
    if(!auto){Show(main);return;}
    var work=Screen.FromControl(main).WorkingArea;var m=main.Bounds;
    Width=Math.Min(Width,work.Width);Height=Math.Min(Height,work.Height);
    bool side=work.Right-m.Right>=Width||m.Left-work.Left>=Width;
    int x=work.Right-m.Right>=Width?m.Right:m.Left-work.Left>=Width?m.Left-Width:Math.Max(work.Left,work.Right-Width);
    StartPosition=FormStartPosition.Manual;Location=new Point(x,Math.Max(work.Top,Math.Min(m.Top,work.Bottom-Height)));
    // Ordinary non-owned, non-activating reader. If no adjacent space, place it behind the main
    // window in z-order, never bring the main or another app to the foreground. Account stop remains available.
    ShowInTaskbar=true;Show();
    if(!side&&!main.IsDisposed)SetWindowPos(Handle,main.Handle,0,0,0,0,0x0001|0x0002|0x0010);
  }
  protected override bool ShowWithoutActivation{get{return auto||base.ShowWithoutActivation;}}
  protected override CreateParams CreateParams{
    get{var p=base.CreateParams;if(auto)p.ExStyle|=0x08000000;return p;}
  }
}
