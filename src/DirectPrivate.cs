using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  // Direct official browsing is NOT an attached, relay-enabled or group slot.
  // It uses the account's existing browser profile, but owns a separate controller.
  // Never install bridge scripts, observe chat text, bind, send, or export credentials.
  readonly Panel directPrivateArea=new Panel{Dock=DockStyle.None,Visible=false,BackColor=Color.White,TabStop=false};
  sealed class DirectPrivateSlot {
    public WebView2 View;
    public Task Init;
    public bool Ready;
    public bool PaneLayoutDocumentReady,PaneLayoutInstalled,PaneLayoutInstalling;
    public long PaneLayoutEpoch;
    public int Navigations;
    public readonly List<Form> Popups=new List<Form>();
  }
  readonly Dictionary<string,DirectPrivateSlot> directPrivateViews=new Dictionary<string,DirectPrivateSlot>(StringComparer.Ordinal);
  string directPrivateSelected="";
  long directPrivateGeneration;
  Rectangle directPrivateBounds=Rectangle.Empty;
  bool official410 {get{return test&&(refactorMode=="--official410"||refactorMode=="--official411"||refactorMode=="--official412");}}
  const string Direct410FixtureUrl="https://fixture.example/official410.html";

  bool DirectPrivateCurrent(string id,DirectPrivateSlot slot){
    DirectPrivateSlot current;
    return !IsDisposed&&!Disposing&&directPrivateViews.TryGetValue(id,out current)&&current==slot&&!slot.View.IsDisposed;
  }
  static double DirectPrivateNumber(Obj a,string key){
    object raw;
    if(!a.TryGetValue(key,out raw)||raw==null||raw is string||raw is bool)throw new Exception("网页显示区域无效。");
    double value=Convert.ToDouble(raw,System.Globalization.CultureInfo.InvariantCulture);
    if(Double.IsNaN(value)||Double.IsInfinity(value))throw new Exception("网页显示区域无效。");
    return value;
  }
  Rectangle DirectPrivateRect(Obj a){
    double x=DirectPrivateNumber(a,"x"),y=DirectPrivateNumber(a,"y"),w=DirectPrivateNumber(a,"w"),h=DirectPrivateNumber(a,"h");
    double vw=DirectPrivateNumber(a,"viewportW"),vh=DirectPrivateNumber(a,"viewportH");
    if(vw<1||vh<1||vw>32768||vh>32768||x<0||y<0||w<1||h<1||x+w>vw+1||y+h>vh+1)
      throw new Exception("网页显示区域超出窗口。");
    // Desktop shell and native controls may differ by Windows DPI. Convert each
    // CSS axis against the actual desk client area and clamp the final rectangle.
    double sx=desk.ClientSize.Width/vw,sy=desk.ClientSize.Height/vh;
    if(sx<.4||sx>4||sy<.4||sy>4)throw new Exception("网页显示比例无效。");
    Point origin=PointToClient(desk.PointToScreen(Point.Empty));
    int left=origin.X+(int)Math.Round(x*sx),top=origin.Y+(int)Math.Round(y*sy);
    int right=origin.X+(int)Math.Round(Math.Min(vw,x+w)*sx),bottom=origin.Y+(int)Math.Round(Math.Min(vh,y+h)*sy);
    var result=Rectangle.Intersect(ClientRectangle,Rectangle.FromLTRB(left,top,right,bottom));
    if(result.Width<1||result.Height<1)throw new Exception("网页显示区域为空。");
    return result;
  }
  void DirectPrivateConceal(){
    directPrivateArea.Visible=false;
    foreach(var item in directPrivateViews.Values)if(!item.View.IsDisposed)item.View.Visible=false;
  }
  void DirectPrivateHide(){
    directPrivateGeneration++;
    directPrivateSelected="";
    directPrivateBounds=Rectangle.Empty;
    DirectPrivateConceal();
  }
  void DirectRelease(string id){
    DirectQuota411Invalidate(id);DirectQuota412Retire(id);
    if(directPrivateSelected==id)DirectPrivateHide();
    DirectPrivateSlot slot;
    if(!directPrivateViews.TryGetValue(id,out slot))return;
    directPrivateViews.Remove(id);
    // No profile deletion, clearing storage, navigation or binding invalidation.
    foreach(var popup in new List<Form>(slot.Popups))try{popup.Close();}catch{}
    try{slot.View.Dispose();}catch{}
  }
  void DirectReleaseAll(){
    DirectQuota411Invalidate("");DirectQuota412Retire("");
    DirectPrivateHide();
    foreach(string id in new List<string>(directPrivateViews.Keys))DirectRelease(id);
  }
  bool DirectPrivatePaint(string id){
    DirectPrivateSlot slot;
    if(directPrivateSelected!=id||pane.Visible||directPrivateBounds.IsEmpty||
       !directPrivateViews.TryGetValue(id,out slot)||!slot.Ready||slot.View.IsDisposed)return false;
    foreach(var item in directPrivateViews)if(item.Key!=id&&!item.Value.View.IsDisposed)item.Value.View.Visible=false;
    directPrivateArea.Bounds=directPrivateBounds;
    slot.View.Visible=true;
    slot.View.BringToFront();
    directPrivateArea.Visible=true;
    directPrivateArea.BringToFront();
    DirectPrivatePaneLayout(id,slot);
    return true;
  }
  bool DirectPrivateActive(string id,DirectPrivateSlot slot){
    return DirectPrivateCurrent(id,slot)&&directPrivateSelected==id&&directPrivateArea.Visible&&slot.View.Visible&&!pane.Visible;
  }
  async void DirectPrivatePaneLayout(string id,DirectPrivateSlot slot){
    // Local presentation only, in the visible authenticated direct document.
    // No bridge, website actions, content, API or output; never relay/auth views.
    if((test&&!official410)||!slot.PaneLayoutDocumentReady||slot.PaneLayoutInstalled||slot.PaneLayoutInstalling||!DirectPrivateActive(id,slot))return;
    var w=slot.View.CoreWebView2;
    if(w==null||!IsChat(w.Source)||(test&&!Direct410FixturePage(w)))return;
    long epoch=slot.PaneLayoutEpoch;
    slot.PaneLayoutInstalling=true;
    try{
      await w.ExecuteScriptAsync(Asset("official-pane-layout.js"));
      if(DirectPrivateCurrent(id,slot)&&slot.PaneLayoutEpoch==epoch)slot.PaneLayoutInstalled=true;
    }catch{}finally{
      if(DirectPrivateCurrent(id,slot)&&slot.PaneLayoutEpoch==epoch)slot.PaneLayoutInstalling=false;
    }
  }  bool DirectPrivateDownloadAllowed(string uri){
    if(String.IsNullOrEmpty(uri))return false;
    if(uri.StartsWith("blob:",StringComparison.Ordinal))return IsChat(uri.Substring(5));
    // Restrict to the existing official/login origin policy. Never open an
    // arbitrary destination or launch a downloaded file.
    return Allowed(uri)&&uri!="about:blank";
  }
  void DirectPrivateLock(CoreWebView2 w,string id,DirectPrivateSlot slot){
    w.Settings.IsWebMessageEnabled=false;w.Settings.AreHostObjectsAllowed=false;
    w.Settings.IsPasswordAutosaveEnabled=false;w.Settings.IsGeneralAutofillEnabled=false;
    w.NavigationStarting+=(s,e)=>{if(e.Uri!="about:blank"&&!(fixture?IsChat(e.Uri):Allowed(e.Uri)))e.Cancel=true;};
    w.PermissionRequested+=(s,e)=>{
      // Preserve the site voice/camera controls without unattended grants.
      e.State=CoreWebView2PermissionState.Deny;
      e.SavesInProfile=false;
      bool mic=e.PermissionKind==CoreWebView2PermissionKind.Microphone;
      if(test||(!mic&&e.PermissionKind!=CoreWebView2PermissionKind.Camera)||!e.IsUserInitiated||
        !DirectPrivateActive(id,slot)||!IsChat(w.Source)||!IsChat(e.Uri))return;
      var hold=e.GetDeferral();
      try{BeginInvoke(new Action(()=>{
        try{
          if(!DirectPrivateActive(id,slot)||!IsChat(w.Source)||!IsChat(e.Uri))return;
          string device=mic?"麦克风":"摄像头";
          if(MessageBox.Show(this,"当前 Muse 官网请求使用"+device+"。仅本次允许？","MuseHub · "+device,MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)==DialogResult.Yes&&
             DirectPrivateActive(id,slot)&&IsChat(w.Source)&&IsChat(e.Uri))e.State=CoreWebView2PermissionState.Allow;
        }finally{hold.Complete();}
      }));}catch{hold.Complete();}
    };
    w.DownloadStarting+=(s,e)=>{
      // WebView2's event exposes no user-gesture bit. Require a visible official
      // page and an explicit Save As confirmation for every permitted download.
      e.Handled=true;e.Cancel=true;
      if(test||!DirectPrivateActive(id,slot)||!IsChat(w.Source)||!DirectPrivateDownloadAllowed(e.DownloadOperation.Uri))return;
      var hold=e.GetDeferral();
      try{BeginInvoke(new Action(()=>{
        try{
          if(!DirectPrivateActive(id,slot)||!IsChat(w.Source)||!DirectPrivateDownloadAllowed(e.DownloadOperation.Uri))return;
          string name="Muse-download";
          try{string suggested=Path.GetFileName(e.ResultFilePath);if(!String.IsNullOrWhiteSpace(suggested))name=suggested;}catch{}
          using(var dialog=new SaveFileDialog{Title="保存 Muse 官网下载",FileName=name,RestoreDirectory=true,CheckPathExists=true,OverwritePrompt=true}){
            if(dialog.ShowDialog(this)==DialogResult.OK&&DirectPrivateActive(id,slot)&&IsChat(w.Source)&&DirectPrivateDownloadAllowed(e.DownloadOperation.Uri)){
              e.ResultFilePath=dialog.FileName;e.Cancel=false;
            }
          }
        }catch{}finally{hold.Complete();}
      }));}catch{hold.Complete();}
    };
  }
  async Task DirectPrivateInit(string id,DirectPrivateSlot slot){
    var view=slot.View;
    try{
      var opts=env.CreateCoreWebView2ControllerOptions();
      opts.ProfileName="Muse_"+id;
      await view.EnsureCoreWebView2Async(env,opts);
      if(!DirectPrivateCurrent(id,slot))return;
      var w=view.CoreWebView2;
      if(!String.Equals(w.Profile.ProfileName,"Muse_"+id,StringComparison.Ordinal))throw new Exception("网页账号配置不匹配。");
      DirectPrivateLock(w,id,slot);      if(!test||official410){
        w.NavigationStarting+=(s,e)=>{
          if(!DirectPrivateCurrent(id,slot)||e.Cancel)return;
          slot.PaneLayoutEpoch++;slot.PaneLayoutDocumentReady=false;
          slot.PaneLayoutInstalled=slot.PaneLayoutInstalling=false;
        };
        w.NavigationCompleted+=(s,e)=>{
          if(!e.IsSuccess||!DirectPrivateCurrent(id,slot)||!IsChat(w.Source))return;
          slot.PaneLayoutDocumentReady=true;
          DirectPrivatePaneLayout(id,slot);
        };
      }
      if(test){
        if(!fixture)throw new Exception("仅隔离网页可测试。");
        // Tests never navigate to the real site.
        w.SetVirtualHostNameToFolderMapping("fixture.example",Path.Combine(root,"tests"),CoreWebView2HostResourceAccessKind.DenyCors);
        w.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        w.WebResourceRequested+=(s,e)=>{
          Uri u;
          if(!Uri.TryCreate(e.Request.Uri,UriKind.Absolute,out u)||u.Scheme!="https"||u.Host!="fixture.example"||!u.IsDefaultPort)
            e.Response=env.CreateWebResourceResponse(null,403,"Blocked","Cache-Control: no-store");
        };
      }
      if(!test||official411){
        // Account navigation/auth transitions can change the authenticated
        // browser session without changing controller metadata. Stop an
        // in-flight same-account quota lease, never inspect its content.
        w.NavigationStarting+=(s,e)=>{if(DirectPrivateCurrent(id,slot))DirectQuota411Invalidate(id);};
        w.SourceChanged+=(s,e)=>{if(DirectPrivateCurrent(id,slot))DirectQuota411Invalidate(id);};
        w.NavigationCompleted+=(s,e)=>{if(e.IsSuccess&&DirectPrivateCurrent(id,slot)&&IsChat(w.Source))Emit(new{@event="directQuotaReady",id=id});};
        view.LostFocus+=(s,e)=>{if(DirectPrivateCurrent(id,slot)){try{BeginInvoke(new Action(()=>{if(DirectPrivateCurrent(id,slot)&&!view.ContainsFocus&&IsChat(w.Source))Emit(new{@event="directQuotaReady",id=id});}));}catch{}}};
      }
      if(official410)w.NavigationStarting+=(s,e)=>{if(DirectPrivateCurrent(id,slot)&&!e.Cancel)slot.Navigations++;};
      w.NewWindowRequested+=async(s,e)=>{
        e.Handled=true;
        if(test||!DirectPrivateCurrent(id,slot)||directPrivateSelected!=id||!e.IsUserInitiated||!Allowed(e.Uri))return;
        DirectQuota411Invalidate(id);
        var hold=e.GetDeferral();
        var popup=new Form{Icon=this.Icon,Width=620,Height=760,StartPosition=FormStartPosition.CenterParent,Text="MuseHub 登录"};
        slot.Popups.Add(popup);popup.FormClosed+=(ss,ee)=>{slot.Popups.Remove(popup);if(DirectPrivateCurrent(id,slot)&&IsChat(w.Source))Emit(new{@event="directQuotaReady",id=id});};
        try{
          var child=new WebView2{Dock=DockStyle.Fill};popup.Controls.Add(child);popup.Show(this);
          var childOpt=env.CreateCoreWebView2ControllerOptions();childOpt.ProfileName="Muse_"+id;
          await child.EnsureCoreWebView2Async(env,childOpt);
          if(!DirectPrivateCurrent(id,slot)||directPrivateSelected!=id){popup.Close();return;}
          var auth=child.CoreWebView2;
          if(!String.Equals(auth.Profile.ProfileName,"Muse_"+id,StringComparison.Ordinal)){popup.Close();return;}
          LockBrowser(auth);
          auth.SourceChanged+=(ss,ee)=>popup.Text="MuseHub  ·  "+ShortHost(auth.Source);
          auth.WindowCloseRequested+=(ss,ee)=>popup.Close();auth.NewWindowRequested+=(ss,ee)=>ee.Handled=true;
          e.NewWindow=auth;
        }catch{popup.Close();}finally{hold.Complete();}
      };
      // Only navigate on initial creation; reselecting an account never reloads.
      w.Navigate(test?Direct410FixtureUrl:"https://muse.ai/");
      slot.Ready=true;
    }catch{
      if(DirectPrivateCurrent(id,slot)){
        directPrivateViews.Remove(id);
        if(directPrivateSelected==id)DirectPrivateConceal();
        try{view.Dispose();}catch{}
      }
      throw;
    }
  }
  async Task<object> DirectPrivateShow(Obj a){
    string id=Key(a);var rect=DirectPrivateRect(a);
    if(pane.Visible||shown!=""||quota347PendingOpenSlot!=""){
      if(private402BindingOperations>0)throw new Exception("正在确认原会话接入，请完成后再切换官网网页。");
      ClosePane();
    }
    if(directPrivateSelected!=id)DirectPrivateConceal();
    long generation=++directPrivateGeneration;
    directPrivateSelected=id;directPrivateBounds=rect;
    directPrivateArea.Bounds=rect;
    DirectPrivateSlot slot;
    if(!directPrivateViews.TryGetValue(id,out slot)){
      // Keep loaded drafts/locations, not a silent LRU eviction. An explicit
      // account release/close can free capacity; ordinary switching never does.
      if(directPrivateViews.Count>=32){
        DirectPrivateHide();throw new Exception("已打开 32 个官网网页，请先关闭不再使用的账号网页。");
      }
      slot=new DirectPrivateSlot{View=new WebView2{Dock=DockStyle.Fill,Visible=false}};
      directPrivateViews.Add(id,slot);
      directPrivateArea.Controls.Add(slot.View);
      slot.Init=DirectPrivateInit(id,slot);
    }
    try{await slot.Init;}
    catch{if(generation!=directPrivateGeneration)return new{visible=false,open=false,loading=false};throw;}
    if(generation!=directPrivateGeneration||!DirectPrivateCurrent(id,slot))return new{visible=false,open=DirectPrivateCurrent(id,slot),loading=false};
    return new{visible=DirectPrivatePaint(id),open=true,loading=!slot.Ready};
  }
  object DirectPrivateLayout(Obj a){
    string id=Key(a);
    if(directPrivateSelected!=id)return false;
    try{directPrivateBounds=DirectPrivateRect(a);directPrivateArea.Bounds=directPrivateBounds;}
    catch{directPrivateBounds=Rectangle.Empty;DirectPrivateConceal();throw;}
    return DirectPrivatePaint(id);
  }
  void DirectPrivateInstall(){
    Controls.Add(directPrivateArea);
    // A resized native surface must never temporarily cover navigation. The
    // shell emits the new geometry, with the selected account still retained.
    desk.ClientSizeChanged+=(s,e)=>{if(directPrivateSelected!=""){directPrivateBounds=Rectangle.Empty;DirectPrivateConceal();}};
    handlers["directShow"]=DirectPrivateShow;
    handlers["directLayout"]=a=>Task.FromResult(DirectPrivateLayout(a));
    handlers["directHide"]=a=>{DirectPrivateHide();return Task.FromResult<object>(true);};
    handlers["directRelease"]=a=>{DirectRelease(Key(a));return Task.FromResult<object>(true);};
    handlers["directReleaseAll"]=a=>{DirectReleaseAll();return Task.FromResult<object>(true);};
    handlers["directStatus"]=a=>{
      string id=Key(a);DirectPrivateSlot slot;bool open=directPrivateViews.TryGetValue(id,out slot);
      return Task.FromResult<object>(new{open=open,loading=open&&!slot.Ready,visible=open&&directPrivateSelected==id&&directPrivateArea.Visible&&slot.View.Visible});
    };
    DirectQuota411Install();
    if(official410)Direct410InstallTests();
  }
  bool Direct410FixturePage(CoreWebView2 w){
    Uri u;return Uri.TryCreate(w.Source,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.Host=="fixture.example"&&u.AbsolutePath=="/official410.html";
  }
  // Fixed fixture-only actions. No production inspection or injected chat action.
  void Direct410InstallTests(){
    handlers["direct410Inspect"]=async a=>{
      string id=Key(a);DirectPrivateSlot slot;
      if(!directPrivateViews.TryGetValue(id,out slot))return new{viewExists=false};
      var view=slot.View;var w=view.CoreWebView2;
      bool fixturePage=w!=null&&Direct410FixturePage(w);
      string draft="",path="";bool focused=false,fixtureReady=false;object paneInfo=null;
      if(fixturePage){
        path=new Uri(w.Source).PathAndQuery;
        try{
          fixtureReady=await w.ExecuteScriptAsync("!!document.getElementById('direct410Draft')")=="true";
          draft=js.Deserialize<string>(await w.ExecuteScriptAsync("document.getElementById('direct410Draft')?.value || ''"));
          focused=await w.ExecuteScriptAsync("document.activeElement===document.getElementById('direct410Draft')")=="true";          paneInfo=js.DeserializeObject(await w.ExecuteScriptAsync("(()=>{const g=id=>document.getElementById(id),o=g('pane413Outer'),c=g('pane413Center'),i=g('pane413Inner'),r=e=>e?e.getBoundingClientRect():{width:0,left:0,right:0};return {viewport:innerWidth,outerW:r(o).width,outerX:r(o).left,centerW:r(c).width,centerRight:r(c).right,innerW:r(i).width,scrollW:document.documentElement.scrollWidth,markerCount:document.querySelectorAll('[data-musehub-pane-413]').length,stylePresent:!!g('musehub-pane-layout-413'),outerInline:!!o?.hasAttribute('style'),innerInline:!!i?.hasAttribute('style')}})()"));
        }catch{}
      }
      var b=directPrivateArea.Bounds;var dbOrigin=PointToClient(desk.PointToScreen(Point.Empty));
      bool distinct=!tabs.ContainsValue(view)&&!idleProfiles.ContainsValue(view);
      return new{viewExists=true,visible=directPrivateSelected==id&&directPrivateArea.Visible&&view.Visible,distinctFromRelay=distinct,profile=w==null?"":w.Profile.ProfileName,bounds=new{x=b.X,y=b.Y,w=b.Width,h=b.Height},deskBounds=new{x=dbOrigin.X,y=dbOrigin.Y,w=desk.ClientSize.Width,h=desk.ClientSize.Height},path=path,draft=draft,focused=focused,fixtureReady=fixtureReady,navigationCount=slot.Navigations,relayBound=tokens.ContainsKey(id),relayCount=tabs.Count,ready=slot.Ready,pane=paneInfo};
    };
    handlers["direct410PaneFixture"]=async a=>{
      string id=Key(a),action=Str(a,"action");DirectPrivateSlot slot;
      if(!new HashSet<string>(StringComparer.Ordinal){"close","open","ambiguous","reset","site-style","remount"}.Contains(action)||
        !directPrivateViews.TryGetValue(id,out slot)||!slot.Ready||!Direct410FixturePage(slot.View.CoreWebView2))throw new Exception("隔离栏操作无效。");
      return await slot.View.CoreWebView2.ExecuteScriptAsync("window.pane413Fixture("+js.Serialize(action)+")");
    };
    handlers["direct410PaneResize"]=async a=>{
      if(Str(a,"preset")!="desktop")throw new Exception("未知隔离栏窗口尺寸。");
      MinimumSize=new Size(240,280);
      for(int attempt=0;attempt<3;attempt++){
        double cw=Convert.ToDouble(js.DeserializeObject(await desk.CoreWebView2.ExecuteScriptAsync("window.innerWidth")));
        double ch=Convert.ToDouble(js.DeserializeObject(await desk.CoreWebView2.ExecuteScriptAsync("window.innerHeight")));
        if(cw<=0||ch<=0)throw new Exception("隔离窗口未就绪。");
        double sx=desk.ClientSize.Width/cw,sy=desk.ClientSize.Height/ch;
        if(sx<0.5||sx>4||sy<0.5||sy>4)throw new Exception("隔离窗口DPI异常。");
        if(Math.Abs(cw-2048)<=3&&Math.Abs(ch-1024)<=5)break;
        ClientSize=new Size((int)Math.Round(2048*sx),(int)Math.Round(1024*sy));await Task.Delay(220);
      }
      return new{cssWidth=Convert.ToDouble(js.DeserializeObject(await desk.CoreWebView2.ExecuteScriptAsync("window.innerWidth"))),cssHeight=Convert.ToDouble(js.DeserializeObject(await desk.CoreWebView2.ExecuteScriptAsync("window.innerHeight")))};
    };    handlers["direct410Fixture"]=async a=>{
      string id=Key(a);DirectPrivateSlot slot;
      if(!directPrivateViews.TryGetValue(id,out slot)||!slot.Ready)throw new Exception("隔离网页未就绪。");
      for(int i=0;i<90;i++){
        if(!DirectPrivateCurrent(id,slot))throw new Exception("隔离网页已关闭。");
        if(Direct410FixturePage(slot.View.CoreWebView2)){
          try{if(await slot.View.CoreWebView2.ExecuteScriptAsync("!!document.getElementById('direct410Draft')")=="true")break;}catch{}
        }
        if(i==89)throw new Exception("隔离网页未就绪。");
        await Task.Delay(80);
      }
      string route=Str(a,"path"),draft=Str(a,"draft");
      if((route!="home"&&route!="side")||draft.Length>100)throw new Exception("无效隔离数据。");
      var w=slot.View.CoreWebView2;
      await w.ExecuteScriptAsync("history.replaceState(null,'',"+js.Serialize(route=="side"?"/official410.html?side=1":"/official410.html")+");document.getElementById('direct410Draft').value="+js.Serialize(draft));
      return true;
    };
    handlers["direct410Capture"]=async a=>{
      string id=Key(a),name=Str(a,"name");DirectPrivateSlot slot;
      if(name=="wide"||name=="narrow")name="official410-"+name;
      if((name!="official410-wide"&&name!="official410-narrow")||!directPrivateViews.TryGetValue(id,out slot)||!slot.Ready||
        directPrivateSelected!=id||!directPrivateArea.Visible||!Direct410FixturePage(slot.View.CoreWebView2))throw new Exception("无效隔离网页截图。");
      using(var f=File.Create(Path.Combine(root,"build",name+"-native.png")))
        await slot.View.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
      return true;
    };
  }
}
