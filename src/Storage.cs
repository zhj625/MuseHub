using System;
using System.IO;
using System.Collections;
using System.Collections.Generic;
using System.Text;
using System.Security.Cryptography;
using System.Threading.Tasks;
using System.Windows.Forms;
partial class Hub {
  static readonly UTF8Encoding StrictUtf8=new UTF8Encoding(false,true);
  static bool stateLoaded=false, stateLoadFailed=false, failCommit301=false;
  static int stateFormatFloor=2;
  // Native validation prevents a stale/corrupt renderer from downgrading newer persisted state.
  static int StateFormatVersion(string json){
    var obj=js.DeserializeObject(json) as IDictionary<string,object>; object accounts,v;
    if(obj==null||!obj.TryGetValue("accounts",out accounts)||!(accounts is IList))
      throw new Exception("本地状态结构无效，禁止初始化覆盖。");
    if(!obj.TryGetValue("v",out v)||v==null)return 2;
    if(!(v is int||v is long||v is decimal||v is double||v is float))
      throw new Exception("本地数据版本异常，已保留原文件。");
    decimal number=Convert.ToDecimal(v,System.Globalization.CultureInfo.InvariantCulture);
    if(number<0||number>Int32.MaxValue||number!=Decimal.Truncate(number))
      throw new Exception("本地数据版本异常，已保留原文件。");
    return Math.Max(2,(int)number);
  }
  static int SupportedStateVersion(string json){
    int v=StateFormatVersion(json);
    if(v>4)throw new Exception("本地数据版本不兼容，请使用支持该版本的 MuseHub；已保留原文件。");
    return v;
  }
  static byte[] ProtectState(string json){
    var raw=StrictUtf8.GetBytes(json);
    if(raw.Length==0||raw.Length>30*1024*1024)throw new Exception("本地记录为空或超过 30 MB，请备份后清理早期记录。");
    return ProtectedData.Protect(raw,null,DataProtectionScope.CurrentUser);
  }
  static string ReadProtectedState(string path){
    CheckRegularFile(path,31*1024*1024);
    var text=StrictUtf8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(path),null,DataProtectionScope.CurrentUser));
    if(String.IsNullOrWhiteSpace(text)||text.Trim()=="null")throw new Exception("本地状态内容为空，禁止初始化覆盖。");
    return text;
  }
  static void CheckRegularFile(string path,long max){
    var f=new FileInfo(path);
    if(!f.Exists||(f.Attributes&FileAttributes.ReparsePoint)!=0||f.Length==0||f.Length>max)
      throw new Exception("本地文件缺失、异常或不可读。");
  }
  static void WriteDurable(string path,byte[] bytes){
    using(var f=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None)){f.Write(bytes,0,bytes.Length);f.Flush(true);}
  }
  static void CommitState(string state,byte[] bytes){
    var tmp=state+"."+Guid.NewGuid().ToString("N")+".tmp";
    try{
      WriteDurable(tmp,bytes);
      if(mode=="--storage301"&&failCommit301){failCommit301=false;throw new IOException("fixture commit failure");}
      if(File.Exists(state)){
        if((File.GetAttributes(state)&FileAttributes.ReparsePoint)!=0)throw new Exception("状态文件不能是链接。");
        File.Replace(tmp,state,null);
      }else File.Move(tmp,state);
    }finally{if(File.Exists(tmp))File.Delete(tmp);}
  }
  partial void Storage(){
    string state=Path.Combine(data,"messages-v2.dat");
    string legacy=Path.Combine(data,"desk.dat");
    Backup(state);
    handlers["save"]=a=>{
      if((!test&&!stateLoaded)||stateLoadFailed)throw new Exception("本地状态尚未成功加载，禁止覆盖。");
      string json=Str(a,"json");int v=SupportedStateVersion(json);
      if(v<stateFormatFloor)throw new Exception("不能将已升级的本地数据降为旧格式，已保留原文件。");
      CommitState(state,ProtectState(json));stateFormatFloor=Math.Max(stateFormatFloor,v);
      return Task.FromResult<object>(true);
    };
    handlers["load"]=a=>{
      try{
        // Existing v2 is authoritative even when corrupt. Never fall back to older data silently.
        bool currentPresent=Directory.GetFileSystemEntries(data,Path.GetFileName(state)).Length!=0;
        bool legacyPresent=Directory.GetFileSystemEntries(data,Path.GetFileName(legacy)).Length!=0;
        string path=currentPresent?state:legacy;
        string raw;
        if(currentPresent||legacyPresent)raw=ReadProtectedState(path);
        else if(priorDataPresent||Directory.Exists(Path.Combine(data,"backups")))throw new Exception("已有本地数据但状态文件缺失，禁止初始化覆盖。");
        else raw="";
        if(raw.Length!=0){
          int version=StateFormatVersion(raw);
          stateFormatFloor=Math.Max(stateFormatFloor,version);
          if(version>4)throw new Exception("本地数据版本不兼容，请使用支持该版本的 MuseHub；已保留原文件。");
        }
        stateLoaded=true;stateLoadFailed=false;
        return Task.FromResult<object>(raw);
      }catch{stateLoadFailed=true;throw;}
    };
    handlers["storageLoadRejected"]=a=>{stateLoadFailed=true;return Task.FromResult<object>(true);};
    handlers["copy"]=a=>{Clipboard.SetText(Str(a,"text"));return Task.FromResult<object>(true);};
    handlers["export"]=a=>{
      using(var d=new SaveFileDialog{FileName="MuseHub-"+DateTime.Now.ToString("yyyyMMdd-HHmm")+".md",Filter="Markdown|*.md"}){
        if(d.ShowDialog(this)!=DialogResult.OK)return Task.FromResult<object>(false);
        File.WriteAllText(d.FileName,Str(a,"text"),new UTF8Encoding(true));return Task.FromResult<object>(true);
      }
    };
  }
}