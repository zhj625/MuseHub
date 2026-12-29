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
    if(!test||!quota342||!fixture)throw new Exception("该入口只用于隔离测试。");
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
    return fixture&&test&&quota342?u.Host=="fixture.example":u.Host=="muse.ai"||u.Host=="www.muse.ai"||u.Host=="app.muse.ai";
  }
  bool Quota342NavigationAllowed(string link){
    if(!Quota342Allowed(link))return false;
    var u=new Uri(link);string path=u.AbsolutePath,query=u.Query,fragment=u.Fragment;
    if(test&&quota342&&fixture&&path=="/quota342-navigation.html")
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
  bool Quota342ReaderReady(Form popup,WebView2 view,string account){
    return !IsDisposed&&!active&&popup!=null&&!popup.IsDisposed&&popup.Visible&&quota342Reader==popup&&view!=null&&!view.IsDisposed&&view.Visible&&view.CoreWebView2!=null&&view.CoreWebView2.Profile.ProfileName=="Muse_"+account;
  }
  async Task<object> Quota342Refresh(Obj a){
    var account=Key(a);return await Quota342RefreshPage(account,"used");
  }
  async Task<object> Quota342RefreshFixture(Obj a){
    if(!test||!quota342||!fixture)throw new Exception("该入口只用于隔离测试。");
    var account=Key(a);string which=Str(a,"case");
    if(!System.Text.RegularExpressions.Regex.IsMatch(which,"^(used|remaining|auth|ambiguous|unrecognized|no-menu|blocked|direct|direct-no-tab|usage-missing|usage-title|usage-ambiguous|usage-hidden|usage-subtitle|usage-unsafe|usage-payment|usage-link|settings-link|settings-trailing|settings-hash|settings-rolehash|settings-evil|settings-manage|settings-account-management|settings-billing|settings-purchase|settings-unknown-query|settings-unknown-hash|settings-target|settings-subtitle|settings-submit|settings-meta|settings-dupe|settings-host-billing|settings-host-purchase|settings-form|settings-formaction|settings-button-target|settings-namespace|menu-submit|menu-form|menu-formaction|menu-target|menu-route|menu-subtitle|menu-namespace)$"))throw new Exception("隔离参数无效。");
    quota342RefreshLast.Remove(account);
    return await Quota342RefreshPage(account,which);
  }
  Task<object> Quota342Cancel(Obj a){
    if(quota342Reader!=null&&!quota342Reader.IsDisposed)quota342Reader.Close();
    return Task.FromResult<object>(true);
  }
  void Quota342ObserveFault(Task task){task.ContinueWith(t=>{var ignored=t.Exception;},TaskContinuationOptions.OnlyOnFaulted);}
  async Task<object> Quota342RefreshPage(string account,string scene){
    const string slot="refresh";
    long now=Quota342Now(),last;
    if(quota342Reading||active||(quota342RefreshLast.TryGetValue(account,out last)&&now-last<30000))return Quota342Status("throttled",account,slot);
    if(test&&!(quota342&&fixture))return Quota342Status("not-visible",account,slot);
    quota342Reading=true;quota342RefreshLast[account]=now;
    Form popup=null;WebView2 view=null;
    try{
      popup=new Form{Icon=this.Icon,Text="MuseHub · 正在只读读取官网用量（关闭可取消）",Width=740,Height=680,StartPosition=FormStartPosition.CenterParent,ShowInTaskbar=false};
      quota342Reader=popup;
      view=new WebView2{Dock=DockStyle.Fill,TabStop=false};
      var header=new Panel{Dock=DockStyle.Top,Height=40,BackColor=Color.FromArgb(247,249,255)};
      var label=new Label{Text="仅查看本账号用量；不会操作聊天、登录或购买。",Dock=DockStyle.Fill,TextAlign=ContentAlignment.MiddleLeft};
      var cancel=new Button{Text="取消读取",Dock=DockStyle.Right,Width=90};cancel.Click+=(s,e)=>popup.Close();
      header.Controls.Add(label);header.Controls.Add(cancel);popup.Controls.Add(view);popup.Controls.Add(header);
      popup.Show(this);
      var options=env.CreateCoreWebView2ControllerOptions();options.ProfileName="Muse_"+account;
      var init=view.EnsureCoreWebView2Async(env,options);
      if(await Task.WhenAny(init,Task.Delay(8000))!=init){Quota342ObserveFault(init);return Quota342Status("timeout",account,slot);}
      await init;
      if(!Quota342ReaderReady(popup,view,account))return Quota342Status("cancelled",account,slot);
      var w=view.CoreWebView2;
      LockBrowser(w);
      // Navigation is the public homepage and normal same-origin visible settings controls only.
      // Other hosts, popups, permissions, downloads, authentication flows and payments are not followed.
      bool blocked=false,navigating=true,failed=false;long nav=0;
      w.NewWindowRequested+=(s,e)=>{e.Handled=true;blocked=true;};
      w.NavigationStarting+=(s,e)=>{
        nav++;navigating=true;
        if(!Quota342NavigationAllowed(e.Uri)){e.Cancel=true;blocked=true;return;}
      };
      w.NavigationCompleted+=(s,e)=>{navigating=false;if(!e.IsSuccess&&!blocked)failed=true;};
      w.SourceChanged+=(s,e)=>{if(w.Source!="about:blank"&&!Quota342NavigationAllowed(w.Source))blocked=true;};
      if(test&&quota342&&fixture){
        w.SetVirtualHostNameToFolderMapping("fixture.example",Path.Combine(root,"tests"),CoreWebView2HostResourceAccessKind.DenyCors);
        w.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        w.WebResourceRequested+=(s,e)=>{if(!Quota342Allowed(e.Request.Uri))e.Response=env.CreateWebResourceResponse(new MemoryStream(new byte[0]),403,"Forbidden","Content-Type: text/plain");};
      }
      // The visible reader has a Cancel control; prevent user input to the transient website while automatic steps run.
      view.Enabled=false;
      string entry=test&&quota342&&fixture?"https://fixture.example/quota342-navigation.html?case="+scene:"https://muse.ai/";
      w.Navigate(entry);
      string script=Asset("quota342-page.js"),phase="menu";
      long deadline=Quota342Now()+(test&&quota342?3500:20000);
      while(Quota342Now()<deadline){
        await Task.Delay(250);
        if(!Quota342ReaderReady(popup,view,account))return Quota342Status("cancelled",account,slot);
        if(blocked)return Quota342Status("auth",account,slot);
        if(failed)return Quota342Status("unrecognized",account,slot);
        if(navigating||w.Source=="about:blank")continue;
        if(!Quota342NavigationAllowed(w.Source))return Quota342Status("auth",account,slot);
        string before=w.Source;long navBefore=nav;
        var evaluate=w.ExecuteScriptAsync(script.Replace("/*quota342-phase*/'read'","/*quota342-phase*/'"+phase+"'"));
        if(await Task.WhenAny(evaluate,Task.Delay(2000))!=evaluate){Quota342ObserveFault(evaluate);return Quota342Status("timeout",account,slot);}
        string raw=await evaluate;
        if(!Quota342ReaderReady(popup,view,account))return Quota342Status("cancelled",account,slot);
        if(blocked)return Quota342Status("auth",account,slot);
        var parsed=js.DeserializeObject(raw) as Obj;
        if(parsed==null)continue;
        string status=Str(parsed,"status");
        if(status=="auth"||status=="ambiguous-nav")return Quota342Status(status,account,slot);
        if(status=="clicked-menu"&&phase=="menu"){phase="settings";continue;}
        if(status=="clicked-settings"&&(phase=="menu"||phase=="settings")){phase="usage";continue;}
        if(status=="clicked-usage"&&(phase=="menu"||phase=="settings"||phase=="usage")){phase="read";continue;}
        if(status=="ok"){
          if(!Quota342NavigationAllowed(w.Source))return Quota342Status("auth",account,slot);
          if(before!=w.Source||navBefore!=nav)continue;
          return Quota342Result(parsed,account,slot);
        }
        // No repeated clicks or custom paths. A changed layout or absent control times out.
      }
      return Quota342Status("not-usage",account,slot);
    }catch{return Quota342Status(popup!=null&&popup.IsDisposed?"cancelled":"unrecognized",account,slot);}
    finally{
      try{if(popup!=null&&!popup.IsDisposed){popup.Close();popup.Dispose();}else if(view!=null&&!view.IsDisposed)view.Dispose();}catch{}
      quota342Reader=null;quota342Reading=false;
    }
  }
  async Task<object> Quota342ExistingFixture(Obj a){
    if(!test||!quota342||!fixture)throw new Exception("该入口只用于隔离测试。");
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
    return new{status="ok",account=account,slot=slot,at=Quota342Now(),kind=kind,value=value,period=period,resetAt=resetAt,extraTokens=extraTokens};
  }
  static double? Quota342Number(Obj o,string k){
    object v;if(!o.TryGetValue(k,out v)||v==null)return null;
    if(!(v is int||v is long||v is double||v is decimal||v is float))throw new ArgumentException();
    double n=Convert.ToDouble(v);if(Double.IsNaN(n)||Double.IsInfinity(n))throw new ArgumentException();return n;
  }
}
