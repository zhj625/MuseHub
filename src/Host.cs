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

partial class Hub : Form {
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  static readonly string root=Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,".."));
  static string mode, data, report;
  static bool upgrade;
  static bool test {get{return mode!="";}}
  [STAThread] static void Main(string[] args){
    SetProcessDPIAware();
    mode=args.Length==1 && Regex.IsMatch(args[0],@"^--(smoke|isolation|verify|probe|ui|login|recovery|batch|upgrade)$")?args[0]:"";
    data=Path.Combine(root,test?"build\\sandbox-"+Guid.NewGuid().ToString("N"):"data");
    report=Path.Combine(root,"build",test?mode.Substring(2)+".log":"last-error.log");
    upgrade=mode=="--upgrade";if(upgrade)mode="--batch";
    bool first;
    using(var gate=new Mutex(true,@"Local\MuseHubDesktop_689A"+(test?mode:""),out first)){
      if(!first){if(!test)MessageBox.Show("MuseHub 已在运行，请从任务栏切换。");else Environment.ExitCode=2;return;}
      try{
        Directory.CreateDirectory(data);
        if(test)File.WriteAllText(report,"START\n");
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Hub());
      }catch(Exception ex){if(test)File.AppendAllText(report,"FAIL "+ex.ToString());else MessageBox.Show(ex.Message,"MuseHub");Environment.ExitCode=1;}
    }
  }
  static string MuseStyle(){
    using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("MuseHub.png"))
    using(var bytes=new MemoryStream()){
      s.CopyTo(bytes);
      return ":root{--muse:url(data:image/png;base64,"+Convert.ToBase64String(bytes.ToArray())+")}";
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
      if(op=="footprint"){answer=new{mb=Environment.WorkingSet/1048576,views=tabs.Count};}
      else if(op=="busy")active=Str(a,"value")=="1";
      else if(op=="init"){answer=new{mode=upgrade?"--upgrade":mode};}
      else if(handlers.ContainsKey(op))answer=await handlers[op](a);
      else throw new Exception("该版本未启用此功能。");
      Emit(new{req=req,answer=answer});
    }catch(Exception ex){Emit(new{req=req,error=ex.Message});}
  }
  Hub(){
    Text="MuseHub   ·   消息与群聊   3.0.0";Font=new Font("Microsoft YaHei UI",9);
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
          var watchdog=new System.Windows.Forms.Timer{Interval=mode=="--login"?130000:65000};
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
        Accounts();Storage();Relay();Extra();Files();AddLoginCheck();BatchHandlers();Reading();Providers();Transfers();
        if(mode=="--ui"||mode=="--batch")handlers["capture"]=async a=>{
          using(var f=File.Create(Path.Combine(root,"build",Str(a,"screen")=="night"?"night-preview.png":Str(a,"screen")=="batch"?"batch-preview.png":Str(a,"screen")=="remove"?"remove-preview.png":Str(a,"screen")=="accounts"?"accounts-preview.png":Str(a,"screen")=="chat"?"chat-preview.png":"preview.png")))
            await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
          return true;};
        string code="";
        foreach(var fn in new[]{"base","messages","ui","flow","groups","actions","history","advanced","files","accounts","backup","removal","batch","batchUI","delivery","resources","collaboration","topics","reading","providers","seal","transfer"})
          code+=Environment.NewLine+Asset(fn+".js");
        if(test)code+=Environment.NewLine+Asset("verify.js")+Environment.NewLine+Asset("upgrade.js");
        string shell="<!doctype html><html lang='zh-CN'><meta charset='utf-8'><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'\"><style>"+Asset("style.css")+MuseStyle()+"</style><body>"+Asset("body.html")+"<script>"+code+"</script></body></html>";
        // Only the desk view has this in-memory origin. Account pages use their own WebViews.
        w.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
        w.WebResourceRequested+=(s,e)=>{
          if(e.Request.Uri==ShellUrl&&e.ResourceContext==CoreWebView2WebResourceContext.Document)
            e.Response=env.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(shell)),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
          else e.Response=env.CreateWebResourceResponse(null,403,"Blocked","Cache-Control: no-store");
        };
        w.Navigate(ShellUrl);
      }catch(Exception ex){if(test)Finish("FAIL "+ex);else {MessageBox.Show(ex.Message,"MuseHub 启动失败");Close();}}
    };
  }
}
