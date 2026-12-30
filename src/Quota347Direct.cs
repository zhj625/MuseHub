using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  CoreWebView2 quota347ActiveDirectCore;
  string quota347ActiveDirectLease;
  bool Quota347HasVerified(){
    if(test)return true;
    try{
      string dir=Path.Combine(root,"build"),file=Path.Combine(dir,"quota347-direct-verified.json");
      if(!Directory.Exists(dir)||(File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0||!File.Exists(file)||(File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0||new FileInfo(file).Length>512)return false;
      var o=js.DeserializeObject(File.ReadAllText(file)) as Obj;return o!=null&&Str(o,"mode")=="live"&&o.ContainsKey("verified")&&true.Equals(o["verified"]);
    }catch{return false;}
  }
  void Quota347RememberVerified(){
    if(test||Quota347HasVerified())return;
    try{
      string dir=Path.Combine(root,"build");Directory.CreateDirectory(dir);
      if((File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)return;
      using(var f=new FileStream(Path.Combine(dir,"quota347-direct-verified.json"),FileMode.CreateNew,FileAccess.Write,FileShare.None))
      using(var writer=new StreamWriter(f))writer.Write(js.Serialize(new{mode="live",verified=true,timestamp=Quota342Now()}));
    }catch{}
  }
  bool Quota347ReserveManual(out string reservation){
    reservation=null;
    if(test||Quota347HasVerified())return true;
    try{
      string dir=Path.Combine(root,"build");Directory.CreateDirectory(dir);
      if((File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)return false;
      string text=js.Serialize(new{mode="live",attempted=true,timestamp=Quota342Now(),reservation=Guid.NewGuid().ToString("N")});
      using(var f=new FileStream(Path.Combine(dir,"quota347-direct-verification.json"),FileMode.CreateNew,FileAccess.Write,FileShare.None))
      using(var writer=new StreamWriter(f))writer.Write(text);
      reservation=text;return true;
    }catch{return false;}
  }
  // Only an exact, newly-created reservation proven unused by this lease may
  // be removed. Existing markers or uncertain/sent requests stay consumed.
  static bool Quota347DeleteUnusedMarker(string file,string expected){
    if(String.IsNullOrEmpty(expected)||expected.Length>512)return false;
    try{
      string dir=Path.GetDirectoryName(file);
      if(!Directory.Exists(dir)||(File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0||!File.Exists(file)||(File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0)return false;
      using(var f=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read|FileShare.Delete))
      using(var reader=new StreamReader(f)){
        if(f.Length>512||reader.ReadToEnd()!=expected)return false;
        File.Delete(file);
      }
      return !File.Exists(file);
    }catch{return false;}
  }
  void Quota347ReleaseUnusedManual(string reservation){
    if(test||Quota347HasVerified()||String.IsNullOrEmpty(reservation))return;
    Quota347DeleteUnusedMarker(Path.Combine(root,"build","quota347-direct-verification.json"),reservation);
  }
  string Quota347DirectGuard(Quota344Binding b,long version,string selected){
    if(quota347Cancelled)return "cancelled";
    if(openVersion!=version||shown!=selected)return "user-active";
    var reason=Quota344Check(b);if(reason!=null)return reason;
    if(b.View.ContainsFocus||b.View.Focused||loading.Contains(b.Slot))return "user-active";
    return null;
  }
  async Task<Obj> Quota347DirectEval(CoreWebView2 core,string lease,string op){
    if(core==null||!System.Text.RegularExpressions.Regex.IsMatch(lease,"^[a-f0-9]{32}$")||Array.IndexOf(new[]{"settle","scan","check","execute","cancel","release"},op)<0)return new Obj{{"status","lease-lost"}};
    string script=Asset("quota347-direct.js").Replace("/*quota347-op*/'scan'","/*quota347-op*/'"+op+"'").Replace("/*quota347-lease*/'none'","/*quota347-lease*/'"+lease+"'");
    if(test&&(quota347||official411)&&fixture)script=script.Replace("/*quota347-fixture*/false","/*quota347-fixture*/true");
    var task=core.CallDevToolsProtocolMethodAsync("Runtime.evaluate",js.Serialize(new{expression=script,awaitPromise=true,returnByValue=true,userGesture=false,silent=true,allowUnsafeEvalBlockedByCSP=false}));
    if(await Task.WhenAny(task,Task.Delay(op=="settle"?9500:op=="scan"?22500:op=="execute"?12000:1500))!=task){Quota342ObserveFault(task);return new Obj{{"status","timeout"}};}
    try{var reply=js.DeserializeObject(await task) as Obj;var result=reply!=null&&reply.ContainsKey("result")?reply["result"] as Obj:null;
      return result!=null&&result.ContainsKey("value")?result["value"] as Obj??new Obj{{"status","lease-lost"}}:new Obj{{"status","lease-lost"}};
    }catch{return new Obj{{"status","unrecognized"}};}
  }
  async Task Quota347CancelActive(){
    try{var core=quota347ActiveDirectCore;var lease=quota347ActiveDirectLease;if(core!=null&&!String.IsNullOrEmpty(lease))await Quota347DirectEval(core,lease,"cancel");}catch{}
  }
  async Task<Obj> Quota347WaitGuard(Task<Obj> task,Func<string> guard,CoreWebView2 core,string lease){
    while(!task.IsCompleted){await Task.WhenAny(task,Task.Delay(90));var r=guard();if(r!=null){
      try{await Quota347DirectEval(core,lease,"cancel");}catch{}Quota342ObserveFault(task);
      return new Obj{{"status","cancelled"},{"reason",r}};
    }}
    try{return await task;}catch{return new Obj{{"status","unrecognized"}};}
  }
  async Task<object> Quota347DirectRead(string account,string trigger,Quota344Binding b,bool priorOfficial=false){
    const string slot="refresh";
    bool automatic=trigger=="startup"||trigger=="bind",attempted=false;
    var source=new Uri(b.Source);string origin=source.GetLeftPart(UriPartial.Authority);
    if(origin!="https://muse.ai"&&!(test&&quota347&&fixture&&origin=="https://fixture.example"))return Quota343Reject(account,trigger,"not-usage","source-not-official",b);
    if(!test&&!Quota347HasVerified()&&(automatic||!priorOfficial))return Quota343Reject(account,trigger,"limit","limit",b);
    long last;if(quota342RefreshLast.TryGetValue(account,out last)&&Quota342Now()-last<30000)return Quota343Reject(account,trigger,"throttled","throttled",b);
    long version=openVersion;string selected=shown,lease=Guid.NewGuid().ToString("N"),phase="proof",responseClass="unknown";CoreWebView2 core=b.View.CoreWebView2;
    var d=Quota343BeginHealth(account,trigger,false);Quota345BoundEvidence(d,b);
    if(d!=null){d["readPath"]="direct-subscription";d["assetEvidence"]=Quota347AssetAnonymous(null);d["scanComplete"]=false;d["uniqueReference"]=false;d["requestAttempted"]=false;d["responseClass"]="unknown";d["directInvocation"]=false;d["entryVerified"]=false;}
    Func<string,string,object> stop=(status,reason)=>{
      if(d!=null){d["attempted"]=attempted;d["requestAttempted"]=attempted;d["directInvocation"]=attempted;d["entryVerified"]=false;d["responseClass"]=responseClass;}
      Quota343FinishHealth(d,phase,status,reason);return new{status,account,slot,phase,reason,attempted};
    };
    Func<string> guard=()=>Quota347DirectGuard(b,version,selected);
    Func<string,object> blocked=reason=>stop(reason=="login-visible"?"auth":reason=="busy"||reason=="awaiting-reply"?"busy":"cancelled",reason);
    quota342Reading=true;quota347Reading=true;quota347Cancelled=false;quota347ActiveDirectCore=core;quota347ActiveDirectLease=lease;
    Func<Task<object>> execute=async()=>{
      try{
        string failure=guard();if(failure!=null)return blocked(failure);
        failure=await Quota346Proof(b);if(failure!=null)return stop(Quota344StatusFor(failure),failure);
        failure=guard();if(failure!=null)return blocked(failure);
        Obj layout=await Quota345LayoutProbe(core);b.Layout=layout;Quota345BoundEvidence(d,b);
        failure=guard();if(failure!=null)return blocked(failure);
        if(layout==null||!true.Equals(layout["ready"])||!true.Equals(layout["viewport"]))return stop("waiting","proof-not-ready");
        if(true.Equals(layout["login"])||true.Equals(layout["challenge"]))return stop("auth","login-visible");
        phase="opening";Quota343Stage(d,account,phase);
        var scan=await Quota347WaitGuard(Quota347DirectEval(core,lease,"scan"),guard,core,lease);
        failure=guard();if(failure!=null)return blocked(failure);
        var asset=Quota347AssetAnonymous(scan);if(d!=null){d["assetEvidence"]=asset;d["scanComplete"]=asset["complete"];d["uniqueReference"]=asset["uniqueReference"];}
        if(Str(scan,"status")=="resource-changed")return stop("cancelled","resource-changed");
        if(!scan.ContainsKey("leaseReady")||!true.Equals(scan["leaseReady"])||!true.Equals(asset["complete"])||!true.Equals(asset["uniqueReference"]))return stop("not-usage","missing-control");
        // Re-prove same bound editor/current view after static resources, before
        // spending the single authorized browser request.
        failure=await Quota346Proof(b);if(failure!=null)return stop(Quota344StatusFor(failure),failure);
        failure=guard();if(failure!=null)return blocked(failure);
        // The exact complete resource set is checked immediately before reserving
        // any attempt, and the page checks it once more immediately before POST.
        var check=await Quota347WaitGuard(Quota347DirectEval(core,lease,"check"),guard,core,lease);
        failure=guard();if(failure!=null)return blocked(failure);
        if(Str(check,"status")!="ready")return stop("cancelled",Str(check,"status")=="resource-changed"?"resource-changed":"cancelled");
        string reservation=null;
        if(automatic){
          if(quota343AutoSeen.Contains(account)||(trigger=="startup"&&!Quota345StartupAvailable()))return stop("limit","limit");
          if(trigger=="startup"&&!Quota345ReserveStartup())return stop("limit","limit");
          quota343AutoSeen.Add(account);if(trigger=="startup")quota343StartupCount++;
        }else if(!Quota347ReserveManual(out reservation))return stop("limit","limit");
        // A later legacy/direct-bound actual or uncertain read must not leave
        // an older independent renewal permission alive for this same account.
        DirectQuota412Retire(account);
        quota342RefreshLast[account]=Quota342Now();attempted=true;phase="usage";
        if(d!=null){d["attempted"]=true;d["requestAttempted"]=true;d["directInvocation"]=true;}Quota343Stage(d,account,phase);
        if(test&&quota347&&fixture)await Quota347FixtureShiftBeforeExecute(b.View);
        var r=await Quota347WaitGuard(Quota347DirectEval(core,lease,"execute"),guard,core,lease);
        string cls=Str(r,"responseClass");
        if(Array.IndexOf(new[]{"unknown","cancelled","auth","throttled","http-error","unexpected-media","unknown-schema","rsc-success","network-error"},cls)>=0)responseClass=cls;
        if(r.ContainsKey("attempted")&&false.Equals(r["attempted"]))attempted=false;
        failure=guard();if(failure!=null)return blocked(failure);
        string status=Str(r,"status");
        if(status=="resource-changed"&&!attempted&&r.ContainsKey("attempted")&&false.Equals(r["attempted"])){
          // This specific reply comes from the matched page lease before fetch.
          // Releasing only this locally proven unsent reservation is safe; do
          // not release an auth/HTTP/timeout/cancellation or uncertain request.
          if(automatic){quota343AutoSeen.Remove(account);if(trigger=="startup"&&quota343StartupCount>0)quota343StartupCount--;}
          else Quota347ReleaseUnusedManual(reservation);
          // Keep the ordinary local cooldown even for a proven unsent attempt.
          return stop("cancelled","resource-changed");
        }
        if(status!="ok"){
          if(status=="resource-changed")return stop("cancelled","resource-changed");
          if(status=="auth")return stop("auth","auth");if(status=="throttled")return stop("throttled","throttled");
          if(status=="blocked")return stop("blocked","blocked-route");if(status=="cancelled"||status=="lease-lost")return stop("cancelled","cancelled");
          if(status=="timeout")return stop("timeout","timeout");return stop("unrecognized","unrecognized-fields");
        }
        if(!attempted||responseClass!="rsc-success")return stop("unrecognized","unrecognized-fields");
        failure=await Quota346Proof(b);if(failure!=null)return stop(Quota344StatusFor(failure),failure);
        failure=guard();if(failure!=null)return blocked(failure);
        var verified=js.DeserializeObject(js.Serialize(Quota342Result(r,account,slot))) as Obj;
        if(verified==null||Str(verified,"status")!="ok")return stop("unrecognized","unrecognized-fields");
        verified["source"]="official-subscription";verified["attempted"]=true;
        phase="read";if(d!=null){d["attempted"]=true;d["requestAttempted"]=true;d["directInvocation"]=true;d["entryVerified"]=true;d["responseClass"]="rsc-success";verified["ordinal"]=d["ordinal"];}
        Quota343FinishHealth(d,phase,"ok","validated",Str(verified,"kind"));return verified;
      }catch{var changed=guard();return changed!=null?blocked(changed):stop("unrecognized","reader-error");}
    };
    try{
      var answer=await execute();string released="lease-lost";
      try{if(!b.View.IsDisposed&&core.Source==b.Source)released=Str(await Quota347DirectEval(core,lease,"release"),"status");}catch{}
      var verified=answer as Obj;if(verified!=null&&Str(verified,"status")=="ok"){
        var changed=guard();if(changed!=null)return blocked(changed);
        if(released!="released")return stop("cancelled","cancelled");
      }return answer;
    }finally{quota347ActiveDirectCore=null;quota347ActiveDirectLease=null;quota347Reading=false;quota347Cancelled=false;quota342Reading=false;}
  }
}
