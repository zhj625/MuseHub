using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  readonly Dictionary<string,long> quota342Last=new Dictionary<string,long>();
  bool quota342Reading=false;
  long Quota342Now(){return (long)(DateTime.UtcNow-new DateTime(1970,1,1,0,0,0,DateTimeKind.Utc)).TotalMilliseconds;}
  object Quota342Status(string status,string account,string slot){return new{status=status,account=account,slot=slot};}
  bool Quota342CanRead(string slot,string account,WebView2 view,long version){
    string owner;WebView2 registered;
    return !IsDisposed&&pane.Visible&&shown==slot&&openVersion==version&&view!=null&&!view.IsDisposed&&view.Visible
      &&tabs.TryGetValue(slot,out registered)&&registered==view&&owners.TryGetValue(slot,out owner)&&owner==account
      &&!loading.Contains(slot)&&!awaitingReply.ContainsKey(slot)&&!active&&view.CoreWebView2!=null&&view.CoreWebView2.Profile.ProfileName=="Muse_"+account&&IsChat(view.CoreWebView2.Source);
  }
  async Task<object> Quota342Read(Obj a){
    var slot=Key(a);var account=Str(a,"profile");WebView2 view;
    long version=openVersion,now=Quota342Now(),last;LoginState visit;
    if(!System.Text.RegularExpressions.Regex.IsMatch(account,"^[A-F0-9]{12}$")||!tabs.TryGetValue(slot,out view)||!visits.TryGetValue(slot,out visit)||!Quota342CanRead(slot,account,view,version))
      return Quota342Status("not-visible",account,slot);
    if(quota342Reading||(quota342Last.TryGetValue(account,out last)&&now-last<8000))
      return Quota342Status("throttled",account,slot);
    quota342Reading=true;quota342Last[account]=now;
    try{
      string source=view.CoreWebView2.Source,script=Asset("quota342-page.js");int step=visit.Step;
      if(String.IsNullOrEmpty(script))return Quota342Status("unrecognized",account,slot);
      string raw=await view.CoreWebView2.ExecuteScriptAsync(script);
      if(!Quota342CanRead(slot,account,view,version)||!Current(visit)||step!=visit.Step||source!=view.CoreWebView2.Source)return Quota342Status("changed",account,slot);
      return Quota342Result(js.DeserializeObject(raw) as Obj,account,slot);
    }catch{return Quota342Status("unrecognized",account,slot);}
    finally{quota342Reading=false;}
  }
  // Fixture navigation is admitted only by a test invocation; never accesses the real site.
  async Task<object> Quota342Fixture(Obj a){
    if(!Quota343FixtureMode)throw new Exception("该入口只用于隔离测试。");
    string id=Key(a),profile=Str(a,"profile"),which=Str(a,"case");
    if(!System.Text.RegularExpressions.Regex.IsMatch(profile,"^[A-F0-9]{12}$")||!System.Text.RegularExpressions.Regex.IsMatch(which,@"^(used|remaining|limited|extra|reset|ambiguous|malformed|private|not-usage|unlabeled|hidden|offscreen|mixed|paired)$"))throw new Exception("隔离参数无效。");
    await handlers["open"](new Obj{{"id",id},{"profile",profile},{"name","Quota synthetic"}});
    var visit=visits[id];visit.Initial=false;visit.Locked=true;
    string url="https://fixture.example/quota342-fixture.html?case="+which;
    var view=tabs[id];view.CoreWebView2.Navigate(url);
    for(int i=0;i<70;i++){await Task.Delay(100);if(view.CoreWebView2.Source==url&&await view.CoreWebView2.ExecuteScriptAsync("document.readyState")=="\"complete\""){quota342Last.Remove(profile);return true;}}
    throw new Exception("隔离页面未加载。");
  }
  readonly Dictionary<string,long> quota342RefreshLast=new Dictionary<string,long>();
  Form quota342Reader;
  bool Quota342Allowed(string link){
    Uri u;if(!Uri.TryCreate(link,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||!String.IsNullOrEmpty(u.UserInfo))return false;
    return Quota343FixtureMode?u.Host=="fixture.example":u.Host=="muse.ai"||u.Host=="www.muse.ai"||u.Host=="app.muse.ai";
  }
  bool Quota342NavigationAllowed(string link){
    if(!Quota342Allowed(link))return false;
    var u=new Uri(link);string path=u.AbsolutePath,query=u.Query,fragment=u.Fragment;
    if(Quota343FixtureMode&&path=="/quota342-navigation.html")
      return System.Text.RegularExpressions.Regex.IsMatch(query,@"^\?case=[a-z-]+$")&&(fragment==""||fragment=="#"||fragment=="#settings"||fragment=="#usage");
    // Distinct top-level navigation allowlist. Normal resource requests remain untouched;
    // only the publicly documented settings/usage UI is admitted in this dedicated view.
    if(path=="/")return query==""&&(fragment==""||fragment=="#"||fragment=="#settings"||fragment=="#usage");
    if(path=="/settings"||path=="/settings/")
      return (query==""&&(fragment==""||fragment=="#"||fragment=="#settings"||fragment=="#usage"))||(query=="?tab=usage"&&fragment=="");
    if(path=="/settings/usage"||path=="/settings/usage/")
      return query==""&&(fragment==""||fragment=="#usage");
    return false;
  }
  string Quota343BlockReason(string link){
    Uri u;if(!Uri.TryCreate(link,UriKind.Absolute,out u)||!Quota342Allowed(link))return "other-origin";
    string evidence;
    try{evidence=Uri.UnescapeDataString(u.AbsolutePath+" "+u.Query+" "+u.Fragment);}catch{return "unexpected-query";}
    if(System.Text.RegularExpressions.Regex.IsMatch(evidence,@"(?:login|sign-?in|auth|verify|verification|challenge|captcha)",System.Text.RegularExpressions.RegexOptions.IgnoreCase))return "auth";
    if(System.Text.RegularExpressions.Regex.IsMatch(evidence,@"(?:manage|billing|payment|purchase|checkout|subscri(?:ption|be)|upgrade)",System.Text.RegularExpressions.RegexOptions.IgnoreCase))return "blocked-sensitive-route";
    return !String.IsNullOrEmpty(u.Query)||!String.IsNullOrEmpty(u.Fragment)?"unexpected-query":"unexpected-official-route";
  }
  bool Quota342ReaderReady(Form popup,WebView2 view,string account,Quota344Binding binding=null){
    return !IsDisposed&&!active&&(binding==null||Quota344Check(binding)==null)&&popup!=null&&!popup.IsDisposed&&popup.Visible&&quota342Reader==popup&&view!=null&&!view.IsDisposed&&view.Visible&&view.CoreWebView2!=null&&view.CoreWebView2.Profile.ProfileName=="Muse_"+account;
  }
  async Task<object> Quota342Refresh(Obj a){
    var account=Key(a);string boundSlot=Str(a,"slot");
    if(Quota347Mode&&!String.IsNullOrEmpty(boundSlot)){
      if(quota342Reading||quota344Proving||active)return Quota343Reject(account,"manual","busy","busy");
      Quota344Binding b;var invalid=Quota344Capture(account,boundSlot,out b);
      if(invalid!=null)return Quota343Reject(account,"manual",Quota344StatusFor(invalid),invalid,b);
      quota344Proving=true;try{return await Quota347DirectRead(account,"manual",b,a.ContainsKey("priorOfficial")&&true.Equals(a["priorOfficial"]));}finally{quota344Proving=false;}
    }
    return await Quota342RefreshPage(account,"used");
  }
  string Quota344StatusFor(string reason){
    if(reason=="busy"||reason=="awaiting-reply")return "busy";
    if(reason=="proof-not-ready"||reason=="visit-not-ready"||reason=="proof-timeout")return "waiting";
    if(reason=="login-visible"||reason=="area-blocked")return "auth";
    if(reason=="proof-error")return "unrecognized";
    return "not-visible";
  }
  async Task<object> Quota343Auto(Obj a){
    var account=Key(a);string boundSlot=Str(a,"slot"),trigger=Str(a,"trigger");
    if((test&&!(quota343||quota344||quota345||quota346||quota347))||!(trigger=="startup"||trigger=="bind"))return Quota342Status("not-visible",account,"refresh");
    if(quota342Reading||quota344Proving||active)return Quota343Reject(account,trigger,"busy","busy");
    if(!System.Text.RegularExpressions.Regex.IsMatch(boundSlot,"^[A-F0-9]{12}$"))return Quota343Reject(account,trigger,"not-visible","token-missing");
    Quota344Binding binding;var reason=Quota344Capture(account,boundSlot,out binding);
    if(reason!=null)return Quota343Reject(account,trigger,Quota344StatusFor(reason),reason,binding);
    if(quota343AutoSeen.Contains(account)||(trigger=="startup"&&!Quota345StartupAvailable()))return Quota343Reject(account,trigger,"limit","limit");
    long last;if(quota342RefreshLast.TryGetValue(account,out last)&&Quota342Now()-last<30000)return Quota343Reject(account,trigger,"throttled","throttled");
    quota344Proving=true;
    try{
      try{Emit(new{@event="quota343Progress",account=account,phase="proof"});}catch{}
      if(Quota347Mode)return await Quota347DirectRead(account,trigger,binding);
      if(Quota346BoundMode)return await Quota346BoundRead(account,trigger,binding);
      reason=await Quota344LiveProof(binding);
      if(reason!=null)return Quota343Reject(account,trigger,Quota344StatusFor(reason),reason,binding);
      if(Quota345Diagnostics){
        binding.Layout=await Quota345LayoutProbe(binding.View.CoreWebView2);
        reason=Quota344Check(binding);if(reason!=null)return Quota343Reject(account,trigger,Quota344StatusFor(reason),reason,binding);
        if(binding.Layout!=null&&true.Equals(binding.Layout["login"]))return Quota343Reject(account,trigger,"auth","login-visible",binding);
        binding.PublicAssets=await Quota345AssetProbe(binding.View.CoreWebView2);
        reason=await Quota344LiveProof(binding);if(reason!=null)return Quota343Reject(account,trigger,Quota344StatusFor(reason),reason,binding);
      }
      string scene=Quota343FixtureMode&&(quota343||quota344||quota345)?"real-card-three":"used";
      if(Quota343FixtureMode&&(quota343||quota344||quota345)){string requested=Str(a,"case");if(requested=="auth"||requested=="unrecognized"||requested=="no-menu"||requested=="remaining"||(quota345&&(requested=="public-login"||requested=="global-main-nav"||requested=="global-main-chat"||requested=="unlabeled-menu"||requested=="direct-settings-expand"||requested=="direct-settings-unsafe"||requested=="direct-settings-nosemantics")))scene=requested;}
      return await Quota342RefreshPage(account,scene,trigger,binding);
    }finally{quota344Proving=false;}
  }
  async Task<object> Quota342RefreshFixture(Obj a){
    if(!Quota343FixtureMode)throw new Exception("该入口只用于隔离测试。");
    var account=Key(a);string which=Str(a,"case");
    if(!System.Text.RegularExpressions.Regex.IsMatch(which,"^(used|remaining|auth|ambiguous|unrecognized|no-menu|blocked|direct|direct-no-tab|usage-missing|usage-title|usage-ambiguous|usage-hidden|usage-subtitle|usage-unsafe|usage-payment|usage-link|settings-link|settings-trailing|settings-hash|settings-rolehash|settings-evil|settings-manage|settings-account-management|settings-billing|settings-purchase|settings-unknown-query|settings-unknown-hash|settings-target|settings-subtitle|settings-submit|settings-meta|settings-dupe|settings-host-billing|settings-host-purchase|settings-form|settings-formaction|settings-button-target|settings-namespace|menu-submit|menu-form|menu-formaction|menu-target|menu-route|menu-subtitle|menu-namespace|real-card-zero|real-card-three|real-menu-symbol|real-general|real-hidden|real-mixed|real-danger|public-login|global-main-nav|global-main-chat|unlabeled-menu|direct-settings-expand|direct-settings-unsafe|direct-settings-nosemantics|direct-settings-shortcut-unsafe|direct-settings-shortcut-wrongname)$"))throw new Exception("隔离参数无效。");
    quota342RefreshLast.Remove(account);
    return await Quota342RefreshPage(account,which);
  }
  Task<object> Quota342Cancel(Obj a){
    if(quota347Reading){quota347Cancelled=true;var cancel=Quota347CancelActive();Quota342ObserveFault(cancel);}
    if(quota346Reading)quota346Cancelled=true;
    if(quota342Reader!=null&&!quota342Reader.IsDisposed)quota342Reader.Close();
    return Task.FromResult<object>(true);
  }
  void Quota342ObserveFault(Task task){task.ContinueWith(t=>{var ignored=t.Exception;},TaskContinuationOptions.OnlyOnFaulted);}
  async Task<object> Quota342RefreshPage(string account,string scene,string trigger=null,Quota344Binding binding=null){
    const string slot="refresh";
    long now=Quota342Now(),last;
    bool automatic=trigger=="startup"||trigger=="bind";
    if(quota342Reading||active||(!automatic&&quota344Proving))return automatic?Quota343Reject(account,trigger,"busy","busy"):Quota342Status("throttled",account,slot);
    if(quota342RefreshLast.TryGetValue(account,out last)&&now-last<30000)return automatic?Quota343Reject(account,trigger,"throttled","throttled"):Quota342Status("throttled",account,slot);
    if(test&&!Quota343FixtureMode)return Quota342Status("not-visible",account,slot);
    if(automatic){
      var invalid=Quota344Check(binding);if(invalid!=null)return Quota343Reject(account,trigger,Quota344StatusFor(invalid),invalid);
      if(quota343AutoSeen.Contains(account)||(trigger=="startup"&&!Quota345StartupAvailable()))return Quota343Reject(account,trigger,"limit","limit");
    }
    quota342Reading=true;
    Form popup=null;WebView2 view=null;
    string phase="opening",lastStatus="";bool attempted=false;
    var diag=Quota343BeginHealth(account,trigger,false);Quota345BoundEvidence(diag,binding);Quota343Stage(diag,account,phase);
    Func<string,string,object> stop=(status,reason)=>{Quota343FinishHealth(diag,phase,status,reason);return new{status=status,account=account,slot=slot,phase=phase,reason=reason,attempted=attempted};};
    Func<object> lost=()=>{var reason=automatic?Quota344Check(binding):null;return stop("cancelled",reason??"cancelled");};
    try{
      popup=new Quota343ReaderWindow(automatic){Icon=this.Icon,Text=automatic?"MuseHub · 自动读取本账号官网用量（关闭可取消）":"MuseHub · 正在只读读取官网用量（关闭可取消）",Width=740,Height=680,StartPosition=FormStartPosition.CenterParent,ShowInTaskbar=false};
      quota342Reader=popup;
      view=new WebView2{Dock=DockStyle.Fill,TabStop=false};
      var header=new Panel{Dock=DockStyle.Top,Height=40,BackColor=Color.FromArgb(247,249,255)};
      var label=new Label{Text="仅查看本账号用量；不会操作聊天、登录或购买。",Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft};
      var cancel=new Button{Text="取消读取",Dock=DockStyle.Right,Width=90};cancel.Click+=(s,e)=>popup.Close();
      header.Controls.Add(label);header.Controls.Add(cancel);popup.Controls.Add(view);popup.Controls.Add(header);
      ((Quota343ReaderWindow)popup).ShowIndependent(this);
      var options=env.CreateCoreWebView2ControllerOptions();options.ProfileName="Muse_"+account;options.IsInPrivateModeEnabled=false;
      var init=view.EnsureCoreWebView2Async(env,options);
      if(await Task.WhenAny(init,Task.Delay(8000))!=init){Quota342ObserveFault(init);return stop("timeout","timeout");}
      await init;
      if(!Quota342ReaderReady(popup,view,account,binding))return lost();
      var w=view.CoreWebView2;Obj readerIdentity;var readerError=Quota345Identity(w,account,binding,out readerIdentity);
      if(diag!=null&&Quota345Diagnostics)diag["readerIdentity"]=readerIdentity;
      if(readerError!=null){phase="proof";return stop("not-visible",readerError);}
      LockBrowser(w);
      // Navigation is the public homepage and normal same-origin visible settings controls only.
      // Other hosts, popups, permissions, downloads, authentication flows and payments are not followed.
      bool blocked=false,navigating=true,failed=false;long nav=0;string blockedReason="blocked-route";
      Func<string,object> blockedResult=reason=>stop(reason=="auth"?"auth":"blocked",reason);
      w.NewWindowRequested+=(s,e)=>{e.Handled=true;blocked=true;blockedReason="other-origin";};
      w.NavigationStarting+=(s,e)=>{
        nav++;navigating=true;
        if(!Quota342NavigationAllowed(e.Uri)){e.Cancel=true;blocked=true;blockedReason=Quota343BlockReason(e.Uri);return;}
      };
      w.NavigationCompleted+=(s,e)=>{navigating=false;if(!e.IsSuccess&&!blocked)failed=true;};
      w.SourceChanged+=(s,e)=>{if(w.Source!="about:blank"&&!Quota342NavigationAllowed(w.Source)){blocked=true;blockedReason=Quota343BlockReason(w.Source);}};
      if(Quota343FixtureMode){
        w.SetVirtualHostNameToFolderMapping("fixture.example",Path.Combine(root,"tests"),CoreWebView2HostResourceAccessKind.DenyCors);
        w.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        w.WebResourceRequested+=(s,e)=>{if(!Quota342Allowed(e.Request.Uri))e.Response=env.CreateWebResourceResponse(new MemoryStream(new byte[0]),403,"Forbidden","Content-Type: text/plain");};
      }
      // The visible reader has a Cancel control; prevent user input to the transient website while automatic steps run.
      view.Enabled=false;
      string entry=Quota343FixtureMode?"https://fixture.example/quota342-navigation.html?case="+scene:"https://muse.ai/";
      if(automatic&&!Quota343FixtureMode){
        if(Quota345Origin(binding.Source)=="other")return stop("not-visible","source-not-official");
        entry=new Uri(binding.Source).GetLeftPart(UriPartial.Authority)+"/";
      }
      if(automatic){
        var reason=await Quota344LiveProof(binding);
        if(reason!=null){phase="proof";return stop(Quota344StatusFor(reason),reason);}
        if(!Quota342ReaderReady(popup,view,account,binding))return lost();
        if(quota343AutoSeen.Contains(account)||(trigger=="startup"&&!Quota345StartupAvailable()))return stop("limit","limit");
        var mismatch=Quota345Identity(w,account,binding,out readerIdentity);if(diag!=null&&Quota345Diagnostics)diag["readerIdentity"]=readerIdentity;
        if(mismatch!=null){phase="proof";return stop("not-visible",mismatch);}
        if(trigger=="startup"&&!Quota345ReserveStartup())return stop("limit","limit");
        quota343AutoSeen.Add(account);if(trigger=="startup")quota343StartupCount++;
      }
      // Consume an actual-attempt budget only when issuing the normal homepage navigation.
      attempted=true;if(diag!=null)diag["attempted"]=true;
      quota342RefreshLast[account]=Quota342Now();
      w.Navigate(entry);
      string script=Asset("quota342-page.js");phase="menu";Quota343Stage(diag,account,phase);string diagnosedPhase="";
      long deadline=Quota342Now()+(Quota343FixtureMode?3500:20000);
      while(Quota342Now()<deadline){
        await Task.Delay(250);
        if(!Quota342ReaderReady(popup,view,account,binding))return lost();
        if(blocked)return blockedResult(blockedReason);
        if(failed)return stop("unrecognized","navigation-failed");
        if(navigating||w.Source=="about:blank")continue;
        if(!Quota342NavigationAllowed(w.Source))return blockedResult(Quota343BlockReason(w.Source));
        string before=w.Source;long navBefore=nav;
        if(Quota345Diagnostics&&diagnosedPhase!=phase){
          var layout=await Quota345LayoutProbe(w);
          if(!Quota342ReaderReady(popup,view,account,binding))return lost();
          var identityReason=Quota345Identity(w,account,binding,out readerIdentity);if(identityReason!=null)return stop("cancelled",identityReason);
          if(blocked||!Quota342NavigationAllowed(w.Source))return blockedResult(blocked?blockedReason:Quota343BlockReason(w.Source));
          if(before!=w.Source||navBefore!=nav)continue;
          if(diag!=null){
            diag["readerOrigin"]=Quota345Origin(w.Source);
            if(layout!=null){diag[phase=="menu"?"readerLayout":"readerSettings"]=layout;Quota343WriteHealth();}
          }
          if(layout!=null&&true.Equals(layout["login"]))return stop("auth","login-visible");
          if(layout!=null&&true.Equals(layout["ready"]))diagnosedPhase=phase;
        }
        var evaluate=w.ExecuteScriptAsync(script.Replace("/*quota342-phase*/'read'","/*quota342-phase*/'"+phase+"'"));
        if(await Task.WhenAny(evaluate,Task.Delay(2000))!=evaluate){Quota342ObserveFault(evaluate);return stop("timeout","timeout");}
        string raw=await evaluate;
        if(!Quota342ReaderReady(popup,view,account,binding))return lost();
        if(blocked)return blockedResult(blockedReason);
        var parsed=js.DeserializeObject(raw) as Obj;
        if(parsed==null)continue;
        string status=Str(parsed,"status");
        if(status=="auth"||status=="ambiguous-nav")return stop(status,status=="auth"?"auth":"ambiguous-control");
        lastStatus=status;
        if(status=="unrecognized"&&phase!="read"){phase="read";Quota343Stage(diag,account,phase);}
        if(status=="clicked-menu"&&phase=="menu"){phase="settings";Quota343Stage(diag,account,phase);continue;}
        if(status=="clicked-settings"&&(phase=="menu"||phase=="settings")){phase="usage";Quota343Stage(diag,account,phase);continue;}
        if(status=="clicked-general"&&(phase=="menu"||phase=="settings"||phase=="usage")){phase="general";Quota343Stage(diag,account,phase);continue;}
        if(status=="clicked-usage"&&(phase=="menu"||phase=="settings"||phase=="usage"||phase=="general")){phase="read";Quota343Stage(diag,account,phase);continue;}
        if(status=="ok"){
          if(!Quota342NavigationAllowed(w.Source))return blockedResult(Quota343BlockReason(w.Source));
          if(before!=w.Source||navBefore!=nav)continue;
          phase="read";
          if(automatic){
            var reason=await Quota344LiveProof(binding);
            if(reason!=null)return stop("cancelled",reason);
            if(!Quota342ReaderReady(popup,view,account,binding))return lost();
            if(blocked||!Quota342NavigationAllowed(w.Source))return blockedResult(blocked?blockedReason:Quota343BlockReason(w.Source));
            if(before!=w.Source||navBefore!=nav)continue;
          }
          var result=Quota342Result(parsed,account,slot);
          var verified=js.DeserializeObject(js.Serialize(result)) as Obj;
          if(verified==null||Str(verified,"status")!="ok")return stop("unrecognized","unrecognized-fields");
          Quota343FinishHealth(diag,phase,"ok","validated",Str(verified,"kind"));
          if(diag!=null){verified["ordinal"]=diag["ordinal"];verified["attempted"]=attempted;return verified;}
          return result;
        }
        // No repeated clicks or custom paths. A changed layout or absent control times out.
      }
      return lastStatus=="unrecognized"?stop("unrecognized","unrecognized-fields"):stop("not-usage","missing-control");
    }catch{return popup!=null&&popup.IsDisposed?stop("cancelled","cancelled"):stop("unrecognized","reader-error");}
    finally{
      try{if(popup!=null&&!popup.IsDisposed){popup.Close();popup.Dispose();}else if(view!=null&&!view.IsDisposed)view.Dispose();}catch{}
      quota342Reader=null;quota342Reading=false;
    }
  }
  async Task<object> Quota342ExistingFixture(Obj a){
    if(!Quota343FixtureMode)throw new Exception("该入口只用于隔离测试。");
    string id=Key(a);WebView2 view;LoginState visit;
    if(!tabs.TryGetValue(id,out view)||!visits.TryGetValue(id,out visit)||!IsChat(view.CoreWebView2.Source))return new{exists=false};
    bool draft=js.Deserialize<bool>(await view.CoreWebView2.ExecuteScriptAsync("document.querySelector('textarea')?.value==='draft'"));
    return new{exists=true,draft=draft,bound=tokens.ContainsKey(id),account=owners[id],profile=view.CoreWebView2.Profile.ProfileName,count=tabs.Count,owners=owners.Count,step=visit.Step,selected=shown};
  }
  object Quota342Result(Obj result,string account,string slot){
    if(result==null||!result.ContainsKey("status"))return Quota342Status("unrecognized",account,slot);
    var status=Str(result,"status");
    if(status!="ok")return Quota342Status(status=="not-usage"||status=="waiting"||status=="auth"?status:"unrecognized",account,slot);
    string kind=Str(result,"kind"),period=Str(result,"period");
    if(!(kind=="usedPct"||kind=="remainingPct"||kind=="tokens"||kind=="limited")||!(period=="week"||period=="unknown"))
      return Quota342Status("unrecognized",account,slot);
    double? value=Quota342Number(result,"value"),resetAt=Quota342Number(result,"resetAt"),extraTokens=Quota342Number(result,"extraTokens");
    if(kind=="limited"?value.HasValue:!value.HasValue||value.Value<0||((kind=="usedPct"||kind=="remainingPct")?value.Value>100:value.Value>9007199254740991d||Math.Floor(value.Value)!=value.Value))
      return Quota342Status("unrecognized",account,slot);
    if(resetAt.HasValue&&(resetAt.Value<=0||resetAt.Value>8640000000000000d||Math.Floor(resetAt.Value)!=resetAt.Value))return Quota342Status("unrecognized",account,slot);
    if(extraTokens.HasValue&&(extraTokens.Value<0||extraTokens.Value>9007199254740991d||Math.Floor(extraTokens.Value)!=extraTokens.Value))return Quota342Status("unrecognized",account,slot);
    var output=new Obj{{"status","ok"},{"account",account},{"slot",slot},{"at",Quota342Now()},{"kind",kind},{"value",value},{"period",period},{"resetAt",resetAt},{"extraTokens",extraTokens}};
    string plan=Quota3412Text(result,"planLabel",24,@"^(?:Free plan|Power plan|Maximum plan|Plus|免费版|订阅版|赠送版)$");
    string date=Quota3412Text(result,"resetDateLabel",24,@"^(?:(?:[1-9]|1[0-2])月(?:[1-9]|[12][0-9]|3[01])日|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (?:[1-9]|[12][0-9]|3[01]))$");
    string token=Quota3412Text(result,"extraTokenText",80,@"^剩余 (?:[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,16})(?:\.[0-9]{1,6})?\s*(?:[KMBT]|万|亿|兆|千|百万|十亿)?\s*(?:个\s*)?(?:tokens?|词元|令牌)$");
    double? used=null;try{used=Quota342Number(result,"extraUsedPct");}catch{}
    if(used.HasValue&&(used.Value<0||used.Value>100))used=null;
    if(plan!=null)output["planLabel"]=plan;if(date!=null)output["resetDateLabel"]=date;
    if(token!=null)output["extraTokenText"]=token;if(used.HasValue)output["extraUsedPct"]=used.Value;
    if((token!=null||used.HasValue||extraTokens.HasValue)&&result.ContainsKey("extraNoExpiry")&&true.Equals(result["extraNoExpiry"]))output["extraNoExpiry"]=true;
    return output;
  }
  static string Quota3412Text(Obj result,string key,int max,string pattern){
    object raw;if(!result.TryGetValue(key,out raw)||!(raw is string))return null;
    string text=(string)raw;
    return text.Length<=max&&System.Text.RegularExpressions.Regex.IsMatch(text,pattern,System.Text.RegularExpressions.RegexOptions.IgnoreCase|System.Text.RegularExpressions.RegexOptions.CultureInvariant)?text:null;
  }
  static double? Quota342Number(Obj o,string k){
    object v;if(!o.TryGetValue(k,out v)||v==null)return null;
    if(!(v is int||v is long||v is double||v is decimal||v is float))throw new ArgumentException();
    double n=Convert.ToDouble(v);if(Double.IsNaN(n)||Double.IsInfinity(n))throw new ArgumentException();return n;
  }
}