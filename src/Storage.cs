using System;
using System.IO;
using System.Text;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Windows.Forms;
partial class Hub {
  partial void Storage(){
    string state=Path.Combine(data,"messages-v2.dat");
    string legacy=Path.Combine(data,"desk.dat");
    Backup(state);
    handlers["save"]=a=>{
      byte[] raw=Encoding.UTF8.GetBytes(Str(a,"json"));
      if(raw.Length>30*1024*1024)throw new Exception("本地记录超过 30 MB，请备份后清理早期记录。");
      var path=state+".tmp";File.WriteAllBytes(path,ProtectedData.Protect(raw,null,DataProtectionScope.CurrentUser));
      if(File.Exists(state))File.Replace(path,state,null);else File.Move(path,state);
      return Task.FromResult<object>(true);
    };
    handlers["load"]=a=>{
      string path=File.Exists(state)?state:legacy;
      return Task.FromResult<object>(File.Exists(path)?Encoding.UTF8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(path),null,DataProtectionScope.CurrentUser)):"");
    };
    handlers["copy"]=a=>{Clipboard.SetText(Str(a,"text"));return Task.FromResult<object>(true);};
    handlers["export"]=a=>{
      using(var d=new SaveFileDialog{FileName="MuseHub-"+DateTime.Now.ToString("yyyyMMdd-HHmm")+".md",Filter="Markdown|*.md"}){
        if(d.ShowDialog(this)!=DialogResult.OK)return Task.FromResult<object>(false);
        File.WriteAllText(d.FileName,Str(a,"text"),new UTF8Encoding(true));return Task.FromResult<object>(true);
      }
    };
  }
}
