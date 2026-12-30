using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  // New side-chat identity is process-local, never persisted as an official URL.
  // The normal account/main/group routes retain their existing binding rules.
  sealed class Private403Binding {
    public string Id,Account,Token,Source,PendingSource,FirstTurn;
    public WebView2 View;
    public LoginState Visit;
    public int Step;
    public ulong Nav;
    public bool Attempted,Allocated,Invalid,Allocating;
  }
  readonly Dictionary<string,Private403Binding> private403Bindings=new Dictionary<string,Private403Binding>();
  bool Private403NewRoute(string url){
    Uri u;return Uri.TryCreate(url,UriKind.Absolute,out u)&&IsChat(url)&&u.AbsolutePath=="/thread/new"&&u.Query==""&&u.Fragment=="";
  }
  bool Private403IdRoute(string url){
    Uri u;return Uri.TryCreate(url,UriKind.Absolute,out u)&&IsChat(url)&&u.Query==""&&u.Fragment==""&&
      Regex.IsMatch(u.AbsolutePath,@"\A/thread/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\z",RegexOptions.IgnoreCase|RegexOptions.CultureInvariant);
  }
  bool Private403SameIdentity(string a,string b){
    Uri x,y;return Private403IdRoute(a)&&Private403IdRoute(b)&&Uri.TryCreate(a,UriKind.Absolute,out x)&&Uri.TryCreate(b,UriKind.Absolute,out y)&&
      String.Equals(x.AbsolutePath,y.AbsolutePath,StringComparison.OrdinalIgnoreCase);
  }
  bool Private403SameOrigin(string a,string b){
    Uri x,y;return Uri.TryCreate(a,UriKind.Absolute,out x)&&Uri.TryCreate(b,UriKind.Absolute,out y)&&
      x.GetLeftPart(UriPartial.Authority)==y.GetLeftPart(UriPartial.Authority);
  }
  bool Private403NativeCurrent(Private403Binding b){
    WebView2 v;LoginState st;string account,token;
    if(b==null||b.Invalid||!private403Bindings.ContainsKey(b.Id)||private403Bindings[b.Id]!=b||!Private3415IsSide(b.Id)||
       !tabs.TryGetValue(b.Id,out v)||v!=b.View||v.IsDisposed||v.CoreWebView2==null||!owners.TryGetValue(b.Id,out account)||account!=b.Account||
       !visits.TryGetValue(b.Id,out st)||st!=b.Visit||!Current(st)||st.Step!=b.Step||st.Latest!=b.Nav||
       !st.ValidDocument||!st.Completed||st.Initial||st.Area!="editor"||loading.Contains(b.Id)||
       !tokens.TryGetValue(b.Id,out token)||token!=b.Token)return false;
    var core=v.CoreWebView2;
    if(core.Profile==null||core.Profile.ProfileName!="Muse_"+b.Account||core.Profile.IsInPrivateModeEnabled||core.Environment==null||env==null||core.Environment.UserDataFolder!=env.UserDataFolder)return false;
    string source=core.Source;
    if(!Private403SameOrigin(b.Source,source))return false;
    if(b.Allocated)return Private403IdRoute(source)&&source==b.Source;
    if(Private403NewRoute(source))return source==b.Source&&String.IsNullOrEmpty(b.PendingSource);
    return b.Attempted&&Private403IdRoute(source)&&source==b.PendingSource;
  }
  void Private403Invalidate(string id){
    Private403Binding b;if(private403Bindings.TryGetValue(id,out b))b.Invalid=true;
  }
  void Private403ObserveSource(string id){
    Private403Binding b;
    if(!private403Bindings.TryGetValue(id,out b)||b.Invalid)return;
    if(!tabs.ContainsKey(id)||tabs[id]!=b.View||b.View.CoreWebView2==null){b.Invalid=true;InvalidateBinding(id);return;}
    string source=b.View.CoreWebView2.Source;
    if(source==b.Source&&String.IsNullOrEmpty(b.PendingSource))return;
    if(!b.Allocated&&b.Attempted&&Private403IdRoute(source)&&Private403SameOrigin(b.Source,source)&&
       (String.IsNullOrEmpty(b.PendingSource)||b.PendingSource==source)){b.PendingSource=source;return;}
    b.Invalid=true;InvalidateBinding(id);
  }
  void Private403Remember(Private3415Run r,string token){
    if(!Private403NewRoute(r.ReadySource))throw new Exception("独立新侧聊页面未确认。");
    private403Bindings[r.Id]=new Private403Binding{Id=r.Id,Account=r.Account,Token=token,View=r.View,Visit=r.Visit,
      Step=r.ReadyStep,Nav=r.ReadyNav,Source=r.ReadySource};
  }
  bool Private403UniqueIdentity(Private403Binding b,string source){
    if(!Private403IdRoute(source))return false;
    foreach(string other in new List<string>(tokens.Keys)){
      if(other==b.Id||!tabs.ContainsKey(other)||!owners.ContainsKey(other)||owners[other]!=b.Account)continue;
      var v=tabs[other];
      if(v==b.View||v.IsDisposed||v.CoreWebView2==null||Private403SameIdentity(v.CoreWebView2.Source,source))return false;
    }
    return true;
  }
  async Task<bool> Private403PeerProof(string id,string token){
    Private403Binding b;
    if(!private403Bindings.TryGetValue(id,out b)||b.Token!=token||b.Attempted||b.Allocated||!Private403NativeCurrent(b))return false;
    var proof=await PageAction(id,"private403SidePeer",new{token=token});
    return Private403NativeCurrent(b)&&!b.Attempted&&!b.Allocated&&proof.ContainsKey("ok")&&true.Equals(proof["ok"]);
  }
  async Task Private403FirstProof(Private403Binding b,string op,string code,string prompt){
    if(!Private403NativeCurrent(b)||b.Attempted||b.Allocated||!Private403NewRoute(b.View.CoreWebView2.Source))throw new Exception("新侧聊状态已变化，请手动核对，不会自动重发。");
    var proof=await PageAction(b.Id,"private403SideProof",new{token=b.Token,phase=op,code=code,prompt=prompt});
    if(!Private403NativeCurrent(b)||b.Attempted||!proof.ContainsKey("ok")||!true.Equals(proof["ok"])||
       !proof.ContainsKey("sideNew")||!true.Equals(proof["sideNew"]))throw new Exception("未确认空白独立侧聊，已停止发送。");
  }
  async Task<Obj> Private403Acknowledge(Private403Binding b,string code){
    if(!Private403NativeCurrent(b)||!b.Attempted||b.FirstTurn!=code)return new Obj{{"cleared",false}};
    // This acknowledgement proves the witnessed outgoing row only. It neither
    // clears the editor nor waits for an assistant reply or allocates a URL.
    var proof=await PageAction(b.Id,"private403SideAck",new{token=b.Token,code=code});
    bool ok=Private403NativeCurrent(b)&&proof.ContainsKey("cleared")&&true.Equals(proof["cleared"]);
    return new Obj{{"cleared",ok}};
  }
  // Called only for an actual user-originated dispatch already recorded by Relay.
  // A valid SPA allocation is adopted once, after matching outbound and reply
  // proof and independently rejecting a duplicate bound peer. No full-document
  // token resurrection, automatic creation, or retry of an uncertain send.
  async Task<Obj> Private403ReadAllocated(Private403Binding b,string code){
    if(!Private403NativeCurrent(b)||!b.Allocated&&(!b.Attempted||b.FirstTurn!=code))throw new Exception("新侧聊身份尚未确认，请手动核对本次发送；不会自动重发。");
    if(b.Allocated){var already=await PageAction(b.Id,"read",new{token=b.Token,code=code});if(!Private403NativeCurrent(b))throw new Exception("侧聊页面已经变化，请手动核对回复。");return already;}
    string source=b.View.CoreWebView2.Source;
    if(Private403NewRoute(source))return new Obj{{"waiting",true}};
    if(!Private403IdRoute(source)||source!=b.PendingSource||!Private403UniqueIdentity(b,source))throw new Exception("新侧聊地址发生冲突，请手动核对本次发送。");
    if(b.Allocating)return new Obj{{"waiting",true}};
    b.Allocating=true;
    try{
    var proof=await PageAction(b.Id,"private403SideAllocation",new{token=b.Token,code=code,phase="proof"});
    if(!Private403NativeCurrent(b)||b.View.CoreWebView2.Source!=source||!Private403UniqueIdentity(b,source))throw new Exception("新侧聊确认时发生变化，请手动核对本次发送。");
    if(Str(proof,"status")=="waiting")return new Obj{{"waiting",true}};
    if(Str(proof,"status")!="ready"||!proof.ContainsKey("hasServerIdentity")||!true.Equals(proof["hasServerIdentity"]))throw new Exception("新侧聊身份未确认，请手动核对本次发送。");
    var committed=await PageAction(b.Id,"private403SideAllocation",new{token=b.Token,code=code,phase="commit"});
    if(Str(committed,"status")!="ready"||!committed.ContainsKey("hasServerIdentity")||!true.Equals(committed["hasServerIdentity"])||!Private403NativeCurrent(b)||b.View.CoreWebView2.Source!=source||!Private403UniqueIdentity(b,source))throw new Exception("新侧聊接入确认失败，请手动核对本次发送。");
    b.Allocated=true;b.Source=source;b.PendingSource=null;
    Emit(new{@event="privateSideAllocated",id=b.Id,hasServerIdentity=true});
    var result=await PageAction(b.Id,"read",new{token=b.Token,code=code});
    if(!Private403NativeCurrent(b))throw new Exception("新侧聊页面已变化，请手动核对回复。");
    return result;
    }finally{b.Allocating=false;}
  }
}
