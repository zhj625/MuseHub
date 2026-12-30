using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

// One explicitly requested new independent private chat. No automatic retries,
// no request to an underlying website API, and no mutation of the original controller.
partial class Hub {
  readonly Dictionary<string,string> private3415Kinds=new Dictionary<string,string>();
  readonly Dictionary<string,string> private3415Owners=new Dictionary<string,string>();
  readonly Dictionary<string,int> private3415ViewOrdinals=new Dictionary<string,int>();
  readonly Dictionary<string,int> private3415TokenOrdinals=new Dictionary<string,int>();
  int private3415ViewSequence,private3415TokenSequence;
  sealed class Private3415Run {
    public string Id,Account,Lease,ShownAt,BeforeSource,ReadySource;
    public long Version;
    public WebView2 View;
    public LoginState Visit;
    public int BeforeStep,ReadyStep,PreflightPolls;
    public ulong BeforeNav,ReadyNav;
    public bool Cancelled,Ready,ClickAcknowledged,ActivationUncertain,Handed,Side403,Direct404,DirectAttempted,DirectNavStarted,DirectRouteChanged; public ulong DirectNavId; public string DirectSource,Intent,DirectFailure;
    public Task Cleanup;
    public DateTime Deadline;
  }
  Private3415Run private3415Run;
  string private3415NextScene="normal",private3415LastId="";
  readonly Dictionary<string,Obj> private3415FixtureReceipts=new Dictionary<string,Obj>();
  static bool Private3415Id(string x){return Regex.IsMatch(x??"",@"\A[A-F0-9]{12}\z");}
  string Private3415RequestedKind(Obj a,string id,string owner){
    bool side=Str(a,"privateSession")=="1",group=Str(a,"group")=="1";
    if(side&&group||id==owner&&(side||group))throw new Exception("会话身份不匹配。");
    if(id==owner)return "main";
    if(side)return "private";
    if(group)return "group";
    // Legacy synthetic group setup remains local. Normal generic auto-bind must
    // be explicitly classified as a group, never inferred from a random slot ID.
    return test&&fixture?"group":"unknown";
  }
  void Private3415RegisterKind(string id,string owner,string kind,bool newView){
    string previous,previousOwner;
    if(!Private3415Id(id)||!Private3415Id(owner))throw new Exception("会话身份无效。");
    if(private3415Owners.TryGetValue(id,out previousOwner)&&previousOwner!=owner)throw new Exception("会话账号不匹配。");
    if(kind==null)kind=id==owner?"main":(test&&fixture?"group":"unknown");
    if(private3415Kinds.TryGetValue(id,out previous)&&previous!=kind){
      if(previous=="unknown"&&kind!="unknown")private3415Kinds[id]=kind;
      else if(kind!="unknown")throw new Exception("会话类型不匹配。");
    }else private3415Kinds[id]=kind;
    private3415Owners[id]=owner;
    if(newView)private3415ViewOrdinals[id]=++private3415ViewSequence;
  }
  bool Private3415IsGroup(string id){string k;return private3415Kinds.TryGetValue(id,out k)&&k=="group";}
  bool Private3415IsSide(string id){string k;return private3415Kinds.TryGetValue(id,out k)&&k=="private";}
  void Private3415RecordBinding(string id){private3415TokenOrdinals[id]=++private3415TokenSequence;}
  bool Private3415Busy(){return private3415Run!=null;}
  int private402BindingOperations;
  bool Private3415HasWork(){return active||awaitingReply.Count!=0||private402BindingOperations!=0||quota344Proving||
    quota342Reading||quota346Reading||quota346BoundNavLease!=null||quota347Reading||quota347ActiveDirectCore!=null;}
  string Private402DockVersion(){return openVersion.ToString(System.Globalization.CultureInfo.InvariantCulture);}
  // Entirely local readiness. No page script, network, navigation, focus change, release, unbind or retry.
  // The native UI thread owns openVersion, shown, tabs and owners; compare these again inside prepare.
  string Private402Readiness(Obj a){
    if(IsDisposed||Disposing||!ready||!Private3415Id(Str(a,"profile"))||
       !a.ContainsKey("expectedDock")||!(a["expectedDock"] is string))return "changed";
    string expected=Str(a,"expectedDock");
    if((expected!=""&&!Private3415Id(expected))||shown!=expected)return "changed";
    if(private3415Run!=null||Private3415HasWork()||loading.Count!=0||
       (!String.IsNullOrEmpty(quota347PendingOpenSlot)&&quota347PendingOpenSlot!=expected)||
       OwnedForms.Any(f=>f!=null&&!f.IsDisposed&&f.Visible))return "busy";
    if(expected=="")return !pane.Visible&&!tabs.Values.Any(v=>v!=null&&!v.IsDisposed&&v.Parent==browserArea&&v.Visible)?"ready":"changed";
    WebView2 view;string owner,registered;LoginState visit;
    if(!pane.Visible||!tabs.TryGetValue(expected,out view)||view==null||view.IsDisposed||!view.Visible||view.Parent!=browserArea||
       !owners.TryGetValue(expected,out owner)||!Private3415Id(owner)||
       !private3415Owners.TryGetValue(expected,out registered)||registered!=owner||
       !visits.TryGetValue(expected,out visit)||visit.Tab!=view||!Current(visit)||
       tabs.Values.Count(v=>v!=null&&!v.IsDisposed&&v.Parent==browserArea&&v.Visible)!=1)return "changed";
    var core=view.CoreWebView2;
    if(core==null||core.Profile==null||core.Profile.ProfileName!="Muse_"+owner||core.Profile.IsInPrivateModeEnabled||
       core.Environment==null||env==null||core.Environment.UserDataFolder!=env.UserDataFolder)return "changed";
    // A native login/auth dialog or currently focused browser belongs to the user.
    // Only a shell UI request can proceed after this exact pane is no longer being edited.
    if(pane.ContainsFocus||view.ContainsFocus||view.Focused)return "busy";
    return "ready";
  }
  object Private402ReadinessResult(Obj a){return new{status=Private402Readiness(a),dockVersion=Private402DockVersion()};}
  bool Private3415Basic(Private3415Run r){
    return r!=null&&private3415Run==r&&!r.Cancelled&&DateTime.UtcNow<r.Deadline&&!IsDisposed&&!Disposing&&
      openVersion==r.Version&&shown==r.ShownAt&&r.ShownAt==""&&!pane.Visible&&!Private3415HasWork();
  }
  bool Private3415Current(Private3415Run r){
    WebView2 view;string owner;LoginState st;
    if(!Private3415Basic(r)||r.View==null||r.View.IsDisposed||r.View.CoreWebView2==null||
       !tabs.TryGetValue(r.Id,out view)||view!=r.View||!owners.TryGetValue(r.Id,out owner)||owner!=r.Account||
       !Private3415IsSide(r.Id)||!visits.TryGetValue(r.Id,out st)||st!=r.Visit||!Current(st)||
       tokens.ContainsKey(r.Id)||loading.Contains(r.Id))return false;
    var core=view.CoreWebView2;
    return core.Profile!=null&&core.Profile.ProfileName=="Muse_"+r.Account&&!core.Profile.IsInPrivateModeEnabled&&
      core.Environment!=null&&env!=null&&core.Environment.UserDataFolder==env.UserDataFolder&&
      IsChat(core.Source);
  }
  bool Private3415Ready(Private3415Run r){
    return Private3415Current(r)&&r.Ready&&r.Visit.Step==r.ReadyStep&&r.Visit.Latest==r.ReadyNav&&
      r.View.CoreWebView2.Source==r.ReadySource&&r.Visit.Area=="editor"&&!r.Visit.Initial&&(!r.Side403||Private403NewRoute(r.ReadySource)&&r.Visit.ValidDocument&&r.Visit.Completed);
  }
  object Private3415Status(string status,string message){return new{status=status,message=message};}
  // Normalize only fixed local categories; never forward page-controlled strings.
  string Private3415SafeReason(Obj proof){
    string reason=proof==null?"":Str(proof,"reason");
    switch(reason){
      case "verification-visible":case "login-visible":case "modal-visible":case "draft-or-attachment":
      case "editor-ambiguous":case "new-control-ambiguous":case "menu-ambiguous":case "document-loading":case "page-busy":
      case "editor-unrecognized":case "editor-missing":case "new-control-missing":case "view-changed":
      case "lease-busy":case "direct-ready":case "menu-ready":case "history-present":case "blank-unverified":return reason;
      default:return "";
    }
  }
  string Private3415FailureMessage(string status,bool possible,string reason=""){
    // If execution could have reached a create click, do not imply that no
    // official dialog was created, even for a later blocked/ambiguous proof.
    if(possible)return "官网新对话操作可能已发生，结果尚未确认。请在该账号官网核对是否已新建，不要直接再新建；临时网页可能已关闭。没有自动重试，主聊天不变。";
    if(status=="busy")return "当前仍有任务、网页或额度操作，请完成后再新建。未执行官网新建对话。";
    if(status=="cancelled")return "已取消，未执行官网新建对话；主聊天不变。";
    string detail;
    switch(reason){
      case "verification-visible":detail="官网出现验证控件，请先在正常官网页面完成验证";break;
      case "login-visible":detail="官网需要登录，请先在正常官网页面登录";break;
      case "modal-visible":detail="官网存在弹窗，请自行核对并关闭相关弹窗";break;
      case "draft-or-attachment":detail="官网存在未发送草稿或附件，请自行核对并妥善保留";break;
      case "editor-ambiguous":detail="官网出现多个可编辑输入框，无法唯一确认聊天输入框";break;
      case "editor-missing":detail="官网聊天输入框尚未就绪";break;
      case "editor-unrecognized":detail="官网输入框未能通过目前的聊天控件识别";break;
      case "new-control-ambiguous":detail="官网出现多个符合条件的新建对话按钮，无法唯一确认";break;
      case "menu-ambiguous":detail="官网出现多个符合条件的聊天菜单，无法唯一确认";break;
      case "new-control-missing":detail="未找到唯一、符合安全条件的官网新建对话入口";break;
      case "document-loading":case "page-busy":detail="官网页面仍在加载或执行，请待官网准备就绪";break;
      case "view-changed":detail="官网页面或操作状态在核验时变化";break;
      case "lease-busy":detail="上一次网页新建操作尚未结束";break;
      default:detail=status=="login"?"官网需要登录或验证，请在正常官网页面自行核对":"未能确认可安全操作的独立新对话入口";break;
    }
    return detail+"。未执行官网新建对话操作；主聊天不变。";
  }
  object Private3415PrepareFailure(string status,bool possible,string reason=""){
    switch(status){case "busy":case "login":case "cancelled":case "missing":case "ambiguous":case "blocked":case "invalid":case "unknown":break;default:status="unknown";break;}
    return new{status=status,message=Private3415FailureMessage(status,possible,reason),reason=reason,phase=possible?"possible-create":"before-create"};
  }
  bool Private3415NoCreateStatus(string status){
    return status=="menu"||status=="waiting"||status=="missing"||status=="ambiguous"||status=="blocked"||status=="busy"||status=="cancelled"||status=="invalid";
  }
  async Task<Obj> Private3415WaitPreflight(Private3415Run r,bool menu){
    // Read-only polling with an absolute budget. No click, no menu retry, no
    // browser navigation; reserve time for proof within the original lease.
    var until=DateTime.UtcNow.AddMilliseconds(test?2200:r.Side403?(menu?8000:22000):3500);
    var reserve=r.Deadline.AddSeconds(-6);if(reserve<until)until=reserve;
    Obj last=new Obj{{"status","waiting"},{"reason","document-loading"}};
    bool first=true;
    while(first||DateTime.UtcNow<until){
      first=false;
      if(!Private3415Current(r)||r.Visit.Area!="editor"||r.Visit.Initial||
         (menu&&(r.Visit.Step!=r.BeforeStep||r.View.CoreWebView2.Source!=r.BeforeSource)))
        return new Obj{{"status","blocked"},{"reason","view-changed"}};
      r.PreflightPolls++;last=await PageAction(r.Id,r.Side403?(menu?"private403SideMenuPreflight":"private403SidePreflight"):(menu?"private3415MenuPreflight":"private3415Preflight"),new{lease=r.Lease});
      if(!Private3415Current(r)||r.Visit.Area!="editor"||r.Visit.Initial||
         (menu&&(r.Visit.Step!=r.BeforeStep||r.View.CoreWebView2.Source!=r.BeforeSource)))
        return new Obj{{"status","blocked"},{"reason","view-changed"}};
      if(Str(last,"status")!="waiting"||DateTime.UtcNow>=until)break;
      await Task.Delay(test?80:200);
    }
    return last;
  }
  bool Private3415SamePath(string a,string b){
    Uri x,y;
    return Uri.TryCreate(a,UriKind.Absolute,out x)&&Uri.TryCreate(b,UriKind.Absolute,out y)&&
      x.GetLeftPart(UriPartial.Path)==y.GetLeftPart(UriPartial.Path)&&x.Query==y.Query;
  }
  bool Private3415Root(string url){
    Uri u;return Uri.TryCreate(url,UriKind.Absolute,out u)&&IsChat(url)&&
      Regex.IsMatch(u.AbsolutePath,@"\A/(?:chat/?|new/?|chat/new/?)?\z")&&String.IsNullOrEmpty(u.Query)&&String.IsNullOrEmpty(u.Fragment);
  }
  async Task<bool> Private3415Distinct(Private3415Run r){
    if(!Private3415Current(r))return false;
    var source=r.View.CoreWebView2.Source;
    foreach(var other in new List<string>(tokens.Keys)){
      if(other==r.Id||!tabs.ContainsKey(other)||!owners.ContainsKey(other)||owners[other]!=r.Account)continue;
      var v=tabs[other];if(v==r.View||v.IsDisposed||v.CoreWebView2==null)return false;
      string otherSource=v.CoreWebView2.Source,otherToken=tokens[other];
      if(r.Side403&&Private403SameIdentity(source,otherSource))return false;
      if(!Private3415SamePath(source,otherSource)&&!(r.Side403&&Private403NewRoute(source)&&Private403NewRoute(otherSource)))continue;
      // A duplicate permanent URL is never a new session. Separate fresh roots
      // may coexist, but inspect only the peer's structural native marker; no
      // peer input values or discussion text are read for this creation.
      if(r.Side403){if(!Private403NewRoute(source)||!Private403NewRoute(otherSource)||!await Private403PeerProof(other,otherToken))return false;}
      else if(!Private3415Root(source)||!Private3415Root(otherSource))return false;
      Obj peer;try{peer=r.Side403?new Obj{{"ok",true}}:await PageAction(other,"private3415Peer",new{token=otherToken});}catch{return false;}
      if(!Private3415Current(r)||r.View.CoreWebView2.Source!=source||!tabs.ContainsKey(other)||tabs[other]!=v||
         !tokens.ContainsKey(other)||tokens[other]!=otherToken||v.CoreWebView2.Source!=otherSource||
         !peer.ContainsKey("ok")||!true.Equals(peer["ok"]))return false;
    }
    return true;
  }
  async Task<Obj> Private3415FixtureInspectCore(string id){
    Obj result=new Obj();WebView2 v;string owner;
    bool exists=tabs.TryGetValue(id,out v)&&v!=null&&!v.IsDisposed;
    if(exists&&fixture&&IsChat(v.CoreWebView2.Source)){
      try{
        var raw=await v.CoreWebView2.ExecuteScriptAsync(@"typeof window.private3415Inspect==='function'?window.private3415Inspect():({clicks:0,sends:typeof count==='number'?count:0,posts:typeof count==='number'?count:0,historyCount:document.querySelectorAll('main article,main > p').length,draftPresent:!!document.querySelector('textarea')?.value})");
        result=(js.DeserializeObject(raw) as Obj)??new Obj();
      }catch{}
    }else if(private3415FixtureReceipts.ContainsKey(id))result=new Obj(private3415FixtureReceipts[id]);
    owners.TryGetValue(id,out owner);if(owner==null)private3415Owners.TryGetValue(id,out owner);
    WebView2 main;bool distinct=owner!=null&&tabs.TryGetValue(owner,out main)&&exists&&main!=v;
    result["owner"]=owner;result["viewExists"]=exists;result["bound"]=tokens.ContainsKey(id);result["hasToken"]=tokens.ContainsKey(id);
    result["distinctFromMain"]=distinct;result["viewGeneration"]=private3415ViewOrdinals.ContainsKey(id)?private3415ViewOrdinals[id]:0;
    result["bindingVersion"]=private3415TokenOrdinals.ContainsKey(id)?private3415TokenOrdinals[id]:0;
    Private403Binding side;if(private403Bindings.TryGetValue(id,out side)){result["privateSideNew"]=!side.Allocated;result["sideAllocated"]=side.Allocated;result["sideAttempted"]=side.Attempted;result["sideInvalid"]=side.Invalid;}
    if(id==private3415LastId)result["lastAttempt"]=true;
    return result;
  }
  Task Private3415Cleanup(Private3415Run r){
    if(r==null)return Task.FromResult(true);
    if(r.Cleanup!=null)return r.Cleanup;
    r.Cancelled=true;return r.Cleanup=Private3415CleanupCore(r);
  }
  async Task Private3415CleanupCore(Private3415Run r){ if(r.Direct404&&r.View!=null&&!r.View.IsDisposed&&r.View.CoreWebView2!=null&&Private403NewRoute(r.View.CoreWebView2.Source)){try{var releasing=PageAction(r.Id,"private404DirectRelease",new{lease=r.Lease});if(await Task.WhenAny(releasing,Task.Delay(1200))==releasing)await releasing;}catch{}}
    if(private3415&&fixture&&tabs.ContainsKey(r.Id)){
      try{private3415FixtureReceipts[r.Id]=await Private3415FixtureInspectCore(r.Id);}catch{}
    }
    WebView2 v;string owner;
    if(tabs.TryGetValue(r.Id,out v)&&owners.TryGetValue(r.Id,out owner)&&owner==r.Account&&(r.View==null||r.View==v)){
      // Delete no profile. Only release our uncommitted new controller, with
      // existing last-controller retention semantics. Never release main/peer.
      InvalidateBinding(r.Id);awaitingReply.Remove(r.Id);visits.Remove(r.Id);tabs.Remove(r.Id);owners.Remove(r.Id);
      try{
        if(r.Direct404||owners.ContainsValue(owner)||idleProfiles.ContainsKey(owner))v.Dispose();
        else{v.Visible=false;idleProfiles[owner]=v;try{v.CoreWebView2.Navigate("about:blank");}catch{idleProfiles.Remove(owner);v.Dispose();}}
      }catch{}
    }
    if(r.Direct404&&Private404OutcomeValid(r.Intent))Private404OutcomeRecord(r.Intent,"cleanup",r.DirectAttempted?"open-possible":"before-action",r.DirectFailure??(r.Handed?"commit-failed":"cancelled"),true); if(private3415Run==r)private3415Run=null;
  }
  async Task<object> PrivateSessionPrepare3415(Obj a){
    var id=Key(a);var account=Str(a,"profile"); bool directPath=!test||direct404; string intent=Str(a,"intent"); if(directPath&&!Private404OutcomeValid(intent))return new{status="invalid",reason="invalid",phase="before-create",directLoad=true,directAttempted=false};
    if(!Private3415Id(account)||id==account||tabs.ContainsKey(id)||tokens.ContainsKey(id)||private3415Owners.ContainsKey(id))
      return Private3415PrepareFailure("invalid",false);
    if(!a.ContainsKey("dockVersion")||!(a["dockVersion"] is string)||Str(a,"dockVersion")!=Private402DockVersion())
      return Private3415PrepareFailure("blocked",false,"view-changed");
    string readyStatus=Private402Readiness(a);
    if(readyStatus=="busy")return Private3415PrepareFailure("busy",false);
    if(readyStatus!="ready")return Private3415PrepareFailure("blocked",false,"view-changed");
    // Atomic compare-and-hide on the UI thread. ClosePane is the existing user
    // shrink operation: it preserves controllers/bindings/profile/drafts and emits dock="".
    // No await between this CAS, the hide acknowledgement and the new-run snapshot.
    if(shown!="")ClosePane();
    if(shown!=""||pane.Visible)return Private3415PrepareFailure("blocked",false,"view-changed");
    var r=new Private3415Run{Id=id,Account=account,Lease=Guid.NewGuid().ToString("N"),ShownAt=shown,Version=openVersion,Deadline=DateTime.UtcNow.AddSeconds(!test||private403||direct404?60:26),Side403=!test||private403||direct404,Direct404=directPath,Intent=intent};
    private3415Run=r;
    object result=r.Direct404?await Private404Prepare(r):await PrivateSessionPrepareCore3415(r);
    if(!r.Handed)await Private3415Cleanup(r);
    return result;
  }
  async Task<object> PrivateSessionPrepareCore3415(Private3415Run r){
    string id=r.Id,account=r.Account,failure="unknown";
    try{
      // Separate controller using exactly the same authorized profile. Do not
      // dispose the prior idle controller or read/change the selected main page.
      r.View=await OpenTab(id,account,true,"private",true);r.Visit=visits[id];
      if(!Private3415Basic(r)){failure="cancelled";return Private3415PrepareFailure(failure,false);}
      if(private3415&&fixture){
        private3415LastId=id;string scene=private3415NextScene;
        r.View.CoreWebView2.Navigate(r.Side403?"https://fixture.example/private403-fixture.html":"https://fixture.example/private3415-fixture.html");
        bool fixtureReady=false;
        for(int i=0;i<40&&Private3415Basic(r);i++){
          await Task.Delay(100);
          try{
            if(await r.View.CoreWebView2.ExecuteScriptAsync("typeof window.private3415Fixture==='function'")=="true"){
              await r.View.CoreWebView2.ExecuteScriptAsync("window.private3415Fixture("+js.Serialize(scene)+")");fixtureReady=true;break;
            }
          }catch{}
        }
        if(!fixtureReady){failure="unknown";return Private3415PrepareFailure(failure,false,"document-loading");}
      }
      for(int i=0;i<80&&Private3415Basic(r);i++){
        if(r.Visit.Area=="form"){failure="login";return Private3415PrepareFailure(failure,false);}
        if(Private3415Current(r)&&r.Visit.Area=="editor"&&!r.Visit.Initial)break;
        await Task.Delay(test?45:150);
      }
      if(!Private3415Current(r)||r.Visit.Area!="editor"||r.Visit.Initial){
        failure=Private3415Basic(r)?"unknown":"cancelled";
        return Private3415PrepareFailure(failure,false,failure=="unknown"?"editor-missing":"");
      }
      Obj probe=await Private3415WaitPreflight(r,false);
      string status=Str(probe,"status"),reason=Private3415SafeReason(probe);
      if(!Private3415Current(r))return Private3415PrepareFailure("cancelled",false);
      if(status!="ready")return Private3415PrepareFailure(status=="waiting"?"missing":status,false,reason);
      if(DateTime.UtcNow>=r.Deadline.AddSeconds(-6))return Private3415PrepareFailure("missing",false,"document-loading");
      // Snapshot immediately before the one potentially mutating action.
      r.BeforeSource=r.View.CoreWebView2.Source;r.BeforeStep=r.Visit.Step;r.BeforeNav=r.Visit.Latest;
      r.ActivationUncertain=true;
      var first=await PageAction(id,r.Side403?"private403SideBegin":"private3415Begin",new{lease=r.Lease});
      status=Str(first,"status");reason=Private3415SafeReason(first);
      if(status=="clicked")r.ClickAcknowledged=true;
      else if(Private3415NoCreateStatus(status))r.ActivationUncertain=false;
      if(!Private3415Basic(r))return Private3415PrepareFailure("cancelled",r.ClickAcknowledged||r.ActivationUncertain);
      if(status=="menu"){
        // The menu-open response is explicit evidence of no create click.
        // Probe the same leased editor/URL only; then invoke Choose at most once.
        probe=await Private3415WaitPreflight(r,true);status=Str(probe,"status");reason=Private3415SafeReason(probe);
        if(!Private3415Current(r))return Private3415PrepareFailure("cancelled",false);
        if(status!="ready")return Private3415PrepareFailure(status=="waiting"?"missing":status,false,reason);
        if(DateTime.UtcNow>=r.Deadline.AddSeconds(-6))return Private3415PrepareFailure("missing",false,"document-loading");
        if(r.Visit.Step!=r.BeforeStep||r.View.CoreWebView2.Source!=r.BeforeSource)return Private3415PrepareFailure("blocked",false,"view-changed");
        r.ActivationUncertain=true;
        var choose=await PageAction(id,r.Side403?"private403SideChoose":"private3415Choose",new{lease=r.Lease});
        status=Str(choose,"status");reason=Private3415SafeReason(choose);
        if(status=="clicked")r.ClickAcknowledged=true;
        else if(Private3415NoCreateStatus(status))r.ActivationUncertain=false;
      }
      if(status!="clicked"){
        bool possible=r.ClickAcknowledged||r.ActivationUncertain;
        failure=Private3415NoCreateStatus(status)?status=="waiting"?"missing":status:"unknown";
        return Private3415PrepareFailure(failure,possible,reason);
      }
      Obj proof=null;
      for(int i=0;i<(test?55:100)&&Private3415Basic(r);i++){
        await Task.Delay(test?50:120);
        if(!Private3415Current(r))continue;
        if(r.Visit.Area=="form"){failure="login";break;}
        string proofAction=r.Side403?"private403SideCheck":"private3415Check";
        // Acknowledged click plus a distinct completed native document
        // navigation in this inaccessible background view; never trust an
        // unchanged document/URL or a mere empty editor.
        if(r.Visit.Step!=r.BeforeStep&&r.Visit.Latest!=r.BeforeNav&&r.Visit.ValidDocument&&r.Visit.Area=="editor"&&
           r.View.CoreWebView2.Source!=r.BeforeSource)proofAction=r.Side403?"private403SideNewDocument":"private3415NewDocument";
        try{proof=await PageAction(id,proofAction,new{lease=r.Lease});}catch{continue;}
        if(!Private3415Current(r))continue;
        status=Str(proof,"status");
        if(status=="ready")break;
        if(status=="blocked"||status=="changed"||status=="cancelled"){failure=status;break;}
        proof=null;
      }
      if(!Private3415Current(r)||proof==null||Str(proof,"status")!="ready"||r.Side403&&(!Private403NewRoute(r.View.CoreWebView2.Source)||!proof.ContainsKey("sideNew")||!true.Equals(proof["sideNew"])||!proof.ContainsKey("hasServerIdentity")||!false.Equals(proof["hasServerIdentity"]))){
        if(!Private3415Basic(r))failure="cancelled";return Private3415PrepareFailure(failure,true);
      }
      r.Ready=true;r.ReadyStep=r.Visit.Step;r.ReadyNav=r.Visit.Latest;r.ReadySource=r.View.CoreWebView2.Source;
      if(!Private3415Ready(r)||!await Private3415Distinct(r)||!Private3415Ready(r)){failure="unknown";return Private3415PrepareFailure(failure,true);}
      r.Handed=true;Private3415ExpirePrepared(r);
      if(r.Side403)return new{status="ready",phase="verified-create",lease=r.Lease,hasServerIdentity=false,privateSideNew=true,dockEmpty=true,dockVersion=Private402DockVersion(),preflightPolls=r.PreflightPolls};
      if(private3415&&fixture)return new{status="ready",phase="verified-create",lease=r.Lease,hasServerIdentity=proof.ContainsKey("hasServerIdentity")&&true.Equals(proof["hasServerIdentity"]),dockEmpty=true,dockVersion=Private402DockVersion(),preflightPolls=r.PreflightPolls};
      return new{status="ready",phase="verified-create",lease=r.Lease,hasServerIdentity=proof.ContainsKey("hasServerIdentity")&&true.Equals(proof["hasServerIdentity"]),dockEmpty=true,dockVersion=Private402DockVersion()};
    }catch{
      failure=Private3415Basic(r)?"unknown":"cancelled";
      return Private3415PrepareFailure(failure,r.ClickAcknowledged||r.ActivationUncertain);
    }
  }
  async void Private3415ExpirePrepared(Private3415Run r){
    try{
      var wait=(int)Math.Max(1,(r.Deadline-DateTime.UtcNow).TotalMilliseconds);await Task.Delay(wait);
      if(private3415Run==r&&DateTime.UtcNow>=r.Deadline)await Private3415Cleanup(r);
    }catch{}
  }
  async Task<object> PrivateSessionCommit3415(Obj a){
    var id=Key(a);var owner=Str(a,"profile");var nonce=Str(a,"lease");var r=private3415Run;
    if(r==null||r.Id!=id||r.Account!=owner||r.Lease!=nonce||r.Direct404&&(Str(a,"intent")!=r.Intent||!Private404OutcomeValid(r.Intent)))return Private3415Status("cancelled",Private3415FailureMessage("cancelled",true));
    object result=await PrivateSessionCommitCore3415(r);
    if(private3415Run==r)await Private3415Cleanup(r);
    return result;
  }
  async Task<object> PrivateSessionCommitCore3415(Private3415Run r){
    string id=r.Id;
    try{
      if(!Private3415Ready(r)||!await Private3415Distinct(r)||!Private3415Ready(r))return Private3415Status("changed",Private3415FailureMessage("unknown",true));
      var token=Guid.NewGuid().ToString("N");
      if(r.Direct404&&!Private404OutcomeRecord(r.Intent,"commit","created-local","committing",false)){r.DirectFailure="receipt-write-failed";return Private3415Status("changed","新侧聊的本地保存尚未通过核验，已停止接入。");} var proof=await PageAction(id,r.Direct404?"private404DirectBind":r.Side403?"private403SideBind":"private3415Bind",new{lease=r.Lease,token=token});
      if(Str(proof,"status")!="bound"||!Private3415Ready(r)||r.Side403&&(!proof.ContainsKey("sideNew")||!true.Equals(proof["sideNew"])||!proof.ContainsKey("hasServerIdentity")||!false.Equals(proof["hasServerIdentity"])))return Private3415Status("changed",Private3415FailureMessage("unknown",true));
      if(r.Direct404&&(!proof.ContainsKey("directLoad")||!true.Equals(proof["directLoad"])||!Private404OutcomeValid(r.Intent)))return Private3415Status("changed","无法确认新侧聊接入，请保留已有本地记录。"); tokens[id]=token;Private3415RecordBinding(id);if(r.Side403)Private403Remember(r,token);if(r.Direct404&&!Private404OutcomeRecord(r.Intent,"commit","bound","committed",true)){Private403Invalidate(id);InvalidateBinding(id);r.DirectFailure="receipt-write-failed";return Private3415Status("unknown","新侧聊接入回执未能保存；请保留已有本地记录，不要重复新建。");}private3415Run=null; if(r.Direct404)MonitorLogin(r.Visit);
      if(r.Side403){Emit(new{@event="bind",id=id,automatic=true,privateSessionCreated=true,privateSideNew=true});return new{status="bound",hasServerIdentity=false,privateSideNew=true,directLoad=r.Direct404};}
      Emit(new{@event="bind",id=id,automatic=true,privateSessionCreated=true});
      return new{status="bound",hasServerIdentity=proof.ContainsKey("hasServerIdentity")&&true.Equals(proof["hasServerIdentity"])};
    }catch{return Private3415Status("unknown",Private3415FailureMessage("unknown",true));}
  }
  async Task<object> PrivateSessionCancel3415(Obj a){
    var id=Key(a);var owner=Str(a,"profile");var nonce=Str(a,"lease");var r=private3415Run;
    if(r==null||r.Id!=id||r.Account!=owner||(!String.IsNullOrEmpty(nonce)&&r.Lease!=nonce))return new{status="ignored"};
    r.Cancelled=true;
    // A prepare already awaiting a controller or webpage owns cleanup. If it has
    // already handed over a ready lease, cleanup starts here after cancelling.
    if(r.Handed)await Private3415Cleanup(r);
    return new{status="cancelled"};
  }
  void InstallPrivateSessions3415(){ Private404OutcomeInstall();
    handlers["privateSessionReadiness"]=a=>Task.FromResult<object>(Private402ReadinessResult(a));
    handlers["privateSessionPrepare"]=PrivateSessionPrepare3415;
    handlers["privateSessionCommit"]=PrivateSessionCommit3415;
    handlers["privateSessionCancel"]=PrivateSessionCancel3415;
    if(test&&fixture){
      handlers["testFixtureBind"]=a=>Str(a,"automatic")=="1"?Private3415AutoBind(Key(a),true):Private3415ManualBind(Key(a),true);
      if(private3415){
        // Fixed local synthetic controls only; never installed for normal accounts.
        handlers["private402FixtureDock"]=async a=>{
          string action=Str(a,"action");
          if(action=="focus-shell"){desk.Focus();return true;}
          if(action=="hold-binding"){private402BindingOperations++;try{await Task.Delay(1200);return true;}finally{private402BindingOperations--;}}
          if(action!="snapshot")throw new Exception("Unknown synthetic dock fixture.");
          return new{shown=shown,version=Private402DockVersion(),paneVisible=pane.Visible,paneFocused=pane.ContainsFocus,views=tabs.Count,bindingOperations=private402BindingOperations};
        };
        handlers["private3415Fixture"]=a=>{
          string scene=Str(a,"scene");
          if(!Regex.IsMatch(scene,@"\A(normal|blank|normal-blank|same-editor|same-identity|old-history|old-draft|challenge-after|login-after|ambiguous-editor|blank-no-change|never|timeout|delayed|slow|missing|ambiguous|disabled|hidden|initial-draft|login|challenge|history-label|preflight-busy|preflight-busy-ready|preflight-control-ready|preflight-menu-delayed|preflight-modal|preflight-modal-busy|preflight-draft-busy|preflight-ambiguous-editor|preflight-missing-editor|preflight-unrecognized-editor|side403-normal|side403-menu|side403-root-redirect|side403-old-history|side403-draft|side403-ambiguous|side403-invalid-id|side403-no-marker|side403-full-nav|side403-post-only|side403-delayed|direct404-normal|direct404-hydrate|direct404-root-redirect|direct404-old-history|direct404-late-history|direct404-draft|direct404-ambiguous|direct404-post-only|direct404-delayed)\z"))throw new Exception("Unknown synthetic private chat fixture.");
          if(private3415Run!=null)throw new Exception("Synthetic creation in progress.");private3415NextScene=scene;return Task.FromResult<object>(true);
        };
        handlers["private3415Inspect"]=async a=>{string id=Str(a,"id");if(String.IsNullOrEmpty(id))id=private3415LastId;if(!Private3415Id(id))throw new Exception("Unknown synthetic slot.");return await Private3415FixtureInspectCore(id);};
        handlers["private3415Capture"]=async a=>{
          string screen=Str(a,"screen");if(!Regex.IsMatch(screen,@"\A(main|child|narrow|second|failed)\z"))throw new Exception("Unknown synthetic screenshot.");
          using(var f=File.Create(Path.Combine(root,"build","private3415-"+screen+".png")))await desk.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
          return true;
        };
      }
    }
  }
}
