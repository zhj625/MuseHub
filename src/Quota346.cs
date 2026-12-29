using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  bool Quota346BoundMode {get{return !test||quota346;}}
  bool quota346Reading=false,quota346Cancelled=false;
  string quota346FixtureInterruption="";
  Quota344Binding quota346BoundNavLease;
  bool quota346NavigationBlocked;
  long quota346SelectionVersion;
  string quota346SelectionShown="",quota346NavigationDecision="none";
  bool Quota346SelectionCurrent(){return openVersion==quota346SelectionVersion&&shown==quota346SelectionShown;}
  bool Quota346HiddenForActive(Quota344Binding b){return Quota346SelectionCurrent()&&!b.View.IsDisposed&&!b.View.Visible&&shown!=b.Slot&&!b.View.ContainsFocus&&!b.View.Focused;}
  // NavigationStarting can expose a prospective new Source. For cancellation
  // only, prove every immutable PRE-navigation ownership fact independently of
  // that prospective URL. Actual read/commit still requires exact original Source.
  bool Quota346NavigationBindingCurrent(Quota344Binding b){
    string token,owner;WebView2 registered;LoginState visit;
    if(active||awaitingReply.ContainsKey(b.Slot)||loading.Contains(b.Slot)||!tokens.TryGetValue(b.Slot,out token)||token!=b.Token||
      !owners.TryGetValue(b.Slot,out owner)||owner!=b.Account||!tabs.TryGetValue(b.Slot,out registered)||registered!=b.View||
      !visits.TryGetValue(b.Slot,out visit)||visit!=b.Visit||!Current(visit)||visit.Step!=b.Step||visit.Area=="form"||visit.Area=="failed")return false;
    var core=b.View.CoreWebView2;if(core==null||core.Profile.ProfileName!=b.Profile)return false;
    Obj identity;return Quota345Identity(core,b.Account,b,out identity)==null;
  }
  // Never cancel a genuine user navigation, or any unrelated account/host switch.
  bool Quota346ShouldBlockProgrammaticNav(string id,WebView2 view,CoreWebView2NavigationStartingEventArgs args){
    try{
      var b=quota346BoundNavLease;
      if(!quota346Reading||b==null||id!=b.Slot||view!=b.View||view.IsDisposed)return false;
      // WebView2 reported user-initiated even for our synthetic script in isolation.
      // ONLY this leased, physically hidden, not-shown view is causally ours;
      // any visible/focused/switched user page is never intercepted.
      if(!Quota346SelectionCurrent()){quota346NavigationDecision="selection-changed";return false;}
      if(!Quota346HiddenForActive(b)){quota346NavigationDecision=view.ContainsFocus||view.Focused?"focus":"user-initiated";return false;}
      if(!Quota346NavigationBindingCurrent(b)){quota346NavigationDecision="binding-changed";return false;}
      quota346NavigationBlocked=true;quota346NavigationDecision="blocked";
      return true;
    }catch{quota346NavigationDecision="binding-changed";return false;}
  }
  string Quota346Guard(Quota344Binding b,bool navigated){
    if(!Quota346SelectionCurrent())return "user-active";
    if(navigated)return "source-changed";
    var reason=Quota344Check(b);if(reason!=null)return reason;
    if(quota346BoundNavLease!=null&&!Quota346HiddenForActive(b))return "user-active";
    if(b.View.ContainsFocus||b.View.Focused)return quota346BoundNavLease==null&&(b.View.Visible||shown==b.Slot)?"visible-view":"user-active";
    if(quota346Cancelled)return "cancelled";
    if(loading.Contains(b.Slot))return "busy";
    if(test&&quota346&&quota346FixtureInterruption=="focus")return "user-active";
    if(test&&quota346&&quota346FixtureInterruption=="busy")return "busy";
    return null;
  }
  async Task<string> Quota346Proof(Quota344Binding b){
    try{
      var read=PageAction(b.Slot,"quotaProof",new{token=b.Token,boundQuota=true});
      if(await Task.WhenAny(read,Task.Delay(1600))!=read){Quota342ObserveFault(read);return "proof-timeout";}
      var o=await read;
      return o!=null&&o.ContainsKey("ok")&&true.Equals(o["ok"])&&Str(o,"reason")=="verified"?null:Quota346ProofReason(Str(o??new Obj(),"reason"));
    }catch{return "proof-error";}
  }
  string Quota346ProofReason(string reason){return quota344ProofReasons.Contains(reason)?reason:"proof-error";}
  async Task<Obj> Quota346Eval(CoreWebView2 w,string lease,string op){
    string script=Asset("quota342-page.js").Replace("/*quota346-op*/'none'","/*quota346-op*/'bound'").Replace("/*quota346-step*/'none'","/*quota346-step*/'"+op+"'").Replace("/*quota346-id*/'none'","/*quota346-id*/'"+lease+"'");
    // WebView2 API-triggered navigation can be classified as user-initiated.
    // Invoke our exact local DOM script with the documented non-user CDP flag.
    // No command line API, CSP bypass, account token, service call or request replay.
    var task=w.CallDevToolsProtocolMethodAsync("Runtime.evaluate",js.Serialize(new{expression=script,returnByValue=true,userGesture=false,silent=true,allowUnsafeEvalBlockedByCSP=false}));
    // A queued effect cannot outlive the page's 12-second lease; do not return early
    // from an uncertain click while the capability might still authorize it.
    int wait=op=="menu"||op=="settings"||op=="close"||op=="finalize"?13500:1700;
    if(await Task.WhenAny(task,Task.Delay(wait))!=task){Quota342ObserveFault(task);return new Obj{{"status","timeout"}};}
    var reply=js.DeserializeObject(await task) as Obj;
    var result=reply!=null&&reply.ContainsKey("result")?reply["result"] as Obj:null;
    return result!=null&&result.ContainsKey("value")?result["value"] as Obj??new Obj{{"status","lease-lost"}}:new Obj{{"status","lease-lost"}};
  }
  async Task<object> Quota346BoundRead(string account,string trigger,Quota344Binding b){
    const string slot="refresh";
    bool attempted=false,navigated=false,started=false,passive=false;int navCount=0;
    string phase="proof",lease=Guid.NewGuid().ToString("N"),cleanup="none",last="waiting";
    var d=Quota343BeginHealth(account,trigger,false);Quota345BoundEvidence(d,b);
    if(d!=null){d["readPath"]="bound";d["navigationCount"]=0;d["sameView"]=true;d["passive"]=false;d["cleanup"]="none";d["navigationBlocked"]=false;d["navigationDecision"]="none";d["hiddenAtActive"]=false;d["pageNavigationPrevented"]=false;}
    var w=b.View.CoreWebView2;
    EventHandler<CoreWebView2NavigationStartingEventArgs> onNav=(s,e)=>{navigated=true;navCount=Math.Min(2,navCount+1);};
    EventHandler<CoreWebView2SourceChangedEventArgs> onSource=(s,e)=>{navigated=true;navCount=Math.Min(2,navCount+1);};
    Func<string,string,object> stop=(status,reason)=>{
      if(d!=null){d["attempted"]=attempted;d["navigationCount"]=Math.Max(navCount,quota346NavigationBlocked?1:0);d["navigationBlocked"]=quota346NavigationBlocked;d["navigationDecision"]=quota346NavigationDecision;d["passive"]=passive;d["cleanup"]=cleanup;}
      Quota343FinishHealth(d,phase,status,reason);return new{status,account,slot,phase,reason,attempted};
    };
    Func<string,object> blocked=reason=>stop(reason=="visible-view"?"waiting":reason=="busy"||reason=="awaiting-reply"?"busy":reason=="login-visible"?"auth":reason=="proof-timeout"?"timeout":"cancelled",reason);
    Func<string> guard=()=>Quota346Guard(b,navigated||quota346NavigationBlocked);
    Func<Obj,string> pageStatus=o=>Str(o,"status");
    Func<string,bool> interrupted=s=>s=="user-active"||s=="generation-active"||s=="foreign-popup"||s=="lease-lost"||s=="auth"||s=="timeout"||s=="navigation-prevented";
    Func<Obj,object> interruption=o=>{string s=pageStatus(o);
      if(s=="navigation-prevented"){quota346NavigationBlocked=true;quota346NavigationDecision="blocked";navCount=Math.Max(1,navCount);if(d!=null)d["pageNavigationPrevented"]=true;return stop("cancelled","source-changed");}
      return stop(s=="auth"?"auth":s=="timeout"?"timeout":s=="foreign-popup"?"not-visible":"cancelled",s=="auth"?"login-visible":s);
    };
    Func<bool> reserve=()=>{
      if(attempted)return true;
      if(quota343AutoSeen.Contains(account)||(trigger=="startup"&&!Quota345StartupAvailable()))return false;
      if(trigger=="startup"&&!Quota345ReserveStartup())return false;
      quota343AutoSeen.Add(account);if(trigger=="startup")quota343StartupCount++;
      quota342RefreshLast[account]=Quota342Now();attempted=true;if(d!=null)d["attempted"]=true;return true;
    };
    quota346SelectionVersion=openVersion;quota346SelectionShown=shown;quota346NavigationDecision="none";
    quota342Reading=true;quota346Reading=true;quota346Cancelled=false;quota346NavigationBlocked=false;quota346BoundNavLease=null;
    w.NavigationStarting+=onNav;w.SourceChanged+=onSource;
    Func<Task<object>> execute=async()=>{
    try{
      string failure=guard();if(failure!=null)return blocked(failure);
      failure=await Quota346Proof(b);if(failure!=null)return blocked(failure);
      failure=guard();if(failure!=null)return blocked(failure);
      b.Layout=await Quota345LayoutProbe(w);Quota345BoundEvidence(d,b);
      failure=guard();if(failure!=null)return blocked(failure);
      if(quota346Cancelled)return stop("cancelled","cancelled");
      if(b.Layout!=null&&true.Equals(b.Layout["login"]))return stop("auth","login-visible");
      var r=await Quota346Eval(w,lease,"begin");started=true;
      failure=guard();if(failure!=null)return blocked(failure);
      if(interrupted(pageStatus(r)))return interruption(r);
      if(quota346Cancelled)return stop("cancelled","cancelled");
      if(pageStatus(r)=="ok"){passive=true;if(!reserve())return stop("limit","limit");}
      else if(pageStatus(r)=="ready"){
        // Visible original pages can only be read passively, never clicked.
        // No budget is consumed until the exact native view is really hidden.
        if(!Quota346HiddenForActive(b))return stop("waiting","visible-view");
        if(d!=null)d["hiddenAtActive"]=true;
        // Exact original lease established. Consume at most one automatic operation immediately
        // before the normal Settings click. No homepage/window/navigation or hidden requests.
        if(!reserve())return stop("limit","limit");
        phase="menu";Quota343Stage(d,account,phase);
        failure=guard();if(failure!=null)return blocked(failure);
        if(!Quota346HiddenForActive(b))return stop("cancelled","user-active");
        quota346BoundNavLease=b;
        r=await Quota346Eval(w,lease,"menu");failure=guard();if(failure!=null)return blocked(failure);
        if(interrupted(pageStatus(r)))return interruption(r);
        if(pageStatus(r)!="clicked-menu"&&pageStatus(r)!="ok")return stop(pageStatus(r)=="ambiguous-nav"?"ambiguous-nav":"not-usage",pageStatus(r)=="ambiguous-nav"?"ambiguous-control":"missing-control");
        phase="settings";Quota343Stage(d,account,phase);
      }else return stop("not-usage","missing-control");
      long deadline=Quota342Now()+(Quota343FixtureMode?2600:6500);
      while(pageStatus(r)!="ok"&&Quota342Now()<deadline){
        await Task.Delay(140);failure=guard();if(failure!=null)return blocked(failure);
        if(quota346Cancelled){last="cancelled";break;}
        // Check native binding and trusted-input lease on both sides of each discrete operation.
        r=await Quota346Eval(w,lease,phase=="settings"?"settings":"read");
        failure=guard();if(failure!=null)return blocked(failure);
        last=pageStatus(r);
        if(interrupted(last))return interruption(r);
        if(last=="clicked-settings"){phase="usage";Quota343Stage(d,account,phase);continue;}
        if(last=="ambiguous-nav")break;
      }
      bool success=pageStatus(r)=="ok"&&!quota346Cancelled;
      var result=success?js.DeserializeObject(js.Serialize(Quota342Result(r,account,slot))) as Obj:null;
      if(result==null||Str(result,"status")!="ok")success=false;
      // Only our exact popup is ever closed, and no cleanup after user/focus/binding change.
      failure=guard();if(failure!=null)return blocked(failure);
      var c=await Quota346Eval(w,lease,"close");failure=guard();if(failure!=null)return blocked(failure);
      string cs=pageStatus(c);
      if(interrupted(cs))return interruption(c);
      if(cs=="existing")cleanup="existing-kept";
      else if(cs=="closed")cleanup="none";
      else if(cs=="closing"){
        cleanup="unavailable";
        for(int i=0;i<9;i++){
          await Task.Delay(90);failure=guard();if(failure!=null)return blocked(failure);
          c=await Quota346Eval(w,lease,"finalize");failure=guard();if(failure!=null)return blocked(failure);
          cs=pageStatus(c);if(interrupted(cs))return interruption(c);
          if(cs=="closed"){cleanup="closed";break;}
        }
      }else cleanup="unavailable";
      // An active operation must prove our exact popup has been closed and prior DOM focus restored.
      // An existing user popup stays exactly in place; any uncertainty prevents quota commit.
      if(cleanup=="unavailable"||(success&&(passive?cleanup!="existing-kept":cleanup!="closed")))return stop("unrecognized","cleanup-unavailable");
      if(navCount!=0)return stop("cancelled","source-changed");
      failure=await Quota346Proof(b);if(failure!=null)return blocked(failure);
      failure=guard();if(failure!=null)return blocked(failure);
      if(quota346Cancelled)return stop("cancelled","cancelled");
      if(!success)return stop(last=="ambiguous-nav"?"ambiguous-nav":last=="unrecognized"?"unrecognized":"not-usage",last=="ambiguous-nav"?"ambiguous-control":last=="unrecognized"?"unrecognized-fields":"missing-control");
      phase="read";
      if(d!=null){d["attempted"]=attempted;d["navigationCount"]=Math.Max(navCount,quota346NavigationBlocked?1:0);d["navigationBlocked"]=quota346NavigationBlocked;d["navigationDecision"]=quota346NavigationDecision;d["passive"]=passive;d["cleanup"]=cleanup;}
      Quota343FinishHealth(d,phase,"ok","validated",Str(result,"kind"));
      result["ordinal"]=d["ordinal"];result["attempted"]=attempted;return result;
    }catch{var changed=guard();return changed!=null?blocked(changed):stop("unrecognized","reader-error");}
    };
    // Legacy C# compiler does not allow await in finally. Keep the lock and
    // navigation observers until the non-mutating listener release has completed.
    try{
      var answer=await execute();
      string released="lease-lost";
      try{if(started&&!b.View.IsDisposed&&w.Source==b.Source)released=Str(await Quota346Eval(w,lease,"release"),"status");}catch{}
      var verified=answer as Obj;
      if(verified!=null&&Str(verified,"status")=="ok"){
        string changed=guard();if(changed!=null)return blocked(changed);
        if(quota346Cancelled)return stop("cancelled","cancelled");
        if(released!="released")return stop("cancelled",released=="user-active"?"user-active":"lease-lost");
      }
      return answer;
    }finally{
      try{w.NavigationStarting-=onNav;w.SourceChanged-=onSource;}catch{}
      quota346BoundNavLease=null;quota346NavigationBlocked=false;quota346Reading=false;quota346Cancelled=false;quota342Reading=false;
    }
  }
  async Task<object> Quota346BoundFixture(Obj a){
    if(!test||!quota346||!fixture)throw new Exception("仅隔离验收。");
    string id=Key(a),scene=Str(a,"scene");WebView2 view;
    if(!tabs.TryGetValue(id,out view)||!IsChat(view.CoreWebView2.Source)||!tokens.ContainsKey(id))throw new Exception("未绑定合成网页。");
    if(!System.Text.RegularExpressions.Regex.IsMatch(scene,"^(normal|existing|foreign|generation|ambiguous|slow|close-missing|route-metadata|navigate-attempt|inspect)$"))throw new Exception("未知隔离场景。");
    string code=File.ReadAllText(Path.Combine(root,"tests","quota346-bound-fixture.js"));
    var o=await view.CoreWebView2.ExecuteScriptAsync("("+code+")("+js.Serialize(scene)+")");
    var result=js.DeserializeObject(o) as Obj;if(result!=null){result["nativeVisible"]=view.Visible;result["nativeShown"]=shown==id;}return result;
  }
  async Task<object> Quota346PerturbFixture(Obj a){
    if(!test||!quota346||!fixture)throw new Exception("仅隔离验收。");
    string scene=Str(a,"scene");
    if(scene=="shell-input"){
      // Actual trusted beforeinput is generated ONLY in the isolated local desk,
      // never in a real chat or the Windows desktop.
      var shell=desk.CoreWebView2;if(shell==null||shell.Source!=ShellUrl)throw new Exception("隔离工作台不存在。");
      var focused=await shell.ExecuteScriptAsync("(()=>{const d=document.getElementById('draft');if(!d)return false;d.focus();return document.activeElement===d;})()");
      if(focused!="true")throw new Exception("合成输入框未聚焦。");
      await shell.CallDevToolsProtocolMethodAsync("Input.insertText",js.Serialize(new{text="Q"}));
    }else if(scene=="focus"||scene=="busy"||scene=="")quota346FixtureInterruption=scene;
    else if(scene=="clear")quota346FixtureInterruption="";
    else if(scene=="reset-case"){
      // Independent non-startup cases in the isolated synthetic suite only.
      string id=Key(a);if(quota346Reading||!tabs.ContainsKey(id))throw new Exception("合成操作尚未结束。");
      quota343AutoSeen.Remove(id);quota342RefreshLast.Remove(id);
    }else if(scene=="withdraw"){
      string id=Key(a);if(!tabs.ContainsKey(id))throw new Exception("合成网页不存在。");InvalidateBinding(id);
    }else throw new Exception("未知隔离条件。");
    return true;
  }
}
