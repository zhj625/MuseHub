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
    public int BeforeStep,ReadyStep;
    public ulong BeforeNav,ReadyNav;
    public bool Cancelled,Ready,ClickAcknowledged,Handed;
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
  bool Private3415HasWork(){return active||awaitingReply.Count!=0||quota342Reading||quota346Reading||quota347Reading||quota347ActiveDirectCore!=null;}
  bool Private3415Basic(Private3415Run r){
    return r!=null&&private3415Run==r&&!r.Cancelled&&DateTime.UtcNow<r.Deadline&&!IsDisposed&&!Disposing&&
      openVersion==r.Version&&shown==r.ShownAt&&!Private3415HasWork();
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
      r.View.CoreWebView2.Source==r.ReadySource&&r.Visit.Area=="editor"&&!r.Visit.Initial;
  }
  object Private3415Status(string status,string message){return new{status=status,message=message};}
  string Private3415FailureMessage(string status,bool possible){
    if(status=="busy")return "当前仍有任务、网页或额度操作，请完成后再新建。";
    if(status=="login")return "当前新网页需要登录或验证，未接入任何聊天；请在官网自行核对。";
    if(status=="cancelled")return possible?"已停止等待。官网可能已新建，请自行核对；没有自动重试，也未改主聊天。":"已取消新对话，主聊天未变。";
    if(status=="missing"||status=="ambiguous"||status=="blocked")return "未找到唯一、可安全操作的官网新建对话入口，或网页存在草稿/验证/弹窗。未自动接入，请自行核对。";
    return possible?"官网新对话状态尚无法确认，可能已新建；没有自动重试，也未改主聊天。":"未能确认新的独立官方对话，主聊天未变。";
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
      if(!Private3415SamePath(source,otherSource))continue;
      // A duplicate permanent URL is never a new session. Separate fresh roots
      // may coexist, but inspect only the peer's structural native marker; no
      // peer input values or discussion text are read for this creation.
      if(!Private3415Root(source)||!Private3415Root(otherSource))return false;
      Obj peer;try{peer=await PageAction(other,"private3415Peer",new{token=otherToken});}catch{return false;}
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
    if(id==private3415LastId)result["lastAttempt"]=true;
    return result;
  }
  Task Private3415Cleanup(Private3415Run r){
    if(r==null)return Task.FromResult(true);
    if(r.Cleanup!=null)return r.Cleanup;
    r.Cancelled=true;return r.Cleanup=Private3415CleanupCore(r);
  }
  async Task Private3415CleanupCore(Private3415Run r){
    if(private3415&&fixture&&tabs.ContainsKey(r.Id)){
      try{private3415FixtureReceipts[r.Id]=await Private3415FixtureInspectCore(r.Id);}catch{}
    }
    WebView2 v;string owner;
    if(tabs.TryGetValue(r.Id,out v)&&owners.TryGetValue(r.Id,out owner)&&owner==r.Account&&(r.View==null||r.View==v)){
      // Delete no profile. Only release our uncommitted new controller, with
      // existing last-controller retention semantics. Never release main/peer.
      InvalidateBinding(r.Id);awaitingReply.Remove(r.Id);visits.Remove(r.Id);tabs.Remove(r.Id);owners.Remove(r.Id);
      try{
        if(owners.ContainsValue(owner)||idleProfiles.ContainsKey(owner))v.Dispose();
        else{v.Visible=false;idleProfiles[owner]=v;try{v.CoreWebView2.Navigate("about:blank");}catch{idleProfiles.Remove(owner);v.Dispose();}}
      }catch{}
    }
    if(private3415Run==r)private3415Run=null;
  }
  async Task<object> PrivateSessionPrepare3415(Obj a){
    var id=Key(a);var account=Str(a,"profile");
    if(!Private3415Id(account)||id==account||tabs.ContainsKey(id)||tokens.ContainsKey(id)||private3415Owners.ContainsKey(id))
      return Private3415Status("invalid","新会话身份无效，请核对。");
    if(private3415Run!=null||Private3415HasWork()||loading.Count>0)return Private3415Status("busy",Private3415FailureMessage("busy",false));
    var r=new Private3415Run{Id=id,Account=account,Lease=Guid.NewGuid().ToString("N"),ShownAt=shown,Version=openVersion,Deadline=DateTime.UtcNow.AddSeconds(26)};
    private3415Run=r;
    object result=await PrivateSessionPrepareCore3415(r);
    if(!r.Handed)await Private3415Cleanup(r);
    return result;
  }
  async Task<object> PrivateSessionPrepareCore3415(Private3415Run r){
    string id=r.Id,account=r.Account,failure="unknown";
    try{
      // Separate controller using exactly the same authorized profile. Do not
      // dispose the prior idle controller or read/change the selected main page.
      r.View=await OpenTab(id,account,true,"private",true);r.Visit=visits[id];
      if(!Private3415Basic(r)){failure="cancelled";return Private3415Status(failure,Private3415FailureMessage(failure,false));}
      if(private3415&&fixture){
        private3415LastId=id;string scene=private3415NextScene;
        r.View.CoreWebView2.Navigate("https://fixture.example/private3415-fixture.html");
        bool fixtureReady=false;
        for(int i=0;i<40&&Private3415Basic(r);i++){
          await Task.Delay(100);
          try{
            if(await r.View.CoreWebView2.ExecuteScriptAsync("typeof window.private3415Fixture==='function'")=="true"){
              await r.View.CoreWebView2.ExecuteScriptAsync("window.private3415Fixture("+js.Serialize(scene)+")");fixtureReady=true;break;
            }
          }catch{}
        }
        if(!fixtureReady){failure="unknown";return Private3415Status(failure,Private3415FailureMessage(failure,false));}
      }
      for(int i=0;i<80&&Private3415Basic(r);i++){
        if(r.Visit.Area=="form"){failure="login";return Private3415Status(failure,Private3415FailureMessage(failure,false));}
        if(Private3415Current(r)&&r.Visit.Area=="editor"&&!r.Visit.Initial)break;
        await Task.Delay(test?45:150);
      }
      if(!Private3415Current(r)||r.Visit.Area!="editor"||r.Visit.Initial){failure=Private3415Basic(r)?"unknown":"cancelled";return Private3415Status(failure,Private3415FailureMessage(failure,false));}
      r.BeforeSource=r.View.CoreWebView2.Source;r.BeforeStep=r.Visit.Step;r.BeforeNav=r.Visit.Latest;
      var first=await PageAction(id,"private3415Begin",new{lease=r.Lease});
      if(!Private3415Basic(r)){failure="cancelled";return Private3415Status(failure,Private3415FailureMessage(failure,false));}
      string status=Str(first,"status");
      if(status=="menu"){
        // Only one genuine menu-open action. Poll for the one actual new-chat
        // control, never repeat the create click or guess a navigation URL.
        for(int i=0;i<16&&Private3415Current(r)&&r.Visit.Step==r.BeforeStep;i++){
          await Task.Delay(test?50:125);
          var choose=await PageAction(id,"private3415Choose",new{lease=r.Lease});
          status=Str(choose,"status");if(status!="missing")break;
        }
      }
      if(status!="clicked"){failure=status=="ambiguous"||status=="missing"||status=="blocked"||status=="cancelled"?status:"unknown";return Private3415Status(failure,Private3415FailureMessage(failure,false));}
      r.ClickAcknowledged=true;
      Obj proof=null;
      for(int i=0;i<(test?55:100)&&Private3415Basic(r);i++){
        await Task.Delay(test?50:120);
        if(!Private3415Current(r))continue;
        if(r.Visit.Area=="form"){failure="login";break;}
        string proofAction="private3415Check";
        // Acknowledged click plus a distinct completed native document
        // navigation in this inaccessible background view; never trust an
        // unchanged document/URL or a mere empty editor.
        if(r.Visit.Step!=r.BeforeStep&&r.Visit.Latest!=r.BeforeNav&&r.Visit.ValidDocument&&r.Visit.Area=="editor"&&
           r.View.CoreWebView2.Source!=r.BeforeSource)proofAction="private3415NewDocument";
        try{proof=await PageAction(id,proofAction,new{lease=r.Lease});}catch{continue;}
        if(!Private3415Current(r))continue;
        status=Str(proof,"status");
        if(status=="ready")break;
        if(status=="blocked"||status=="changed"||status=="cancelled"){failure=status;break;}
        proof=null;
      }
      if(!Private3415Current(r)||proof==null||Str(proof,"status")!="ready"){
        if(!Private3415Basic(r))failure="cancelled";return Private3415Status(failure,Private3415FailureMessage(failure,true));
      }
      r.Ready=true;r.ReadyStep=r.Visit.Step;r.ReadyNav=r.Visit.Latest;r.ReadySource=r.View.CoreWebView2.Source;
      if(!Private3415Ready(r)||!await Private3415Distinct(r)||!Private3415Ready(r)){failure="unknown";return Private3415Status(failure,Private3415FailureMessage(failure,true));}
      r.Handed=true;Private3415ExpirePrepared(r);
      return new{status="ready",lease=r.Lease,hasServerIdentity=proof.ContainsKey("hasServerIdentity")&&true.Equals(proof["hasServerIdentity"])};
    }catch{
      failure=Private3415Basic(r)?"unknown":"cancelled";
      return Private3415Status(failure,Private3415FailureMessage(failure,r.ClickAcknowledged));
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
    if(r==null||r.Id!=id||r.Account!=owner||r.Lease!=nonce)return Private3415Status("cancelled",Private3415FailureMessage("cancelled",true));
    object result=await PrivateSessionCommitCore3415(r);
    if(private3415Run==r)await Private3415Cleanup(r);
    return result;
  }
  async Task<object> PrivateSessionCommitCore3415(Private3415Run r){
    string id=r.Id;
    try{
      if(!Private3415Ready(r)||!await Private3415Distinct(r)||!Private3415Ready(r))return Private3415Status("changed",Private3415FailureMessage("unknown",true));
      var token=Guid.NewGuid().ToString("N");
      var proof=await PageAction(id,"private3415Bind",new{lease=r.Lease,token=token});
      if(Str(proof,"status")!="bound"||!Private3415Ready(r))return Private3415Status("changed",Private3415FailureMessage("unknown",true));
      tokens[id]=token;Private3415RecordBinding(id);private3415Run=null;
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
  void InstallPrivateSessions3415(){
    handlers["privateSessionPrepare"]=PrivateSessionPrepare3415;
    handlers["privateSessionCommit"]=PrivateSessionCommit3415;
    handlers["privateSessionCancel"]=PrivateSessionCancel3415;
    if(test&&fixture){
      handlers["testFixtureBind"]=a=>Str(a,"automatic")=="1"?Private3415AutoBind(Key(a),true):Private3415ManualBind(Key(a),true);
      if(private3415){
        handlers["private3415Fixture"]=a=>{
          string scene=Str(a,"scene");
          if(!Regex.IsMatch(scene,@"\A(normal|blank|normal-blank|same-editor|same-identity|old-history|old-draft|challenge-after|login-after|ambiguous-editor|blank-no-change|never|timeout|delayed|slow|missing|ambiguous|disabled|hidden|initial-draft|login|challenge|history-label)\z"))throw new Exception("Unknown synthetic private chat fixture.");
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
