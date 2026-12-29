using System;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;

partial class Hub {
  const string PacketPattern=@"MH01\.[A-Za-z0-9+/]{60,}={0,2}";
  void Transfers(){
    var fixturePath=Path.Combine(data,"offline-fixture.html");
    if(upgrade)handlers["testReader"]=async a=>{
      using(var reader=new Microsoft.Web.WebView2.WinForms.WebView2{Width=375,Height=660}){
        Controls.Add(reader);
        await reader.EnsureCoreWebView2Async(env);
        var browser=reader.CoreWebView2;
        browser.Settings.AreHostObjectsAllowed=false;browser.Settings.IsWebMessageEnabled=false;
        var loaded=new TaskCompletionSource<bool>();
        browser.NavigationCompleted+=(s,e)=>loaded.TrySetResult(e.IsSuccess);
        browser.Navigate(new Uri(fixturePath).AbsoluteUri);
        if(!await loaded.Task)throw new Exception("offline navigation");
        await browser.ExecuteScriptAsync(@"(async()=>{
          el('password').value='wrong';await el('unlock').onclick();
          if(!el('error').textContent||!el('opened').hidden)return;
          el('password').value='Testing-Handoff-2026';await el('unlock').onclick();
          if(el('opened').hidden||!el('body').textContent.includes('独立答复')||el('password').value)return;
          el('lock').click();window.readerPassed=el('opened').hidden&&el('body').textContent==='';
        })()");
        for(int i=0;i<80;i++){
          await Task.Delay(60);
          if(await browser.ExecuteScriptAsync("window.readerPassed===true")=="true")return true;
        }
        return false;
      }
    };
    handlers["saveTransfer"]=a=>{
      var packet=Str(a,"packet");
      if(packet.Length>4000200||!Regex.IsMatch(packet,@"\A"+PacketPattern+@"\z"))throw new Exception("加密文件格式无效。");
      var html=Asset("viewer.html").Replace("__SEAL__",Asset("seal.js")).Replace("__PACKET__",packet);
      string path=fixturePath;
      if(!test){
        using(var d=new SaveFileDialog{Filter="加密会话网页|*.html",DefaultExt="html",FileName="MuseHub-"+DateTime.Now.ToString("yyyyMMdd-HHmmss")+".html"}){
          if(d.ShowDialog(this)!=DialogResult.OK)return Task.FromResult<object>(false);
          path=d.FileName;
          if(!path.EndsWith(".html",StringComparison.OrdinalIgnoreCase)||Path.GetFullPath(path).StartsWith(data+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))
            throw new Exception("请将 HTML 文件保存在应用数据目录之外。");
        }
      }
      File.WriteAllText(path,html,new UTF8Encoding(false));
      return Task.FromResult<object>(true);
    };
    handlers["openTransfer"]=a=>{
      string path=fixturePath;
      if(!test){
        using(var d=new OpenFileDialog{Filter="MuseHub 加密会话|*.html",CheckFileExists=true}){
          if(d.ShowDialog(this)!=DialogResult.OK)return Task.FromResult<object>(null);
          path=d.FileName;
        }
      }
      if(new FileInfo(path).Length>4200000)throw new Exception("交接文件过大。");
      // The host only reads the encrypted envelope and never opens imported HTML in a WebView.
      string text=File.ReadAllText(path,Encoding.UTF8);
      var m=Regex.Match(text,"<script type=\"application/octet-stream\" id=\"mhdata\">("+PacketPattern+")</script>");
      if(!m.Success)throw new Exception("未识别到加密交接内容。");
      return Task.FromResult<object>(m.Groups[1].Value);
    };
  }
}
