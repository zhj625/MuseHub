using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  const string Private404OfficialRoute="https://muse.ai/thread/new";
  string Private404Route(){return fixture?"https://fixture.example/thread/new":Private404OfficialRoute;}
  bool Private404NavigationStarting(string id,WebView2 view,CoreWebView2NavigationStartingEventArgs e){
    var r=private3415Run;if(r==null||!r.Direct404||r.Id!=id)return true; // committed normal send path retains existing guards
    if(!Private3415Basic(r)||r.View!=view||!r.DirectAttempted||r.DirectNavStarted||e.IsRedirected||e.Uri!=r.DirectSource){
      r.DirectRouteChanged=true;return false;
    }
    r.DirectNavStarted=true;r.DirectNavId=e.NavigationId;return true;
  }
  void Private404ObserveDirectSource(string id,WebView2 view){
    var r=private3415Run;if(r==null||!r.Direct404||r.Id!=id||r.View!=view||!r.DirectNavStarted)return;
    if(view.CoreWebView2.Source!=r.DirectSource)r.DirectRouteChanged=true;
  }
  void Private404StartInitial(string id,WebView2 view,LoginState st){
    var r=private3415Run;
    if(r==null||!r.Direct404||r.Id!=id||!Private3415Basic(r)||r.View!=null||st.Step!=0||st.Latest!=0)
      throw new Exception("Direct route unavailable.");
    r.View=view;r.Visit=st;r.DirectSource=Private404Route();
    var core=view.CoreWebView2;
    if(core==null||core.Profile==null||core.Profile.ProfileName!="Muse_"+r.Account||core.Profile.IsInPrivateModeEnabled||core.Environment==null||env==null||core.Environment.UserDataFolder!=env.UserDataFolder||
       !Private403NewRoute(r.DirectSource)||!Private403SameOrigin(startUrl,r.DirectSource)||!IsChat(startUrl))
      throw new Exception("Direct route profile mismatch.");
    if(fixture&&direct404)Private404FixtureResource(view,r.DirectSource,private3415NextScene);
    if(!Private404OutcomeRecord(r.Intent,"direct-nav-attempt","open-possible","waiting",false)){r.DirectFailure="receipt-write-failed";throw new Exception("Direct route receipt unavailable.");}
    st.Start=DateTime.UtcNow;st.Attempt=0;st.Locked=true;st.Initial=false;st.HomeRequest=true;st.Area="page";
    r.DirectAttempted=true; // durable receipt precedes exactly one normal top-level navigation
    core.Navigate(r.DirectSource);
    // Do not start legacy GoHome/retry/MonitorLogin until commit.
  }
  bool Private404Current(Private3415Run r){
    return Private3415Current(r)&&r.Direct404&&r.DirectAttempted&&r.DirectNavStarted&&!r.DirectRouteChanged&&
      r.View.Parent==renderArea&&r.View.CoreWebView2.Source==r.DirectSource&&Private403NewRoute(r.DirectSource)&&
      r.Visit.Latest==r.DirectNavId&&r.Visit.Step==1&&r.Visit.Completed&&r.Visit.ValidDocument&&!r.Visit.Cancelled&&
      !OwnedForms.Any(f=>f!=null&&!f.IsDisposed&&f.Visible);
  }
  string Private404DurableReason(string reason,string fallback){
    switch(reason){
      case "history-present":case "draft-or-attachment":case "modal-visible":case "page-busy":case "editor-missing":case "editor-ambiguous":case "document-loading":case "view-changed":case "lease-busy":case "login-visible":case "verification-visible":return reason;
      default:return fallback;
    }
  }
  object Private404Failure(Private3415Run r,string status,string reason,string durableReason){
    if(r.DirectFailure==null)r.DirectFailure=durableReason;
    return new{status=status,reason=reason,phase=r.DirectAttempted?"possible-create":"before-create",directLoad=true,directAttempted=r.DirectAttempted,
      message=r.DirectAttempted?"已尝试打开官网独立侧聊页面，但未确认空白接入。没有发送消息或自动重试；主聊天不变。":"未执行官网独立侧聊打开操作；主聊天不变。"};
  }
  async Task<object> Private404Prepare(Private3415Run r){
    try{
      if(!Private404OutcomeRecord(r.Intent,"open","pending","waiting",false))return Private404Failure(r,"blocked","receipt-write-failed","receipt-write-failed");
      if(fixture&&direct404)private3415LastId=r.Id;
      r.View=await OpenTab(r.Id,r.Account,true,"private",true,true);r.Visit=visits[r.Id];
      var initial=Stopwatch.StartNew();
      while(Private3415Basic(r)&&initial.ElapsedMilliseconds<16000&&!r.DirectRouteChanged&&!Private404Current(r)){
        if(r.Visit.Completed&&!r.Visit.ValidDocument)break;
        await Task.Delay(100);
      }
      if(!Private404Current(r))return Private404Failure(r,"blocked",r.DirectRouteChanged?"view-changed":"document-loading",r.DirectRouteChanged?"route-failed":"open-failed");
      var elapsed=Stopwatch.StartNew();long positiveAt=-1;int step=r.Visit.Step;ulong nav=r.Visit.Latest; string lastWaiting="document-loading";
      while(Private404Current(r)&&DateTime.UtcNow<r.Deadline.AddSeconds(-6)){
        r.PreflightPolls++;
        Obj proof;try{
          var pending=PageAction(r.Id,"private404DirectCheck",new{lease=r.Lease});
          if(await Task.WhenAny(pending,Task.Delay(2200))!=pending){pending.ContinueWith(t=>{var ignored=t.Exception;},TaskContinuationOptions.OnlyOnFaulted);return Private404Failure(r,"blocked","document-loading","timeout");}
          proof=await pending;
        }catch{return Private404Failure(r,"blocked","view-changed","blank-unverified");}
        if(!Private404Current(r)||r.Visit.Step!=step||r.Visit.Latest!=nav)return Private404Failure(r,"blocked","view-changed","route-failed");
        string status=Str(proof,"status"),reason=Private3415SafeReason(proof); if(status=="waiting")lastWaiting=Private404DurableReason(reason,"document-loading");
        bool valid=status=="ready"&&reason=="direct-ready"&&proof.ContainsKey("directLoad")&&true.Equals(proof["directLoad"])&&
          proof.ContainsKey("sideNew")&&true.Equals(proof["sideNew"])&&proof.ContainsKey("hasServerIdentity")&&false.Equals(proof["hasServerIdentity"]);
        if(valid){
          if(positiveAt<0)positiveAt=elapsed.ElapsedMilliseconds;
          else if(elapsed.ElapsedMilliseconds>=18000&&elapsed.ElapsedMilliseconds-positiveAt>=250){
            r.Visit.Area="editor";r.Visit.Initial=false;r.Ready=true;r.ReadyStep=step;r.ReadyNav=nav;r.ReadySource=r.DirectSource;
            if(!Private404Current(r)||!Private3415Ready(r)||!await Private3415Distinct(r)||!Private404Current(r)||!Private3415Ready(r))return Private404Failure(r,"blocked","view-changed","blank-unverified");
            if(!Private404OutcomeRecord(r.Intent,"verified-blank","open-possible","verified",false))return Private404Failure(r,"blocked","receipt-write-failed","receipt-write-failed");
            r.Handed=true;Private3415ExpirePrepared(r);
            return new{status="ready",phase="verified-create",lease=r.Lease,hasServerIdentity=false,privateSideNew=true,directLoad=true,directAttempted=true,dockEmpty=true,dockVersion=Private402DockVersion(),preflightPolls=r.PreflightPolls};
          }
        }else{
          positiveAt=-1;
          if(status!="waiting")return Private404Failure(r,"blocked",reason==""?"blank-unverified":reason,Private404DurableReason(reason,"blank-unverified"));
        }
        await Task.Delay(300);
      }
      return Private404Failure(r,"blocked",r.DirectRouteChanged?"view-changed":"document-loading",r.DirectRouteChanged?"route-failed":lastWaiting);
    }catch{return Private404Failure(r,"blocked","view-changed",r.DirectFailure??"open-failed");}
  }
  void Private404FixtureResource(WebView2 view,string url,string scene){
    if(!test||!fixture||!direct404)throw new Exception("Isolated fixture only.");
    var core=view.CoreWebView2;core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
    core.WebResourceRequested+=(s,e)=>{
      if(e.Request.Uri==url&&e.Request.Method=="GET"){
        var html=File.ReadAllText(Path.Combine(root,"tests","private403-fixture.html")).Replace("configure('side403-normal');","configureDirect("+js.Serialize(scene)+");");
        e.Response=env.CreateWebResourceResponse(new MemoryStream(System.Text.Encoding.UTF8.GetBytes(html)),200,"OK","Content-Type: text/html; charset=utf-8");
      }else if(e.Request.Uri=="https://fixture.example/private403-fixture.html"&&e.Request.Method=="GET")e.Response=env.CreateWebResourceResponse(new MemoryStream(File.ReadAllBytes(Path.Combine(root,"tests","private403-fixture.html"))),200,"OK","Content-Type: text/html; charset=utf-8"); else e.Response=env.CreateWebResourceResponse(new MemoryStream(new byte[0]),403,"Forbidden","Content-Type: text/plain");
    };
  }
}