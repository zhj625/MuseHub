using System;
using System.IO;
using System.Windows.Forms;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using Obj=System.Collections.Generic.Dictionary<string,object>;
partial class Hub {
  static string FileKey(string key){
    if(!Regex.IsMatch(key,"^[a-f0-9]{32}$"))throw new Exception("附件编号无效。");
    return Path.Combine(data,"files",key+".bin");
  }
  static string CleanName(string name){
    if(Path.GetFileName(name)!=name||!Regex.IsMatch(name,@"\.(png|jpe?g|webp|gif|pdf|docx?|xlsx?|csv|txt|md)$",RegexOptions.IgnoreCase))throw new Exception("请选图片、PDF、Word、Excel 或文本。");
    return name;
  }
  static object PutFile(string name,byte[] bytes){
    CleanName(name);
    if(bytes.Length==0||bytes.Length>8388608)throw new Exception("请选择 8 MB 以内的非空文件。");
    string key=Guid.NewGuid().ToString("N");
    Directory.CreateDirectory(Path.Combine(data,"files"));
    File.WriteAllBytes(FileKey(key),ProtectedData.Protect(bytes,null,DataProtectionScope.CurrentUser));
    return new{key=key,name=name,size=bytes.Length};
  }
  static byte[] ReadAttachment(string key){
    string p=FileKey(key);
    if(!File.Exists(p))throw new Exception("本机没有这个附件副本，请重新选择。");
    return ProtectedData.Unprotect(File.ReadAllBytes(p),null,DataProtectionScope.CurrentUser);
  }
  void Files(){
    handlers["pickFile"]=a=>{
      using(var d=new OpenFileDialog{Filter="图片和文档|*.png;*.jpg;*.jpeg;*.gif;*.webp;*.pdf;*.doc;*.docx;*.xls;*.xlsx;*.txt;*.csv;*.md",CheckFileExists=true}){
        if(d.ShowDialog(this)!=DialogResult.OK)return Task.FromResult<object>(null);
        if(new FileInfo(d.FileName).Length>8388608)throw new Exception("单个附件上限 8 MB。");
        return Task.FromResult(PutFile(d.SafeFileName,File.ReadAllBytes(d.FileName)));
      }
    };
    handlers["saveFile"]=a=>{
      var bytes=ReadAttachment(Str(a,"key"));
      using(var d=new SaveFileDialog{FileName=CleanName(Str(a,"name"))}){
        if(d.ShowDialog(this)!=DialogResult.OK)return Task.FromResult<object>(false);
        File.WriteAllBytes(d.FileName,bytes);return Task.FromResult<object>(true);
      }
    };
    handlers["attach"]=async a=>{
      string id=Key(a);Private403Binding side;
      if(private403Bindings.TryGetValue(id,out side)&&!side.Allocated)throw new Exception("请先发送一条纯文字消息确认此独立侧聊，再使用附件。已保留附件。");
      await CheckDestination(id);
      if(!tokens.ContainsKey(id))throw new Exception("请先接入对话。");
      var name=CleanName(Str(a,"name"));
      var raw=ReadAttachment(Str(a,"key"));
      return await PageAction(id,"file",new{token=tokens[id],name=name,bytes=Convert.ToBase64String(raw)});
    };
    if(fixture)handlers["fixtureFile"]=a=>Task.FromResult(PutFile("unit-test.txt",System.Text.Encoding.UTF8.GetBytes("sample")));
  }
}
