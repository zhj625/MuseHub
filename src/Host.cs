using System;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using System.Reflection;
using System.Drawing;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj = System.Collections.Generic.Dictionary<string,object>;

[assembly: AssemblyVersion("4.1.4.0")]
[assembly: AssemblyFileVersion("4.1.4.0")]

partial class Hub : Form {
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  static readonly string root=Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,".."));
  static string mode, data, report;
  static string refactorMode="";
  static bool ui400 {get{return refactorMode!="";}}
  static bool upgrade, runtime31, product32, product33, ui340, ui341, ui3416, quota341, quota342, quota343, quota344, quota345, quota346, quota347, private3415, private403, direct404, priorDataPresent;
  const string AppVersion="4.1.4";
  const string RuntimeHelp="缺少 Microsoft Edge WebView2 Runtime，MuseHub 尚未打开。\n请从微软官方网站安装 WebView2 Evergreen Runtime（Windows x64），再启动应用。\nhttps://developer.microsoft.com/microsoft-edge/webview2/\n本应用不会自动下载安装，也不会修改现有登录资料。";
  static bool RuntimeAvailable(){
    try{return !String.IsNullOrWhiteSpace(CoreWebView2Environment.GetAvailableBrowserVersionString());}
    catch(WebView2RuntimeNotFoundException){return false;}
  }
  static bool test {get{return mode!="";}}
  [STAThread] static void Main(string[] args){
    SetProcessDPIAware();
    if(args.Length>0&&(args.Length!=1||!Regex.IsMatch(args[0],@"^--(smoke|isolation|verify|probe|ui|login|recovery|batch|upgrade|storage301|runtime31|product32|product33|ui340|ui341|quota341|quota342|quota343|quota344|quota345|quota346|quota347|private3415|private3415-storage|side403|direct404|ui3416|shell400|accounts400|workspace400|settings400|sessions400|official410|official411|official412)$"))){
      MessageBox.Show("无法识别启动参数。请使用正常启动方式，或核对隔离测试命令。","MuseHub");Environment.ExitCode=2;return;
    }
    mode=args.Length==1?args[0]:"";
    if(mode=="--shell400"||mode=="--accounts400"||mode=="--workspace400"||mode=="--settings400"||mode=="--sessions400"||mode=="--official410"||mode=="--official411"||mode=="--official412")refactorMode=mode;
    data=Path.Combine(root,test?"build\\sandbox-"+Guid.NewGuid().ToString("N"):"data");
    report=Path.Combine(root,"build",test?mode.Substring(2)+".log":"last-error.log");
    upgrade=mode=="--upgrade";runtime31=mode=="--runtime31";product32=mode=="--product32";product33=mode=="--product33";ui340=mode=="--ui340";ui341=mode=="--ui341";ui3416=mode=="--ui3416";quota341=mode=="--quota341";quota342=mode=="--quota342";quota343=mode=="--quota343";quota344=mode=="--quota344";quota345=mode=="--quota345";quota346=mode=="--quota346";quota347=mode=="--quota347";direct404=mode=="--direct404";private403=mode=="--side403";private3415=direct404||private403||mode=="--private3415";if(upgrade||runtime31||product32||product33||ui340||ui341||ui3416||quota341||quota342||quota343||quota344||quota345||quota346||quota347||private3415||ui400)mode="--batch";
    bool first;
    using(var gate=new Mutex(true,@"Local\MuseHubDesktop_689A"+(test?(ui400?refactorMode:ui3416?"--ui3416":direct404?"--direct404":private403?"--side403":private3415?"--private3415":quota347?"--quota347":quota346?"--quota346":quota345?"--quota345":quota344?"--quota344":quota343?"--quota343":quota342?"--quota342":quota341?"--quota341":ui341?"--ui341":ui340?"--ui340":product33?"--product33":product32?"--product32":runtime31?"--runtime31":mode):""),out first)){
      if(!first){if(!test)MessageBox.Show("MuseHub 已在运行，请从任务栏切换。");else Environment.ExitCode=2;return;}
      try{
        if(test)Directory.CreateDirectory(Path.GetDirectoryName(report));
        if(!RuntimeAvailable()){
          if(test)File.WriteAllText(report,"FAIL WebView2 Runtime missing\n");
          else MessageBox.Show(RuntimeHelp,"MuseHub · 缺少运行环境",MessageBoxButtons.OK,MessageBoxIcon.Warning);
          Environment.ExitCode=1;return;
        }
        priorDataPresent=!test&&Directory.Exists(data)&&Directory.GetFileSystemEntries(data).Length>0;
        Directory.CreateDirectory(data);
        if(test)File.WriteAllText(report,"START\n");
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Hub());
      }catch(Exception ex){if(test)File.AppendAllText(report,"FAIL "+ex.ToString());else MessageBox.Show(ex is WebView2RuntimeNotFoundException?RuntimeHelp:ex.Message,"MuseHub");Environment.ExitCode=1;}
    }
  }
  static string MuseStyle(){
    using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("Muse.webp"))
    using(var bytes=new MemoryStream()){
      s.CopyTo(bytes);
      return ":root{--muse:url(data:image/webp;base64,"+Convert.ToBase64String(bytes.ToArray())+")}";
    }
  }
  static string Asset(string name){
    using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream(name)){
      if(s==null)return "";
      using(var r=new StreamReader(s,Encoding.UTF8))return r.ReadToEnd();
    }
  }
  static readonly JavaScriptSerializer js=new JavaScriptSerializer{MaxJsonLength=64*1024*1024};
  static string Str(Obj a,string k){return a.ContainsKey(k)?Convert.ToString(a[k]):"";}
  readonly WebView2 desk=new WebView2{Dock=DockStyle.Fill};
  readonly Dictionary<string,Func<Obj,Task<object>>> handlers=new Dictionary<string,Func<Obj,Task<object>>>();
  CoreWebView2Environment env;
  partial void Accounts();
  partial void Storage();
  partial void Relay();
  partial void Extra();
  bool ready=false, active=false;
  void Finish(string result){
    if(!test)return;
    File.AppendAllText(report,result+"\n");
    Environment.ExitCode=result.StartsWith("PASS")?0:1;
    BeginInvoke(new Action(Close));
  }
  void Emit(object msg){if(!IsDisposed && ready && desk.CoreWebView2!=null)desk.CoreWebView2.PostWebMessageAsJson(js.Serialize(msg));}
  const string ShellUrl="https://musehub.invalid/desk";
  async void OnMessage(object sender,CoreWebView2WebMessageReceivedEventArgs evt){
    if(evt.Source!=ShellUrl)return;
    string req="";
    try{
      var a=js.Deserialize<Obj>(evt.WebMessageAsJson);
      req=Str(a,"req");string op=Str(a,"op");
      if(op=="done" && test){Finish(Str(a,"result"));return;}
      object answer=true;
      if(op=="footprint"){answer=new{mb=Environment.WorkingSet/1048576,views=tabs.Count+directPrivateViews.Count+(directQuota411Reader!=null&&!directQuota411Reader.IsDisposed?1:0)};}
      else if(op=="resource33"){answer=Resource33();}
      else if(op=="busy")active=Str(a,"value")=="1";
      else if(op=="init"){answer=new{mode=ui400?refactorMode:ui3416?"--ui3416":direct404?"--direct404":private403?"--side403":private3415?"--private3415":quota347?"--quota347":quota346?"--quota346":quota345?"--quota345":quota344?"--quota344":quota343?"--quota343":quota342?"--quota342":quota341?"--quota341":ui341?"--ui341":ui340?"--ui340":product33?"--product33":product32?"--product32":runtime31?"--runtime31":upgrade?"--upgrade":mode,version=AppVersion};}
      else if(handlers.ContainsKey(op))answer=await handlers[op](a);
      else throw new Exception("该版本未启用此功能。");
      Emit(new{req=req,answer=answer});
    }catch(Exception ex){Emit(new{req=req,error=ex.Message});}
  }
  // 3.3: local environment aggregate. No PID, profile, URL, identity, or user content leaves this host.
  // A process may exit while sampling; fail visibly to partial coverage, never substitute global Edge processes.
  object Resource33(){
    long? host=null, browser=null, stamp=null;
    int? webviews=null, browserCount=null;
    string coverage="unknown";
    try{host=Environment.WorkingSet;coverage="host-only";}catch{}
    try{
      var views=new HashSet<WebView2>();
      if(desk!=null&&!desk.IsDisposed)views.Add(desk);
      foreach(var v in tabs.Values)if(v!=null&&!v.IsDisposed)views.Add(v);
      foreach(var v in idleProfiles.Values)if(v!=null&&!v.IsDisposed)views.Add(v);
      foreach(var direct in directPrivateViews.Values)if(direct.View!=null&&!direct.View.IsDisposed)views.Add(direct.View);
      if(directQuota411Reader!=null&&!directQuota411Reader.IsDisposed)views.Add(directQuota411Reader);
      webviews=views.Count;
    }catch{}
    try{
      if(env!=null){
        var infos=env.GetProcessInfos();
        var ids=new HashSet<int>();
        foreach(var pi in infos)if(pi.ProcessId>0)ids.Add(pi.ProcessId);
        browserCount=ids.Count;
        if(ids.Count>0){
          long total=0;
          foreach(int id in ids){
            using(var p=System.Diagnostics.Process.GetProcessById(id)){
              if(p.HasExited||!String.Equals(p.ProcessName,"msedgewebview2",StringComparison.OrdinalIgnoreCase))
                throw new InvalidOperationException("WebView2 process sample changed.");
              total=checked(total+p.WorkingSet64);
            }
          }
          browser=total;coverage="webview2";
        }
      }
    }catch{browser=null;}
    stamp=(long)(DateTime.UtcNow-new DateTime(1970,1,1,0,0,0,DateTimeKind.Utc)).TotalMilliseconds;
    return new{webviews=webviews,browserProcesses=browserCount,browserWorkingSetBytes=browser,hostWorkingSetBytes=host,sampledAt=stamp,processCoverage=coverage};
  }
  Hub(){
    Text="MuseHub   ·   消息与群聊   "+AppVersion;Font=new Font("Microsoft YaHei UI",9);
    StartPosition=FormStartPosition.CenterScreen;
    Size=new Size(1320,870);MinimumSize=new Size(910,620);BackColor=Color.FromArgb(247,248,251);
    Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
    if(test){ShowInTaskbar=false;StartPosition=FormStartPosition.Manual;Location=new Point(-2400,0);}
    else WindowState=FormWindowState.Maximized;
    Controls.Add(desk);
    FormClosing+=(s,e)=>{if(!test&&active&&MessageBox.Show("退出会停止本机转发。已经发出的消息无法撤回，仍要退出吗？","MuseHub",MessageBoxButtons.YesNo)!=DialogResult.Yes)e.Cancel=true;};
    Shown+=async delegate{
      try{
        if(test){
          var watchdog=new System.Windows.Forms.Timer{Interval=mode=="--login"||runtime31||product32||product33||ui340||ui341||ui3416||quota341||quota342||quota343||quota344||quota345||quota346||quota347||private3415||ui400?130000:65000};
          watchdog.Tick+=(s,e)=>{watchdog.Stop();Finish("FAIL timeout");};watchdog.Start();
        }
        env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(data,"WebView"));
        await desk.EnsureCoreWebView2Async(env);
        var w=desk.CoreWebView2;
        w.Settings.AreDevToolsEnabled=false;w.Settings.AreDefaultContextMenusEnabled=false;
        w.Settings.AreHostObjectsAllowed=false;w.Settings.IsZoomControlEnabled=false;
        w.Settings.AreBrowserAcceleratorKeysEnabled=false;
        w.NavigationStarting+=(s,e)=>{if(ready||e.Uri!=ShellUrl)e.Cancel=true;};
        w.NewWindowRequested+=(s,e)=>e.Handled=true;
        w.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
        w.WebMessageReceived+=OnMessage;
        w.NavigationCompleted+=(s,e)=>{if(e.IsSuccess){ready=true;w.ExecuteScriptAsync("launch()");}else if(test)Finish("FAIL shell navigation "+e.WebErrorStatus);};
        Accounts();DirectPrivateInstall();Storage();Relay();Extra();Files();AddLoginCheck();BatchHandlers();Reading();Providers();Transfers();
        if(mode=="--ui"||mode=="--batch")handlers["capture"]=async a=>{
          using(var f=File.Create(Path.Combine(root,"build",Str(a,"screen")=="light-pref"?"light-pref-preview.png":Str(a,"screen")=="night"?"night-preview.png":Str(a,"screen")=="batch"?"batch-preview.png":Str(a,"screen")=="remove"?"remove-preview.png":Str(a,"screen")=="accounts"?"accounts-preview.png":Str(a,"screen")=="chat"?"chat-preview.png":"preview.png")))
            await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
          return true;};
        // 3.4 GUI acceptance only: fixed local screenshots and bounded test-window sizes.
        // Never enabled in normal mode or for arbitrary paths.
        if(test&&(ui340||ui341||ui3416||quota341||quota342||quota343||quota344||quota345||quota346||quota347||private3415||ui400)){
          var uiShots=new HashSet<string>(StringComparer.Ordinal){"overview","chat","composer","projects","tasks","artifacts","accounts","settings","narrow","narrow-approval","short-approval","narrow-settings","light-pref","workflow","approval","dialog","400-settings-chat","400-settings-advanced","400-group-members","400-group-advanced"};
          handlers["ui340Capture"]=async a=>{
            var name=Str(a,"screen");if(!uiShots.Contains(name))throw new Exception("未知隔离截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","ui340-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
          handlers["ui340Resize"]=async a=>{
            string preset=Str(a,"preset");
            if(preset=="wide") {MinimumSize=new Size(500,500);Size=new Size(1800,1000);}
            else if(preset=="normal") {MinimumSize=new Size(500,500);Size=new Size(1320,870);}
            else if(preset=="narrow") {MinimumSize=new Size(500,500);Size=new Size(780,680);}
            else if(preset=="short") {MinimumSize=new Size(500,500);Size=new Size(780,500);}
            else throw new Exception("未知隔离窗口尺寸。");
            await Task.Delay(200);
            return new{width=ClientSize.Width,height=ClientSize.Height};
          };
        }
        // 3.4.1 isolated-only native WebView2 motion preference and fixed evidence names.
        // No arbitrary DevTools commands, production access, or path parameters.
        if(test&&(ui341||ui3416||ui400)){
          var motionShots=new HashSet<string>(StringComparer.Ordinal){"motion-start","history-anchor","history-latest","quota-unknown","quota-manual","quota-dialog","reduced-motion","active-run","narrow-controls","composer","selection-slide","click-press","click-release","mode-anchor","mode-full","members-anchor","library-anchor","mode-short","scope-full","inspector-private","inspector-group","inspector-narrow"};
          handlers["ui341Capture"]=async a=>{
            string name=Str(a,"screen");if(!motionShots.Contains(name))throw new Exception("未知隔离动效截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","ui341-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
          handlers["ui341Pointer"]=async a=>{
            // Native event injection is exclusively inside this isolated test WebView, never the desktop.
            string stage=Str(a,"stage");
            if(stage!="mouseMoved"&&stage!="mousePressed"&&stage!="mouseReleased")throw new Exception("未知隔离指针动作。");
            double x=Convert.ToDouble(a["x"]),y=Convert.ToDouble(a["y"]);
            if(Double.IsNaN(x)||Double.IsInfinity(x)||Double.IsNaN(y)||Double.IsInfinity(y)||x<0||y<0||x>=desk.ClientSize.Width||y>=desk.ClientSize.Height)
              throw new Exception("隔离指针坐标超出本机测试页面。");
            await w.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent",js.Serialize(new{type=stage,x=x,y=y,button=stage=="mouseMoved"?"none":"left",buttons=stage=="mousePressed"?1:0,clickCount=stage=="mouseMoved"?0:1}));
            return true;
          };
          handlers["ui341Key"]=async a=>{
            string key=Str(a,"key"),stage=Str(a,"stage");
            if((key!="Escape"&&key!="Space"&&key!="Enter"&&key!="Tab")||(stage!="keyDown"&&stage!="keyUp"))throw new Exception("未知隔离键盘动作。");
            int vk=key=="Escape"?27:key=="Space"?32:key=="Enter"?13:9;
            await w.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent",js.Serialize(new{type=stage,key=key=="Space"?" ":key,code=key,windowsVirtualKeyCode=vk,nativeVirtualKeyCode=vk}));
            return true;
          };
          handlers["ui341Motion"]=async a=>{
            string value=Str(a,"value");
            if(value!="reduce"&&value!="no-preference")throw new Exception("未知隔离动效偏好。");
            await w.CallDevToolsProtocolMethodAsync("Emulation.setEmulatedMedia","{\"features\":[{\"name\":\"prefers-reduced-motion\",\"value\":\""+value+"\"}]}");
            return true;
          };
        }
        // 3.4.16 isolated narrow-window and account-scope accessibility evidence.
        if(test&&(ui3416||ui400)){
          var names=new HashSet<string>(StringComparer.Ordinal){"account-search","account-selection","drawer-child","drawer-closed","drawer-resize","drawer-main","search","selection","drawer320","drawer390","resized","shell400-new","shell400-workspaces","accounts400-overview","accounts400-filtered","accounts400-narrow","workspace-wide","chat-detail","menu","narrow","sessions400-list","sessions400-archive","sessions400-narrow","official410-wide","official410-narrow","official410-group","official410-legacy","official411-rows","official411-stale","official412-rows","official412-stale","official412-retry","official412-renew"};
          handlers["ui3416Capture"]=async a=>{
            string name=Str(a,"screen");if(!names.Contains(name))throw new Exception("未知隔离截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","ui3416-"+name+".png")))await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
          handlers["ui3416Resize"]=async a=>{
            string preset=Str(a,"preset");
            if(preset=="320"||preset=="w320"||preset=="390"||preset=="w390"||(ui400&&(preset=="review"||(refactorMode=="--official410"&&preset=="left-wide")))){
              // CSS-pixel calibration is restricted to this synthetic shell. Windows
              // nonclient dimensions and system DPI can differ from WebView CSS px.
              int targetW=preset=="left-wide"?2048:preset=="review"?1366:(preset=="320"||preset=="w320")?320:390,targetH=targetW==2048?1024:targetW==1366?768:targetW==320?610:660;
              MinimumSize=new Size(240,280);
              for(int attempt=0;attempt<3;attempt++){
                double cssW=Convert.ToDouble(js.DeserializeObject(await w.ExecuteScriptAsync("window.innerWidth"))),cssH=Convert.ToDouble(js.DeserializeObject(await w.ExecuteScriptAsync("window.innerHeight")));
                if(cssW<=0||cssH<=0)throw new Exception("隔离窗口未就绪。");
                double sx=desk.ClientSize.Width/cssW,sy=desk.ClientSize.Height/cssH;
                if(sx<0.5||sx>4||sy<0.5||sy>4)throw new Exception("隔离窗口DPI异常。");
                if(Math.Abs(cssW-targetW)<=3&&Math.Abs(cssH-targetH)<=5)break;
                ClientSize=new Size((int)Math.Round(targetW*sx),(int)Math.Round(targetH*sy));
                await Task.Delay(220);
              }
            }
            else if(preset=="normal"){MinimumSize=new Size(500,500);Size=new Size(1320,870);}
            else if(preset=="wide"){MinimumSize=new Size(500,500);Size=new Size(1800,1000);}
            else throw new Exception("未知隔离窗口尺寸。");
            await Task.Delay(200);
            return new{width=desk.ClientSize.Width,height=desk.ClientSize.Height,cssWidth=Convert.ToDouble(js.DeserializeObject(await w.ExecuteScriptAsync("window.innerWidth"))),cssHeight=Convert.ToDouble(js.DeserializeObject(await w.ExecuteScriptAsync("window.innerHeight")))};
          };
          handlers["ui3416Key"]=async a=>{
            string key=Str(a,"key"),stage=Str(a,"stage");
            bool shortcut=ui400&&(key=="CtrlK"||key=="CtrlShiftN"||key=="CtrlShiftA");
            if((key!="Escape"&&key!="Space"&&key!="Enter"&&key!="Tab"&&key!="ShiftTab"&&!shortcut&&!(ui400&&(key=="End"||key=="Home"||key=="ArrowDown"||key=="ArrowUp")))||(stage!="keyDown"&&stage!="keyUp"))throw new Exception("未知隔离键盘动作。");
            bool shift=key=="ShiftTab"||key=="CtrlShiftN"||key=="CtrlShiftA";
            string keyCode=key=="CtrlK"?"KeyK":key=="CtrlShiftN"?"KeyN":key=="CtrlShiftA"?"KeyA":key=="ShiftTab"?"Tab":key;
            if(shortcut)key=key=="CtrlK"?"k":key=="CtrlShiftN"?"N":"A";else if(shift)key="Tab";
            int vk=shortcut?Char.ToUpperInvariant(key[0]):key=="Escape"?27:key=="Space"?32:key=="Enter"?13:key=="End"?35:key=="Home"?36:key=="ArrowDown"?40:key=="ArrowUp"?38:9;
            string text=stage=="keyDown"?(key=="Enter"?"\r":key=="Space"?" ":""):"";
            await w.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent",js.Serialize(new{type=stage,key=key=="Space"?" ":key,code=keyCode,windowsVirtualKeyCode=vk,nativeVirtualKeyCode=vk,modifiers=(shift?8:0)+(shortcut?2:0),text=text,unmodifiedText=text}));
            return true;
          };
        }
        // Independent local quota display/storage verification, no actual account network.
        if(test&&quota341){
          var quotaShots=new HashSet<string>(StringComparer.Ordinal){"unknown","detail","editor","manual","stale","provider","narrow","narrow-editor"};
          handlers["quota341Capture"]=async a=>{
            string name=Str(a,"screen");if(!quotaShots.Contains(name))throw new Exception("未知隔离额度截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota341-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        // 3.4.2: fixed synthetic evidence only. No live-account screenshot or arbitrary path.
        if(test&&quota342){
          var shots=new HashSet<string>(StringComparer.Ordinal){"official","stale","manual"};
          handlers["quota342Capture"]=async a=>{
            string name=Str(a,"screen");if(!shots.Contains(name))throw new Exception("未知隔离官网额度截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota342-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        // 3.4.3: safe fixed synthetic screenshots only, no production/private UI capture.
        if(test&&quota343){
          var names=new HashSet<string>(StringComparer.Ordinal){"queued","failed","official"};
          handlers["quota343Capture"]=async a=>{
            string name=Str(a,"screen");if(!names.Contains(name))throw new Exception("未知隔离自动额度截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota343-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        // 3.4.4 fixed synthetic images only; no production screenshot capability.
        if(test&&quota344){
          var names=new HashSet<string>(StringComparer.Ordinal){"proof","failure","official"};
          handlers["quota344Capture"]=async a=>{
            string name=Str(a,"screen");if(!names.Contains(name))throw new Exception("未知隔离绑定证明截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota344-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        // 3.4.5 synthetic images only; the production profile has no capture handler.
        if(test&&quota345){
          var names=new HashSet<string>(StringComparer.Ordinal){"diagnostic","login","official"};
          handlers["quota345Capture"]=async a=>{
            string name=Str(a,"screen");if(!names.Contains(name))throw new Exception("未知隔离诊断截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota345-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        if(test&&quota346){
          var names=new HashSet<string>(StringComparer.Ordinal){"bound","guard","official"};
          handlers["quota346Capture"]=async a=>{
            string name=Str(a,"screen");if(!names.Contains(name))throw new Exception("未知隔离同页截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota346-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        if(test&&quota347){
          var names=new HashSet<string>(StringComparer.Ordinal){"observed","fallback","guard","query-private","query-group","query-narrow","breakdown-private","breakdown-group","breakdown-narrow"};
          handlers["quota347Capture"]=async a=>{
            string name=Str(a,"screen");if(!names.Contains(name))throw new Exception("未知隔离订阅读取截图名称。");
            using(var f=File.Create(Path.Combine(root,"build","quota347-"+name+".png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
            return true;
          };
        }
        string code="";
        foreach(var fn in new[]{"base","messages","sessions40","private404Outcome","privateSessions","ui","flow","groups","actions","history","advanced","files","accounts","backup","removal","batch","batchUI","delivery","resources","collaboration","topics","reading","providers","seal","transfer","performance","taskRuntime","dispatch31","project32","artifact32","roles32","workflows32","adapters33","template33","resource33","history33","shell40","workspace40"})
          code+=Environment.NewLine+Asset(fn+".js");
        if(test)code+=Environment.NewLine+Asset("verify.js")+Environment.NewLine+Asset("upgrade.js")+Environment.NewLine+Asset("recovery301.js")+Environment.NewLine+Asset("runtime31.js")+Environment.NewLine+Asset("recovery31Compat.js")+Environment.NewLine+Asset("product32.js")+Environment.NewLine+Asset("product32Compat.js")+Environment.NewLine+Asset("product33.js")+Environment.NewLine+Asset("product33Compat.js")+Environment.NewLine+Asset("ui340.js")+Environment.NewLine+Asset("ui341.js")+Environment.NewLine+Asset("quota341-ui.js")+Environment.NewLine+Asset("quota342-ui.js")+Environment.NewLine+Asset("quota343-ui.js")+Environment.NewLine+Asset("quota344-ui.js")+Environment.NewLine+Asset("quota345-ui.js")+Environment.NewLine+Asset("quota346-ui.js")+Environment.NewLine+Asset("quota347-ui.js")+Environment.NewLine+Asset("private3415-ui.js")+Environment.NewLine+Asset("private402-native-ui.js");
        if(test&&direct404)code+=Environment.NewLine+Asset("direct404-ui.js");
        if(test&&private403)code+=Environment.NewLine+Asset("side403-ui.js");
        if(mode=="--private3415-storage")code+=Environment.NewLine+Asset("private3415-storage.js");
        if(test&&ui3416)code+=Environment.NewLine+Asset("ui3416-ui.js");
        if(test&&ui400){
          string testAsset=refactorMode=="--sessions400"?"sessions40-ui.js":refactorMode.Substring(2)+"-ui.js";
          code+=Environment.NewLine+Asset(testAsset);
        }
        code+=Environment.NewLine+Asset("official410.js");
        string shell="<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'\"><style>"+Asset("style.css")+Asset("shell40.css")+Asset("sessions40.css")+Asset("v4.accounts.css")+Asset("workspace40.css")+Asset("v4.settings.css")+Asset("official410.css")+MuseStyle()+"</style><body>"+Asset("body.html")+"<script>"+code+"</script></body></html>";
        // Only the desk view has this in-memory origin. Account pages use their own WebViews.
        w.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        w.WebResourceRequested+=(s,e)=>{
          if(e.Request.Uri==ShellUrl&&e.ResourceContext==CoreWebView2WebResourceContext.Document)
            e.Response=env.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(shell)),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
          else e.Response=env.CreateWebResourceResponse(null,403,"Blocked","Cache-Control: no-store");
        };
        w.Navigate(ShellUrl);
      }catch(Exception ex){if(test)Finish("FAIL "+ex);else {MessageBox.Show(ex is WebView2RuntimeNotFoundException?RuntimeHelp:ex.Message,"MuseHub 启动失败");Close();}}
    };
  }
}
