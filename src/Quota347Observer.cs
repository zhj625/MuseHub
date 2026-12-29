using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  bool Quota347Mode {get{return !test||quota347;}}
  bool quota347Reading=false,quota347Cancelled=false;
  string quota347PendingOpenSlot="",quota347ShownAt="";
  long quota347OpenAt;
  bool quota347ShowTransition=false,quota347TransitionUsed=false;
  sealed class Quota347Evidence {
    public Obj Anonymous;public string Fingerprint;
  }
  Obj Quota347AssetAnonymous(Obj raw){
    var a=new Obj();string reason=raw==null?"unknown":Str(raw,"status");
    if(Array.IndexOf(new[]{"unique-reference","reference-unverified","resource-incomplete","wrong-origin","unknown"},reason)<0)reason="unknown";
    a["status"]=reason;
    foreach(string k in new[]{"eligibleCount","checked"}){int n;a[k]=raw!=null&&Int32.TryParse(Str(raw,k),out n)?Math.Max(0,Math.Min(257,n)):0;}
    foreach(string k in new[]{"truncated","complete","uniqueReference"})a[k]=raw!=null&&raw.ContainsKey(k)&&true.Equals(raw[k]);
    return a;
  }
  async Task<Quota347Evidence> Quota347Scan(CoreWebView2 view){
    Obj payload=null;try{
      string script=Asset("quota347-scan.js");if(String.IsNullOrEmpty(script))return new Quota347Evidence{Anonymous=Quota347AssetAnonymous(null)};
      if(test&&quota347&&fixture)script=script.Replace("/*quota347-fixture*/false","/*quota347-fixture*/true");
      // Only our exact public static scanner. No credential, private request,
      // full response, runtime injection of website modules, or action invocation.
      var task=view.CallDevToolsProtocolMethodAsync("Runtime.evaluate",js.Serialize(new{expression=script,awaitPromise=true,returnByValue=true,userGesture=false,silent=true,allowUnsafeEvalBlockedByCSP=false}));
      if(await Task.WhenAny(task,Task.Delay(9000))!=task){Quota342ObserveFault(task);return new Quota347Evidence{Anonymous=Quota347AssetAnonymous(null)};}
      var response=js.DeserializeObject(await task) as Obj;var r=response!=null&&response.ContainsKey("result")?response["result"] as Obj:null;
      payload=r!=null&&r.ContainsKey("value")?r["value"] as Obj:null;
    }catch{}
    var anonymous=Quota347AssetAnonymous(payload);
    string digest=payload==null?"":Str(payload,"fingerprint");
    if(!true.Equals(anonymous["complete"])||!true.Equals(anonymous["uniqueReference"])||!System.Text.RegularExpressions.Regex.IsMatch(digest,"^[a-f0-9]{64}$"))digest=null;
    if(payload!=null)payload.Remove("fingerprint");
    return new Quota347Evidence{Anonymous=anonymous,Fingerprint=digest};
  }
  static string Quota347Fingerprint(string value){
    if(String.IsNullOrEmpty(value)||!System.Text.RegularExpressions.Regex.IsMatch(value,"^[a-f0-9]{40,64}$"))return null;
    using(var sha=SHA256.Create())return BitConverter.ToString(sha.ComputeHash(Encoding.UTF8.GetBytes(value))).Replace("-","").ToLowerInvariant();
  }
  string Quota347Guard(Quota344Binding binding){
    if(quota347Cancelled)return "cancelled";
    var reason=Quota344Check(binding);if(reason!=null)return reason;
    // Permit only the explicit host's one normal open of this exact slot while
    // waiting. Any other generation, close, account or chat operation revokes.
    if(openVersion!=quota347OpenAt){
      if(quota347TransitionUsed||openVersion!=quota347OpenAt+1||quota347PendingOpenSlot!=binding.Slot||(shown!=""&&shown!=binding.Slot))return "user-active";
      quota347TransitionUsed=true;quota347ShowTransition=true;quota347OpenAt=openVersion;
    }
    if(shown!=quota347ShownAt){
      if(!quota347ShowTransition||shown!=binding.Slot)return "user-active";
      quota347ShownAt=shown;quota347ShowTransition=false;
    }
    if(shown!=""&&shown!=binding.Slot)return "user-active";
    return null;
  }
  async Task<Obj> Quota347VisibleRead(CoreWebView2 view){
    try{
      var task=view.ExecuteScriptAsync(Asset("quota342-page.js"));
      if(await Task.WhenAny(task,Task.Delay(1800))!=task){Quota342ObserveFault(task);return new Obj{{"status","waiting"}};}
      return js.DeserializeObject(await task) as Obj??new Obj{{"status","unrecognized"}};
    }catch{return new Obj{{"status","unrecognized"}};}
  }
  async Task<object> Quota347ObserveAndRead(string account,string trigger,Quota344Binding b){
    const string slot="refresh";
    bool automatic=trigger=="bind"||trigger=="startup",attempted=false,armed=false,usageSeen=false,lateScan=false,denied=false,failed=false;
    int matched=0;long matchedAt=0;string fingerprint=null;CoreWebView2 w=b.View.CoreWebView2;
    var d=Quota343BeginHealth(account,trigger,false);Quota345BoundEvidence(d,b);
    if(d!=null){d["readPath"]="observed-settings";d["observerArmed"]=false;d["normalUsageSeen"]=false;d["assetEvidence"]=Quota347AssetAnonymous(null);d["normalActionMatched"]=false;d["entryVerified"]=false;d["directInvocation"]=false;d["matchedCount"]=0;d["lateScan"]=false;}
    string phase="proof";bool normalMatch=false;
    Func<string,string,object> stop=(status,reason)=>{
      if(d!=null){d["attempted"]=attempted;d["observerArmed"]=armed;d["normalUsageSeen"]=usageSeen;d["normalActionMatched"]=normalMatch;d["matchedCount"]=Math.Min(2,matched);d["lateScan"]=lateScan;}
      Quota343FinishHealth(d,phase,status,reason);return new{status,account,slot,phase,reason,attempted};
    };
    var originalDocument=new Uri(b.Source);string origin=originalDocument.GetLeftPart(UriPartial.Authority);
    // Next's ordinary action may POST to the exact existing page route rather
    // than the homepage. Compare only original document (excluding fragment)
    // or documented root, never a changed route/query. URL remains in memory.
    string originalActionRoute=originalDocument.GetLeftPart(UriPartial.Path)+originalDocument.Query;
    EventHandler<CoreWebView2WebResourceResponseReceivedEventArgs> observer=(s,e)=>{
      if(!armed||fingerprint==null||matched>=2)return;
      try{
        // No request body, header enumeration, Cookie/Authorization/token or
        // response content. Compare only the exact ordinary same-origin action.
        if(e.Request.Method!="POST"||(e.Request.Uri!=originalActionRoute&&e.Request.Uri!=origin+"/")||Quota347Guard(b)!=null)return;
        if(!e.Request.Headers.Contains("Next-Action"))return;
        string actual=Quota347Fingerprint(e.Request.Headers.GetHeader("Next-Action"));
        if(actual==null||actual!=fingerprint)return;
        matched=Math.Min(2,matched+1);matchedAt=Quota342Now();
        int status=e.Response.StatusCode;if(status==401||status==403){denied=true;return;}
        if(status<200||status>299){failed=true;return;}
        string contentType=e.Response.Headers.Contains("Content-Type")?e.Response.Headers.GetHeader("Content-Type"):"";
        if(!contentType.StartsWith("text/x-component",StringComparison.OrdinalIgnoreCase))failed=true;
      }catch{failed=true;}
    };
    quota347OpenAt=openVersion;quota347ShownAt=shown;quota347TransitionUsed=false;quota347ShowTransition=false;
    quota342Reading=true;quota347Reading=true;quota347Cancelled=false;
    try{
      string changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      changed=await Quota346Proof(b);if(changed!=null)return stop(Quota344StatusFor(changed),changed);
      changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      var layout=await Quota345LayoutProbe(w);b.Layout=layout;Quota345BoundEvidence(d,b);
      if(layout==null||!true.Equals(layout["ready"])||!true.Equals(layout["viewport"]))return stop("waiting","proof-not-ready");
      if(true.Equals(layout["login"])||true.Equals(layout["challenge"]))return stop("auth","login-visible");
      changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      if(automatic){
        if(quota343AutoSeen.Contains(account)||(trigger=="startup"&&!Quota345StartupAvailable()))return stop("limit","limit");
        if(trigger=="startup"&&!Quota345ReserveStartup())return stop("limit","limit");
        quota343AutoSeen.Add(account);if(trigger=="startup")quota343StartupCount++;
      }
      attempted=true;quota342RefreshLast[account]=Quota342Now();
      phase="opening";Quota343Stage(d,account,phase);
      var publicEvidence=await Quota347Scan(w);fingerprint=publicEvidence.Fingerprint;
      changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      if(d!=null){d["assetEvidence"]=publicEvidence.Anonymous;d["attempted"]=true;}
      if(fingerprint!=null){w.WebResourceResponseReceived+=observer;armed=true;}
      phase="await-settings";if(d!=null)d["observerArmed"]=armed;Quota343Stage(d,account,phase);
      long deadline=Quota342Now()+(test&&quota347?3200:30000);Obj visible=null;
      while(Quota342Now()<deadline){
        changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
        if(denied)return stop("auth","auth");if(failed)return stop("unrecognized","reader-error");
        visible=await Quota347VisibleRead(w);changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
        if(Str(visible,"status")=="auth")return stop("auth","login-visible");
        if(Str(visible,"status")=="ok"){usageSeen=true;break;}
        await Task.Delay(170);
      }
      if(!usageSeen)return stop("not-usage","missing-control");
      var usageLayout=await Quota345LayoutProbe(w);changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      if(usageLayout==null||true.Equals(usageLayout["login"])||true.Equals(usageLayout["challenge"]))return stop("auth","login-visible");
      if(fingerprint==null){
        // Normal Usage is already visible. One bounded refresh of public lazy assets.
        // Never recreate the action or claim we observed an earlier unknown request.
        lateScan=true;var late=await Quota347Scan(w);if(d!=null)d["assetEvidence"]=late.Anonymous;
        changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      }else{
        // Give the browser's already-running normal response callback a short opportunity;
        // no new requests or UI actions are initiated.
        if(matched==0){await Task.Delay(250);changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);}
        normalMatch=matched==1&&!denied&&!failed&&Quota342Now()-matchedAt<=5000&&Convert.ToInt32(usageLayout["settingsDialog"])==1&&Convert.ToInt32(usageLayout["usageLabel"])>0;
      }
      if(denied)return stop("auth","auth");if(failed)return stop("unrecognized","reader-error");
      changed=await Quota346Proof(b);if(changed!=null)return stop(Quota344StatusFor(changed),changed);
      changed=Quota347Guard(b);if(changed!=null)return stop("cancelled",changed);
      // The only currently proven way to access the VALUE is the original visible
      // official Usage projection. Correlation alone does NOT prove a public
      // direct read entry, nor allow the creation or replay of a server action.
      var verified=js.DeserializeObject(js.Serialize(Quota342Result(visible,account,slot))) as Obj;
      if(verified==null||Str(verified,"status")!="ok")return stop("unrecognized","unrecognized-fields");
      phase="read";if(d!=null){d["attempted"]=attempted;d["observerArmed"]=armed;d["normalUsageSeen"]=usageSeen;d["normalActionMatched"]=normalMatch;d["matchedCount"]=Math.Min(2,matched);d["lateScan"]=lateScan;}
      Quota343FinishHealth(d,phase,"ok","validated",Str(verified,"kind"));if(d!=null)verified["ordinal"]=d["ordinal"];verified["attempted"]=true;return verified;
    }catch{return stop("unrecognized","reader-error");}
    finally{
      armed=false;fingerprint=null;try{w.WebResourceResponseReceived-=observer;}catch{}
      quota347Reading=false;quota347Cancelled=false;quota342Reading=false;
    }
  }
}
