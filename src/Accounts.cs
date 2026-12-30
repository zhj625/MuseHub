using System;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Drawing;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  // A visible native parent behind the desk gives a loading view the same
  // rendering lifecycle as the foreground browser, without replacing that browser.
  readonly Panel renderArea=new Panel{Dock=DockStyle.Fill,Visible=true,Enabled=false,TabStop=false};
  readonly Panel pane=new Panel{Dock=DockStyle.Right,Visible=false,BackColor=Color.White};
  readonly Panel browserArea=new Panel{Dock=DockStyle.Fill};
  readonly Label address=new Label{AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,Dock=DockStyle.Fill,Padding=new Padding(9,0,0,0)};
  readonly Dictionary<string,WebView2> tabs=new Dictionary<string,WebView2>();
  readonly Dictionary<string,string> tokens=new Dictionary<string,string>();
  readonly HashSet<string> loading=new HashSet<string>();
  string shown="",alias="";
  long openVersion=0;
  bool wide=false;
  bool fixture {get{return mode=="--batch"||mode=="--isolation"||mode=="--verify"||mode=="--ui"||mode=="--recovery";}}
  string startUrl {get{return mode=="--batch"?"https://fixture.example/chat.html?wait=paint":fixture?"https://fixture.example/chat.html":"https://muse.ai/";}}
  static string Key(Obj a){
    string id=Str(a,"id");
    if(!Regex.IsMatch(id,"^[A-F0-9]{12}$"))throw new Exception("账号编号无效。");
    return id;
  }
  bool IsChat(string url){
    Uri u;
    if(!Uri.TryCreate(url,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort)return false;
    return fixture?u.Host=="fixture.example":(u.Host=="muse.ai"||u.Host=="www.muse.ai"||u.Host=="app.muse.ai");
  }
  static bool Allowed(string link){
    Uri u;
    if(link=="about:blank")return true;
    if(!Uri.TryCreate(link,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort)return false;
    foreach(string site in new[]{"muse.ai","meta.com","facebook.com","instagram.com","accounts.google.com","appleid.apple.com","account.apple.com","meta.ai","whatsapp.com"})
      if(u.Host==site||u.Host.EndsWith("."+site,StringComparison.OrdinalIgnoreCase))return true;
    return false;
  }
  void LockBrowser(CoreWebView2 w){
    w.Settings.IsWebMessageEnabled=false;w.Settings.AreHostObjectsAllowed=false;
    w.Settings.IsPasswordAutosaveEnabled=false;w.Settings.IsGeneralAutofillEnabled=false;
    w.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
    w.DownloadStarting+=(s,e)=>e.Cancel=true;
    w.NavigationStarting+=(s,e)=>{if(e.Uri!="about:blank"&&!(fixture?IsChat(e.Uri):Allowed(e.Uri)))e.Cancel=true;};
  }
  void InvalidateBinding(string id){
    if(tokens.Remove(id))Emit(new{evt="unbind",@event="unbind",id=id});
  }
  // Keep this session's last controller alive on about:blank. Never read or copy real cookies.
  readonly Dictionary<string,WebView2> idleProfiles=new Dictionary<string,WebView2>();
  readonly Dictionary<string,string> owners=new Dictionary<string,string>();
  void DisplayView(WebView2 v,Panel parent,bool tabStop){
    if(v.Parent!=parent){v.Visible=false;parent.Controls.Add(v);}
    v.TabStop=tabStop;v.Visible=true;v.BringToFront();
  }
  async Task<WebView2> OpenTab(string id,string account=null,bool background=false,string kind=null,bool preserveIdle=false,bool directSide=false){
    if(tabs.ContainsKey(id)){
      if(account!=null&&owners[id]!=account)throw new Exception("会话账号不匹配。");
      if(kind!=null)Private3415RegisterKind(id,owners[id],kind,false);
      return tabs[id];
    }
    if(account==null)account=id;
    if(!Regex.IsMatch(account,"^[A-F0-9]{12}$"))throw new Exception("账号标识无效。");
    if(!loading.Add(id))throw new Exception("账号正在打开，请稍候。");
    WebView2 view=new WebView2{Dock=DockStyle.Fill,Visible=false};
    if(!pane.Visible)FitBrowser();
    if(background)DisplayView(view,renderArea,false);else browserArea.Controls.Add(view);
    if(!background&&!pane.Visible)view.Size=new Size(Math.Max(480,pane.Width-8),Math.Max(340,ClientSize.Height-150));
    try{
      var opts=env.CreateCoreWebView2ControllerOptions();opts.ProfileName="Muse_"+account;
      await view.EnsureCoreWebView2Async(env,opts);
      var w=view.CoreWebView2;
      LockBrowser(w);
      if(test&&quota347&&fixture)Quota347InstallFixture(view);
      else if(fixture&&!directSide)w.SetVirtualHostNameToFolderMapping("fixture.example",Path.Combine(root,"tests"),CoreWebView2HostResourceAccessKind.DenyCors);
      w.NewWindowRequested+=async (s,e)=>{
        e.Handled=true;
        if(directSide&&private3415Run!=null&&private3415Run.Id==id||fixture||!e.IsUserInitiated||!Allowed(e.Uri))return;
        var hold=e.GetDeferral();
        var popup=new Form{Icon=this.Icon,Width=620,Height=760,StartPosition=FormStartPosition.CenterParent,Text="MuseHub 登录"};
        try{
          var child=new WebView2{Dock=DockStyle.Fill};popup.Controls.Add(child);popup.Show(this);
          var childOpt=env.CreateCoreWebView2ControllerOptions();childOpt.ProfileName="Muse_"+account;
          await child.EnsureCoreWebView2Async(env,childOpt);
          var auth=child.CoreWebView2;LockBrowser(auth);
          auth.SourceChanged+=(ss,ee)=>popup.Text="MuseHub  ·  "+new Uri(auth.Source).Host;
          auth.WindowCloseRequested+=(ss,ee)=>popup.Close();
          auth.NewWindowRequested+=(ss,ee)=>ee.Handled=true;
          e.NewWindow=auth;
        }catch{popup.Close();}finally{hold.Complete();}
      };
      Private3415RegisterKind(id,account,kind,true);owners[id]=account;tabs[id]=view;
      WatchLogin(id,view,directSide);
      WebView2 idle;
      if(!preserveIdle&&idleProfiles.TryGetValue(account,out idle)){
        idleProfiles.Remove(account);idle.Dispose();
      }
      return view;
    }catch{tabs.Remove(id);visits.Remove(id);owners.Remove(id);view.Dispose();throw;}finally{loading.Remove(id);}
  }
  void FitBrowser(){pane.Width=wide?ClientSize.Width:Math.Max(470,(int)(ClientSize.Width*.55));}
  void ClosePane(){
    foreach(var v in tabs.Values)if(v.Parent==browserArea)v.Visible=false;
    openVersion++;quota347PendingOpenSlot="";shown="";pane.Visible=false;wide=false;Emit(new{@event="dock",id=""});
  }
  void AddButton(FlowLayoutPanel row,string text,Action action,bool primary=false){
    var button=new Button{Text=text,AutoSize=true,AutoSizeMode=AutoSizeMode.GrowAndShrink,FlatStyle=FlatStyle.Flat,Margin=new Padding(3),Padding=new Padding(6,3,6,3),Cursor=Cursors.Hand,BackColor=primary?Color.FromArgb(83,68,192):Color.FromArgb(241,242,249),ForeColor=primary?Color.White:Color.FromArgb(48,45,76)};
    button.FlatAppearance.BorderSize=0;button.Click+=(s,e)=>action();row.Controls.Add(button);
  }
  partial void Accounts(){
    var nav=new FlowLayoutPanel{Dock=DockStyle.Top,AutoSize=true,Padding=new Padding(4,0,4,2)};
    address.Dock=DockStyle.Top;address.Height=32;
    CreateLoginPanel();pane.Controls.Add(browserArea);pane.Controls.Add(hint);pane.Controls.Add(nav);pane.Controls.Add(address);
    Controls.Add(renderArea);renderArea.SendToBack();
    Controls.Add(pane);pane.BringToFront();desk.BringToFront();
    Resize+=(s,e)=>FitBrowser();
    AddButton(nav,"收起",ClosePane);
    AddButton(nav,"全宽 / 分屏",()=>{wide=!wide;FitBrowser();});
    AddButton(nav,"返回",()=>{if(tabs.ContainsKey(shown)&&tabs[shown].CanGoBack)tabs[shown].GoBack();});
    AddButton(nav,"刷新",()=>{if(visits.ContainsKey(shown)){var st=visits[shown];if(st.Area=="failed"||st.Initial)RestartSelected();else st.Tab.Reload();}});
    AddButton(nav,"重开登录页",RestartSelected);
    AddButton(nav,"接入对话",async ()=>{
      var id=shown;if(id=="")return;
      try{await Private3415ManualBind(id);if(shown==id)ClosePane();}
      catch(Exception ex){MessageBox.Show(this,ex.Message,"接入提示");}
    },true);
    InstallPrivateSessions3415();
    handlers["quota342Read"]=Quota342Read;
    handlers["quota342Refresh"]=Quota342Refresh;handlers["quota342Cancel"]=Quota342Cancel;
    if(!test||quota343||quota344||quota345||quota346||quota347||official412){handlers["quota343Auto"]=Quota343Auto;handlers["quota343Commit"]=Quota343Commit;Quota343InitHealth();}
    if(test&&(quota343||quota344||quota345||quota346||quota347))handlers["quota343HealthFixture"]=Quota343HealthFixture;
    if(test&&quota344)handlers["quota344PerturbFixture"]=Quota344PerturbFixture;
    if(test&&quota345)handlers["quota345PerturbFixture"]=Quota345PerturbFixture;
    if(test&&quota347)handlers["quota347ObserveFixture"]=Quota347ObserveFixture;
    if(test&&quota346){handlers["quota346BoundFixture"]=Quota346BoundFixture;handlers["quota346PerturbFixture"]=Quota346PerturbFixture;}
    if(test&&(quota342||quota343||quota344||quota345||quota346||quota347)&&fixture)handlers["quota342RefreshFixture"]=Quota342RefreshFixture;
    if(test&&(quota342||quota343||quota344||quota345||quota346||quota347)&&fixture)handlers["quota342ExistingFixture"]=Quota342ExistingFixture;
    if(test&&(quota342||quota343||quota344||quota345||quota346||quota347)&&fixture)handlers["quota342Fixture"]=Quota342Fixture;
    handlers["open"]=async a=>{
      var id=Key(a);DirectPrivateHide();long seq=++openVersion;quota347PendingOpenSlot=id;
      for(int i=0;loading.Contains(id)&&i<300;i++)await Task.Delay(50);
      if(seq!=openVersion)return false;
      var owner=a.ContainsKey("profile")?Str(a,"profile"):id;
      var v=await OpenTab(id,owner,false,Private3415RequestedKind(a,id,owner));
      if(seq!=openVersion)return false;
      shown=id;alias=Str(a,"name");wide=false;
      FitBrowser();pane.Visible=true;
      foreach(var item in tabs)if(item.Value.Parent==browserArea&&item.Key!=id)item.Value.Visible=false;
      DisplayView(v,browserArea,true);
      var shownState=visits[id];
      if(shownState.Area=="failed")shownState.NextCheck=true;
      RepaintPage(shownState);Emit(new{@event="dock",id=id});return true;
    };
    handlers["hide"]=a=>{ClosePane();return Task.FromResult<object>(true);};
    handlers["release"]=a=>{
      if(Private3415Busy())throw new Exception("正在新建独立对话，请等待或取消。");
      string id=Key(a);
      if(shown==id)ClosePane(); InvalidateBinding(id);awaitingReply.Remove(id);
      if(tabs.ContainsKey(id)){
        WebView2 view=tabs[id];string owner=owners[id];
        visits.Remove(id);tabs.Remove(id);owners.Remove(id);
        if(owners.ContainsValue(owner)||idleProfiles.ContainsKey(owner))view.Dispose();
        else{
          view.Visible=false;idleProfiles[owner]=view;
          try{view.CoreWebView2.Navigate("about:blank");}
          catch{idleProfiles.Remove(owner);view.Dispose();}
        }
      }
      return Task.FromResult<object>(true);
    };
    if(test)handlers["testTab"]=async a=>{
      var id=Key(a);var v=await OpenTab(id);
      var w=v.CoreWebView2;
      for(int i=0;i<(fixture?95:240);i++){
        await Task.Delay(180);
        if(IsChat(w.Source) && (await w.ExecuteScriptAsync("document.readyState"))=="\"complete\""){if(fixture)break; if((await w.ExecuteScriptAsync("!!document.querySelector('input')"))=="true")break;}
      }
      if(!fixture)return new {host=new Uri(w.Source).Host,ready=await w.ExecuteScriptAsync("!!document.body && document.body.innerText.length>30"),login=await w.ExecuteScriptAsync("!!document.querySelector('input')")};
      if(Str(a,"path")=="1")await w.ExecuteScriptAsync("history.replaceState(null,'','/chat.html?room="+id+"')");
      if(Str(a,"debug")=="1")return await w.ExecuteScriptAsync("JSON.stringify({n:count,btn:document.querySelector('button').getBoundingClientRect().top,height:innerHeight,draft:box.innerText.length,answers:board.children.length})");
      if(Str(a,"write")=="1")await w.ExecuteScriptAsync("localStorage.id='"+id+"';document.cookie='id="+id+"; SameSite=Strict; Secure; path=/'");
      if(Str(a,"rich")=="1")await w.ExecuteScriptAsync("richText()");
      return js.DeserializeObject(await w.ExecuteScriptAsync("({stored:localStorage.id,cookie:document.cookie,chat:!!document.querySelector('textarea')})"));
    };
  }
}
