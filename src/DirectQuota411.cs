using System;
using System.Collections.Generic;
using System.Drawing;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  // Read-only official quota reader independent of desk, group and legacy slots.
  // It owns ONE transient controller, never joins tabs/owners/visits/tokens and
  // never navigates, scripts, binds, transfers, or focuses the visible website.
  bool official411 {get{return test&&refactorMode=="--official411";}}
  readonly HashSet<string> directQuota411AutoAttempted=new HashSet<string>(StringComparer.Ordinal);
  readonly Dictionary<string,long> directQuota411ProbeLast=new Dictionary<string,long>(StringComparer.Ordinal);
  readonly Dictionary<string,string> directQuota411FixtureScenes=new Dictionary<string,string>(StringComparer.Ordinal);
  readonly Dictionary<string,Obj> directQuota411FixtureReceipts=new Dictionary<string,Obj>(StringComparer.Ordinal);
  WebView2 directQuota411Reader;
  string directQuota411Owner="";
  long directQuota411Epoch;
  int directQuota411Live, directQuota411MaxLive;
  void DirectQuota411Invalidate(string id){
    if(directQuota411Reader!=null&&(id==""||directQuota411Owner==id)){
      directQuota411Epoch++;
      quota347Cancelled=true;
      Quota342ObserveFault(Quota347CancelActive());
    }
  }
  bool DirectQuota411HasActiveDirectFocus(){
    DirectPrivateSlot slot;
    return directPrivateSelected!=""&&directPrivateViews.TryGetValue(directPrivateSelected,out slot)&&
      !slot.View.IsDisposed&&slot.View.ContainsFocus;
  }
  bool DirectQuota411Busy(){
    foreach(var slot in directPrivateViews.Values)if(slot.Popups.Count!=0)return true;
    return active||Private3415Busy()||private402BindingOperations>0||loading.Count>0||
      awaitingReply.Count>0||pane.Visible||DirectQuota411HasActiveDirectFocus();
  }
  void DirectQuota411Install(){
    handlers["directQuotaRead"]=DirectQuota411Read;
    if(official411)handlers["directQuotaFixture"]=DirectQuota411Fixture;
  }
  string DirectQuota411Identity(CoreWebView2 core,string account,string expectedPath){
    Obj ignored;string reason=Quota345Identity(core,account,null,out ignored);
    if(reason!=null)return reason;
    try{
      string folder=System.IO.Path.GetFullPath(env.UserDataFolder).TrimEnd(System.IO.Path.DirectorySeparatorChar,System.IO.Path.AltDirectorySeparatorChar)+System.IO.Path.DirectorySeparatorChar;
      string path=System.IO.Path.GetFullPath(core.Profile.ProfilePath);
      if(!path.StartsWith(folder,StringComparison.OrdinalIgnoreCase)||expectedPath!=null&&!String.Equals(core.Profile.ProfilePath,expectedPath,StringComparison.Ordinal))return "profile-path-mismatch";
      // A loaded direct browser for this exact account is an additional native
      // metadata comparison, not a binding or a source of credentials/history.
      DirectPrivateSlot visible;
      if(directPrivateViews.TryGetValue(account,out visible)&&visible.Ready){
        var other=visible.View.CoreWebView2;
        if(other==null||visible.View.IsDisposed||Quota345Identity(other,account,null,out ignored)!=null||
           other.Profile.ProfilePath!=core.Profile.ProfilePath||
           other.Environment.UserDataFolder!=core.Environment.UserDataFolder)return "profile-path-mismatch";
      }
      return null;
    }catch{return "profile-inspection-failed";}
  }
  async Task<string> DirectQuota411Proof(CoreWebView2 core,Func<string> guard){
    var reason=guard();if(reason!=null)return reason;
    // The established structural login/error probe and public chat-editor
    // presence only; no page text, input values, chat history, identity or
    // credentials read. The successful official subscription response itself
    // is the positive authenticated quota assertion; login/challenge stops.
    try{
      var probe=core.ExecuteScriptAsync(SignInState);
      if(await Task.WhenAny(probe,Task.Delay(1500))!=probe){Quota342ObserveFault(probe);return "proof-timeout";}
      string area=js.Deserialize<string>(await probe);
      reason=guard();if(reason!=null)return reason;
      if(area=="form")return "login-visible";
      Obj layout=await Quota345LayoutProbe(core);
      reason=guard();if(reason!=null)return reason;
      if(layout==null||!true.Equals(layout["ready"])||!true.Equals(layout["viewport"]))return "proof-not-ready";
      if(true.Equals(layout["login"])||true.Equals(layout["challenge"]))return "login-visible";
      if(area!="editor")return "proof-not-ready";
      // The real authenticated main/side conversation switcher was confirmed
      // in the prior official-side-chat integration. Exact public structural
      // identity only; never read its selected title or any message content.
      var marker=core.ExecuteScriptAsync(@"(()=>{
        const a=[...document.querySelectorAll('[data-testid=hatch-chat-switcher-trigger]')].filter(e=>{
          if(!e.matches('button,[role=button]')||e.disabled||e.matches('[href],[target],[formaction]')||e.closest('form,article,[role=log],[data-message-id],[contenteditable],[hidden],[inert]'))return false;
          const r=e.getBoundingClientRect(),s=getComputedStyle(e),x=r.left+r.width/2,y=r.top+r.height/2;
          return r.width>0&&r.height>0&&s.visibility==='visible'&&s.display!=='none'&&x>=0&&y>=0&&x<=Math.min(180,innerWidth*.3)&&y<=Math.min(140,innerHeight*.25);
        });return a.length===1})()");
      if(await Task.WhenAny(marker,Task.Delay(1500))!=marker){Quota342ObserveFault(marker);return "proof-timeout";}
      reason=guard();if(reason!=null)return reason;
      if(await marker!="true")return "proof-not-ready";
      return guard();
    }catch{return guard()??"proof-error";}
  }
  async Task<object> DirectQuota411Read(Obj a){
    string account=Key(a);
    bool manual=a.ContainsKey("manual")&&true.Equals(a["manual"]);
    bool priorOfficial=a.ContainsKey("priorOfficial")&&true.Equals(a["priorOfficial"]);
    string trigger=manual?"manual":"bind",phase="proof";
    Func<string,string,bool,object> result=(status,reason,attemptedFlag)=>new{status,account,slot="refresh",phase,reason,attempted=attemptedFlag};
    if(test&&!official411)return result("not-visible","not-visible",false);
    if(quota342Reading||quota344Proving||quota347Reading||directQuota411Reader!=null||DirectQuota411Busy())return result("busy","busy",false);
    // Retain the prior real verified-direct gate. An unverified installation
    // must not begin an automated undocumented action; its established one
    // explicit prior-official verification reservation is still available.
    if(!Quota347HasVerified()&&(!manual||!priorOfficial))return result("limit","verification-required",false);
    if(!manual&&(quota343AutoSeen.Contains(account)||directQuota411AutoAttempted.Contains(account)||directQuota411AutoAttempted.Count>=32||!directQuota411ProbeLast.ContainsKey(account)&&directQuota411ProbeLast.Count>=64))
      return result("limit","limit",false);
    long now=Quota342Now(),last;
    if(quota342RefreshLast.TryGetValue(account,out last)&&now-last<30000||
       directQuota411ProbeLast.TryGetValue(account,out last)&&now-last<30000)
      return result("throttled","throttled",false);
    directQuota411ProbeLast[account]=now;
    long epoch=++directQuota411Epoch,selection=directPrivateGeneration,oldOpen=openVersion;
    string oldShown=shown,entry=official411?"https://fixture.example/":"https://muse.ai/";
    string expectedPath=null,lease=Guid.NewGuid().ToString("N"),responseClass="unknown";
    bool attempted=false,blocked=false,loaded=false,navFailed=false,success=false;
    var d=Quota343BeginHealth(account,trigger,false);
    if(d!=null){d["readPath"]="direct-subscription";d["entryVerified"]=false;d["requestAttempted"]=false;d["directInvocation"]=false;d["responseClass"]="unknown";d["scanComplete"]=false;d["uniqueReference"]=false;}
    WebView2 view=null;CoreWebView2 core=null;Obj verified=null;
    string finalStatus="unrecognized",finalReason="reader-error";
    Func<string,string,object> stop=(status,reason)=>{
      finalStatus=status;finalReason=reason;
      if(d!=null){d["attempted"]=attempted;d["directInvocation"]=attempted;d["requestAttempted"]=attempted;d["entryVerified"]=false;d["responseClass"]=responseClass;}
      Quota343FinishHealth(d,phase,status,reason);
      return result(status,reason,attempted);
    };
    // Global quota lock is shared with every legacy/manual/automatic route.
    quota342Reading=true;quota347Reading=true;quota347Cancelled=false;
    directQuota411Owner=account;
    Func<string> baseGuard=()=>{
      if(IsDisposed||Disposing||directQuota411Epoch!=epoch||quota347Cancelled)return "cancelled";
      if(DirectQuota411Busy()||openVersion!=oldOpen||shown!=oldShown||directPrivateGeneration!=selection)return "user-active";
      if(view==null||view.IsDisposed||directQuota411Reader!=view)return "cancelled";
      return null;
    };
    Func<string> guard=()=>{
      var reason=baseGuard();if(reason!=null)return reason;
      if(core==null||view.CoreWebView2!=core||!loaded)return "proof-not-ready";
      if(blocked||navFailed||core.Source!=entry)return "source-not-official";
      return DirectQuota411Identity(core,account,expectedPath);
    };
    Func<string,object> cancelled=reason=>stop(reason=="login-visible"?"auth":reason=="busy"||reason=="user-active"?"busy":reason=="proof-not-ready"||reason=="proof-timeout"?"waiting":"cancelled",reason);
    Func<Task<object>> execute=async()=>{
    try{
      view=new WebView2{Dock=System.Windows.Forms.DockStyle.Fill,Visible=false,Enabled=false,TabStop=false};
      directQuota411Reader=view;directQuota411Live++;directQuota411MaxLive=Math.Max(directQuota411MaxLive,directQuota411Live);
      // Reuse noninteractive background parent; never add the transient to
      // directPrivateArea or existing relay collections.
      DisplayView(view,renderArea,false);
      var opts=env.CreateCoreWebView2ControllerOptions();opts.ProfileName="Muse_"+account;opts.IsInPrivateModeEnabled=false;
      var init=view.EnsureCoreWebView2Async(env,opts);
      if(await Task.WhenAny(init,Task.Delay(8000))!=init){Quota342ObserveFault(init);return stop("timeout","timeout");}
      await init;
      var failure=baseGuard();if(failure!=null)return cancelled(failure);
      core=view.CoreWebView2;failure=DirectQuota411Identity(core,account,null);
      if(failure!=null)return stop("not-visible",failure);
      expectedPath=core.Profile.ProfilePath;
      LockBrowser(core);
      // Only exact ordinary official homepage. Authentication, settings
      // redirects, popups, unexpected destinations and downloads are stopped.
      core.NewWindowRequested+=(s,e)=>{e.Handled=true;blocked=true;};
      core.NavigationStarting+=(s,e)=>{loaded=false;if(e.Uri!=entry){e.Cancel=true;blocked=true;}};
      core.NavigationCompleted+=(s,e)=>{loaded=e.IsSuccess&&!blocked;navFailed=!e.IsSuccess;};
      core.SourceChanged+=(s,e)=>{if(core.Source!="about:blank"&&core.Source!=entry)blocked=true;};
      if(official411){
        Quota347InstallFixture(view);
        string scene;directQuota411FixtureScenes.TryGetValue(account,out scene);
        quota347FixtureScenes[view]=scene??"normal";
      }
      // No real action budget is spent by this normal homepage load. Bounded
      // probe cooldown prevents automatic page-load loops.
      phase="opening";Quota343Stage(d,account,phase);core.Navigate(entry);
      for(int i=0;i<(official411?100:160);i++){
        await Task.Delay(100);failure=baseGuard();if(failure!=null)return cancelled(failure);
        if(blocked)return stop("auth","auth");
        if(navFailed)return stop("unrecognized","navigation-failed");
        if(loaded&&core.Source==entry){
          failure=await DirectQuota411Proof(core,guard);
          if(failure==null)break;
          if(failure=="login-visible")return stop("auth",failure);
          if(failure!="proof-not-ready"&&failure!="proof-timeout")return cancelled(failure);
        }
        if(i==(official411?99:159))return stop("waiting","proof-not-ready");
      }
      failure=guard();if(failure!=null)return cancelled(failure);
      quota347ActiveDirectCore=core;quota347ActiveDirectLease=lease;
      phase="opening";
      var scan=await Quota347WaitGuard(Quota347DirectEval(core,lease,"scan"),guard,core,lease);
      failure=guard();if(failure!=null)return cancelled(failure);
      var asset=Quota347AssetAnonymous(scan);
      if(d!=null){d["assetEvidence"]=asset;d["scanComplete"]=asset["complete"];d["uniqueReference"]=asset["uniqueReference"];}
      if(Str(scan,"status")=="resource-changed")return stop("cancelled","resource-changed");
      if(!scan.ContainsKey("leaseReady")||!true.Equals(scan["leaseReady"])||!true.Equals(asset["complete"])||!true.Equals(asset["uniqueReference"]))
        return stop("not-usage","missing-control");
      failure=await DirectQuota411Proof(core,guard);if(failure!=null)return cancelled(failure);
      var check=await Quota347WaitGuard(Quota347DirectEval(core,lease,"check"),guard,core,lease);
      failure=guard();if(failure!=null)return cancelled(failure);
      if(Str(check,"status")!="ready")return stop("cancelled",Str(check,"status")=="resource-changed"?"resource-changed":"cancelled");
      string reservation=null;
      if(!manual){
        if(!Quota347HasVerified()||quota343AutoSeen.Contains(account)||directQuota411AutoAttempted.Contains(account)||directQuota411AutoAttempted.Count>=32)return stop("limit","limit");
        directQuota411AutoAttempted.Add(account);quota343AutoSeen.Add(account);
      }else if(!Quota347ReserveManual(out reservation))return stop("limit","limit");
      quota342RefreshLast[account]=Quota342Now();attempted=true;phase="usage";
      if(d!=null){d["attempted"]=true;d["requestAttempted"]=true;d["directInvocation"]=true;}Quota343Stage(d,account,phase);
      if(official411)await Quota347FixtureShiftBeforeExecute(view);
      var reply=await Quota347WaitGuard(Quota347DirectEval(core,lease,"execute"),guard,core,lease);
      string cls=Str(reply,"responseClass");
      if(Array.IndexOf(new[]{"unknown","cancelled","auth","throttled","http-error","unexpected-media","unknown-schema","rsc-success","network-error"},cls)>=0)responseClass=cls;
      if(reply.ContainsKey("attempted")&&false.Equals(reply["attempted"]))attempted=false;
      failure=guard();if(failure!=null)return cancelled(failure);
      string status=Str(reply,"status");
      if(status=="resource-changed"&&!attempted&&reply.ContainsKey("attempted")&&false.Equals(reply["attempted"])){
        if(!manual){directQuota411AutoAttempted.Remove(account);quota343AutoSeen.Remove(account);}else Quota347ReleaseUnusedManual(reservation);
        return stop("cancelled","resource-changed");
      }
      if(status!="ok"){
        if(status=="auth")return stop("auth","auth");
        if(status=="throttled")return stop("throttled","throttled");
        if(status=="blocked")return stop("blocked","blocked-route");
        if(status=="timeout")return stop("timeout","timeout");
        if(status=="resource-changed")return stop("cancelled","resource-changed");
        if(status=="cancelled"||status=="lease-lost")return stop("cancelled","cancelled");
        return stop("unrecognized","unrecognized-fields");
      }
      if(!attempted||responseClass!="rsc-success")return stop("unrecognized","unrecognized-fields");
      failure=await DirectQuota411Proof(core,guard);if(failure!=null)return cancelled(failure);
      verified=js.DeserializeObject(js.Serialize(Quota342Result(reply,account,"refresh"))) as Obj;
      if(verified==null||Str(verified,"status")!="ok")return stop("unrecognized","unrecognized-fields");
      // The reader must still be exactly ours and release its in-page lease
      // before publishing a validated result. No source address or token leaves.
      var released=await Quota347DirectEval(core,lease,"release");
      failure=guard();if(failure!=null)return cancelled(failure);
      if(Str(released,"status")!="released")return stop("cancelled","cancelled");
      verified["source"]="official-subscription";verified["attempted"]=true;
      if(d!=null){d["attempted"]=true;d["requestAttempted"]=true;d["directInvocation"]=true;d["entryVerified"]=true;d["responseClass"]="rsc-success";verified["ordinal"]=d["ordinal"];}
      phase="read";success=true;finalStatus="ok";finalReason="validated";
      Quota343FinishHealth(d,phase,"ok","validated",Str(verified,"kind"));
      return verified;
    }catch{var changed=baseGuard();return changed!=null?cancelled(changed):stop("unrecognized","reader-error");}
    };
    try{
      var answer=await execute();
      if(core!=null&&!success){try{await Quota347DirectEval(core,lease,"cancel");}catch{}}
      return answer;
    }finally{
      // A failed disposal is quarantined, never reported as a closed reader or
      // followed by another transient lookup. Suppress success/cache publication.
      bool detached=view==null;
      if(view!=null){try{view.Visible=false;view.Dispose();}catch{}detached=view.IsDisposed;}
      if(official411&&view!=null){
        int posts=0,gets=0;quota347FixturePosts.TryGetValue(view,out posts);quota347FixtureGets.TryGetValue(view,out gets);
        bool distinct=!tabs.ContainsValue(view)&&!idleProfiles.ContainsValue(view);
        foreach(var slot in directPrivateViews.Values)if(slot.View==view)distinct=false;
        directQuota411FixtureReceipts[account]=new Obj{{"posts",posts},{"gets",gets},{"profileMatches",expectedPath!=null},{"distinctFromRelay",distinct},{"transientOpen",!detached},{"maxConcurrent",directQuota411MaxLive},{"status",detached?finalStatus:"reader-dispose-failed"},{"reason",detached?finalReason:"reader-error"}};
        quota347FixtureScenes.Remove(view);quota347FixturePosts.Remove(view);quota347FixtureGets.Remove(view);
      }
      if(detached){directQuota411Reader=null;directQuota411Owner="";if(view!=null)directQuota411Live=Math.Max(0,directQuota411Live-1);}
      quota347ActiveDirectCore=null;quota347ActiveDirectLease=null;quota347Reading=false;quota347Cancelled=false;quota342Reading=false;
      if(!detached){Quota343FinishHealth(d,"read","unrecognized","reader-error");throw new Exception("额度读取窗口未能安全释放，已停止后续读取。");}
    }
  }
  Task<object> DirectQuota411Fixture(Obj a){
    if(!official411)throw new Exception("仅隔离验收。");
    string id=Key(a),scene=Str(a,"scene");
    if(scene=="inspect"){
      Obj receipt;
      if(directQuota411FixtureReceipts.TryGetValue(id,out receipt)){
        var copy=new Obj(receipt);copy["transientOpen"]=directQuota411Reader!=null;copy["maxConcurrent"]=directQuota411MaxLive;
        return Task.FromResult<object>(copy);
      }
      return Task.FromResult<object>(new{posts=0,gets=0,profileMatches=false,distinctFromRelay=true,transientOpen=directQuota411Reader!=null,maxConcurrent=directQuota411MaxLive,status="none"});
    }
    if(directQuota411Reader!=null)throw new Exception("隔离读取正在运行。");
    if(scene=="reset"){directQuota411AutoAttempted.Remove(id);quota343AutoSeen.Remove(id);directQuota411ProbeLast.Remove(id);quota342RefreshLast.Remove(id);directQuota411FixtureReceipts.Remove(id);return Task.FromResult<object>(true);}
    if(Array.IndexOf(new[]{"normal","normal-other","topup-exact","missing","ambiguous","auth-form","denied","rate","malformed","slow","resource-shift"},scene)<0)
      throw new Exception("未知隔离用量情形。");
    directQuota411FixtureScenes[id]=scene;return Task.FromResult<object>(true);
  }
}
