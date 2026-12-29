using System;
using System.IO;
using System.Text;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
partial class Hub {
  static readonly Regex snapshotKey=new Regex(@"\A[0-9]{8}-[0-9]{6}-[a-f0-9]{10}\z");
  static string SafeDirectory(string dir){
    if(Directory.Exists(dir)&&(File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)
      throw new Exception("备份目录不能是链接。");
    return dir;
  }
  static string Snapshot(string key){
    if(!snapshotKey.IsMatch(key))throw new Exception("无效的备份名称。");
    return SafeDirectory(Path.Combine(SafeDirectory(Path.Combine(data,"backups")),key));
  }
  static void CopyAttachments(string from,string to,bool restore){
    SafeDirectory(from);SafeDirectory(to);
    if(!Directory.Exists(from))return;
    Directory.CreateDirectory(to);
    foreach(var file in Directory.GetFiles(from,"*.bin")){
      string name=Path.GetFileName(file);
      if(!Regex.IsMatch(name,@"\A[a-f0-9]{32}\.bin\z")||(File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0)continue;
      var target=Path.Combine(to,name);
      if(restore&&File.Exists(target))continue;
      if(new FileInfo(file).Length>9*1024*1024)throw new Exception("附件大小异常。");
      File.Copy(file,target,false);
    }
  }
  void Backup(string state){
    string dir=Path.Combine(data,"backups"),files=Path.Combine(data,"files");
    handlers["backupCreate"]=a=>{
      string key=DateTime.Now.ToString("yyyyMMdd-HHmmss")+"-"+Guid.NewGuid().ToString("N").Substring(0,10);
      string path=Snapshot(key);Directory.CreateDirectory(path);
      File.Copy(state,Path.Combine(path,"state.tmp"),false);
      CopyAttachments(files,Path.Combine(path,"files"),false);
      File.Move(Path.Combine(path,"state.tmp"),Path.Combine(path,"state.bin"));
      return Task.FromResult<object>(key);
    };
    handlers["backupList"]=a=>{
      var names=new List<string>();
      if(Directory.Exists(SafeDirectory(dir)))foreach(string folder in Directory.GetDirectories(dir)){
        string key=Path.GetFileName(folder);
        if(snapshotKey.IsMatch(key)&&File.Exists(Path.Combine(Snapshot(key),"state.bin")))names.Add(key);
      }
      names.Sort(StringComparer.Ordinal);names.Reverse();return Task.FromResult<object>(names);
    };
    handlers["backupRead"]=a=>{
      string path=Path.Combine(Snapshot(Str(a,"key")),"state.bin");
      if(new FileInfo(path).Length>31*1024*1024||(File.GetAttributes(path)&FileAttributes.ReparsePoint)!=0)throw new Exception("备份文件异常。");
      var bytes=ProtectedData.Unprotect(File.ReadAllBytes(path),null,DataProtectionScope.CurrentUser);
      return Task.FromResult<object>(Encoding.UTF8.GetString(bytes));
    };
    handlers["backupFiles"]=a=>{
      CopyAttachments(Path.Combine(Snapshot(Str(a,"key")),"files"),files,true);
      return Task.FromResult<object>(true);
    };
    handlers["detach"]=a=>{tokens.Clear();return Task.FromResult<object>(true);};
  }
}
