using System;
using System.IO;
using System.Text;
using System.Collections;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Obj=System.Collections.Generic.Dictionary<string,object>;
partial class Hub {
  static readonly Regex snapshotKey=new Regex(@"\A[0-9]{8}-[0-9]{6}-[a-f0-9]{10}(-m1)?\z");
  static readonly Regex attachmentName=new Regex(@"\A[a-f0-9]{32}\.bin\z");
  static string SafeDirectory(string dir){
    if(Directory.Exists(dir)&&(File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)
      throw new Exception("备份目录不能是链接。");
    return dir;
  }
  static string Snapshot(string key){
    if(!snapshotKey.IsMatch(key))throw new Exception("无效的备份名称。");
    return SafeDirectory(Path.Combine(SafeDirectory(Path.Combine(data,"backups")),key));
  }
  static string HashFile(string path,long max){
    CheckRegularFile(path,max);
    using(var sha=SHA256.Create())using(var f=File.OpenRead(path))
      return f.Length.ToString(System.Globalization.CultureInfo.InvariantCulture)+":"+BitConverter.ToString(sha.ComputeHash(f)).Replace("-","").ToLowerInvariant();
  }
  static string[] AttachmentFiles(string dir){
    SafeDirectory(dir);
    if(!Directory.Exists(dir))return new string[0];
    var paths=Directory.GetFiles(dir,"*.bin");
    foreach(var file in paths){
      if(!attachmentName.IsMatch(Path.GetFileName(file)))throw new Exception("备份附件编号异常。");
      CheckRegularFile(file,9*1024*1024);
    }
    return paths;
  }
  static void CollectRefs(object value,HashSet<string> refs){
    var obj=value as IDictionary<string,object>;
    if(obj!=null){
      object key;
      if(obj.TryGetValue("key",out key)&&obj.ContainsKey("name")&&obj.ContainsKey("size")&&Regex.IsMatch(Convert.ToString(key),@"\A[a-f0-9]{32}\z"))
        refs.Add(Convert.ToString(key)+".bin");
      foreach(var child in obj.Values)CollectRefs(child,refs);
      return;
    }
    var list=value as IEnumerable;
    if(list!=null&&!(value is string))foreach(var child in list)CollectRefs(child,refs);
  }
  static HashSet<string> StateRefs(string json){
    var parsed=js.DeserializeObject(json) as IDictionary<string,object>;
    if(parsed==null||!parsed.ContainsKey("accounts"))throw new Exception("备份状态结构无效。");
    var refs=new HashSet<string>(StringComparer.Ordinal);
    CollectRefs(parsed,refs);return refs;
  }
  static void ValidateStateRefs(string json,HashSet<string> names){
    foreach(var file in StateRefs(json))if(!names.Contains(file))throw new Exception("备份缺少所引用的附件。");
  }
  sealed class VerifiedSnapshot{
    public string Json;
    public bool Manifest;
    public string Stamp;
    public string[] Files;
  }
  static VerifiedSnapshot VerifySnapshot(string key){
    string folder=Snapshot(key),state=Path.Combine(folder,"state.bin"),manifest=Path.Combine(folder,"manifest.bin");
    var result=new VerifiedSnapshot{Json=ReadProtectedState(state),Manifest=key.EndsWith("-m1",StringComparison.Ordinal)||File.Exists(manifest),Files=AttachmentFiles(Path.Combine(folder,"files"))};
    var names=new HashSet<string>(StringComparer.Ordinal);
    var actual=new Dictionary<string,string>(StringComparer.Ordinal);
    actual["state.bin"]=HashFile(state,31*1024*1024);
    foreach(var file in result.Files){
      string name=Path.GetFileName(file);
      // DPAPI also authenticates the ciphertext for legacy snapshots without a manifest.
      var plain=ProtectedData.Unprotect(File.ReadAllBytes(file),null,DataProtectionScope.CurrentUser);
      if(plain.Length==0||plain.Length>8388608)throw new Exception("备份附件内容异常。");
      names.Add(name);actual["files/"+name]=HashFile(file,9*1024*1024);
    }
    if(result.Manifest){
      CheckRegularFile(manifest,16*1024*1024);
      var expected=js.Deserialize<Dictionary<string,string>>(StrictUtf8.GetString(ProtectedData.Unprotect(File.ReadAllBytes(manifest),null,DataProtectionScope.CurrentUser)));
      if(expected==null||expected.Count!=actual.Count)throw new Exception("备份完整性清单不匹配。");
      foreach(var pair in actual){
        string hash;if(!expected.TryGetValue(pair.Key,out hash)||hash!=pair.Value)throw new Exception("备份完整性校验失败。");
      }
    }
    ValidateStateRefs(result.Json,names);
    var ordered=new SortedDictionary<string,string>(actual,StringComparer.Ordinal);
    using(var sha=SHA256.Create())result.Stamp=BitConverter.ToString(sha.ComputeHash(StrictUtf8.GetBytes(js.Serialize(ordered)))).Replace("-","").ToLowerInvariant();
    return result;
  }
  static string CreateSnapshot(string state,string files){
    string json=ReadProtectedState(state);
    string key=DateTime.Now.ToString("yyyyMMdd-HHmmss")+"-"+Guid.NewGuid().ToString("N").Substring(0,10)+"-m1";
    string path=Snapshot(key);Directory.CreateDirectory(path);
    string tmp=Path.Combine(path,"state.tmp");
    File.Copy(state,tmp,false);
    var manifest=new Dictionary<string,string>(StringComparer.Ordinal);
    manifest["state.bin"]=HashFile(tmp,31*1024*1024);
    var names=new HashSet<string>(StringComparer.Ordinal);
    string dest=Path.Combine(path,"files");
    foreach(var file in AttachmentFiles(files)){
      string name=Path.GetFileName(file);
      var plain=ProtectedData.Unprotect(File.ReadAllBytes(file),null,DataProtectionScope.CurrentUser);
      if(plain.Length==0||plain.Length>8388608)throw new Exception("本机附件内容异常。");
      Directory.CreateDirectory(dest);
      var target=Path.Combine(dest,name);File.Copy(file,target,false);
      names.Add(name);manifest["files/"+name]=HashFile(target,9*1024*1024);
    }
    ValidateStateRefs(json,names);
    WriteDurable(Path.Combine(path,"manifest.bin"),ProtectedData.Protect(StrictUtf8.GetBytes(js.Serialize(manifest)),null,DataProtectionScope.CurrentUser));
    // state.bin is the last publication marker; incomplete snapshots are never listed.
    File.Move(tmp,Path.Combine(path,"state.bin"));
    return key;
  }
  static void ArchiveUnreadable(string state){
    string legacy=Path.Combine(data,"desk.dat");
    string archive=SafeDirectory(Path.Combine(data,"recovery"));
    Directory.CreateDirectory(archive);
    string folder=Path.Combine(archive,DateTime.Now.ToString("yyyyMMdd-HHmmss")+"-"+Guid.NewGuid().ToString("N"));
    Directory.CreateDirectory(folder);
    foreach(var file in new[]{state,legacy}){
      if(Directory.Exists(file))throw new Exception("原状态路径异常，无法安全归档。");
      if(!File.Exists(file))continue;
      if((File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0)throw new Exception("原状态文件不能是链接。");
      File.Copy(file,Path.Combine(folder,Path.GetFileName(file)),false);
    }
  }
  static void RestoreVerified(string state,string files,VerifiedSnapshot snap,string json,bool recovery){
    // Never overwrite existing attachments. Validate every conflict before changing any persistent state.
    SafeDirectory(files);
    var existing=new HashSet<string>(StringComparer.Ordinal);
    foreach(var file in AttachmentFiles(files))existing.Add(Path.GetFileName(file));
    var additions=new List<string>();
    foreach(var file in snap.Files){
      var name=Path.GetFileName(file);var target=Path.Combine(files,name);
      if(File.Exists(target)){
        if(HashFile(target,9*1024*1024)!=HashFile(file,9*1024*1024))throw new Exception("已有附件与备份不一致，不会覆盖。");
      }else{
        if(Directory.Exists(target))throw new Exception("附件路径异常，不会覆盖。");
        additions.Add(file);existing.Add(name);
      }
    }
    ValidateStateRefs(json,existing);
    var protectedState=ProtectState(json);
    if(recovery)ArchiveUnreadable(state);else CreateSnapshot(state,files);
    var created=new List<string>();
    try{
      if(additions.Count>0)Directory.CreateDirectory(files);
      foreach(var file in additions){
        var target=Path.Combine(files,Path.GetFileName(file));
        // Copy through a uniquely named temporary file, then publish without overwrite.
        var temp=target+"."+Guid.NewGuid().ToString("N")+".tmp";
        try{
          File.Copy(file,temp,false);
          if(HashFile(temp,9*1024*1024)!=HashFile(file,9*1024*1024))throw new Exception("附件暂存校验失败。");
          File.Move(temp,target);created.Add(target);
        }finally{if(File.Exists(temp))File.Delete(temp);}
      }
      CommitState(state,protectedState);
    }catch{
      // Only clean up paths published by this restore, never existing attachments.
      foreach(var file in created)try{File.Delete(file);}catch{}
      throw;
    }
  }
  void Backup(string state){
    string dir=Path.Combine(data,"backups"),files=Path.Combine(data,"files");
    handlers["backupCreate"]=a=>Task.FromResult<object>(CreateSnapshot(state,files));
    handlers["backupList"]=a=>{
      var names=new List<string>();
      if(Directory.Exists(SafeDirectory(dir)))foreach(string folder in Directory.GetDirectories(dir)){
        string key=Path.GetFileName(folder);
        if(!snapshotKey.IsMatch(key)||(File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)continue;
        if(File.Exists(Path.Combine(Snapshot(key),"state.bin")))names.Add(key);
      }
      names.Sort(StringComparer.Ordinal);names.Reverse();return Task.FromResult<object>(names);
    };
    handlers["backupRead"]=a=>Task.FromResult<object>(VerifySnapshot(Str(a,"key")).Json);
    handlers["backupPreview"]=a=>{
      var snap=VerifySnapshot(Str(a,"key"));
      return Task.FromResult<object>(new{json=snap.Json,manifest=snap.Manifest,attachments=snap.Files.Length,stamp=snap.Stamp});
    };
    handlers["backupRestore"]=a=>{
      if(active)throw new Exception("请先停止当前任务。");
      var snap=VerifySnapshot(Str(a,"key"));
      string expected=Str(a,"stamp");
      if((!test&&expected.Length==0)||(expected.Length!=0&&expected!=snap.Stamp))throw new Exception("备份在预览后发生变化，请重新预览。");
      bool recovery=Str(a,"recovery")=="1";
      string json=Str(a,"json");
      // Startup recovery must restore the exact verified snapshot, never a guessed merge.
      if(recovery)json=snap.Json;
      else if(!stateLoaded||stateLoadFailed)throw new Exception("当前状态未加载，请在启动恢复中操作。");
      int restoredVersion=SupportedStateVersion(json);
      int floor=stateFormatFloor;
      // If recovery was entered after a renderer/schema error, the readable original
      // still establishes a version floor. A truly corrupt original is archived by
      // RestoreVerified; this must remain an explicit recovery, never a normal downgrade.
      if(recovery&&File.Exists(state)){
        try{floor=Math.Max(floor,StateFormatVersion(ReadProtectedState(state)));}
        catch{/* Unreadable original is separately archived before any explicit recovery. */}
      }
      if((!recovery&&restoredVersion<floor)||(recovery&&floor>=4&&restoredVersion<floor))
        throw new Exception("不能以旧备份覆盖新版独立私聊数据。请保留原记录，使用兼容版本恢复。");
      RestoreVerified(state,files,snap,json,recovery);
      // A restored account identity must not retain an obsolete native direct controller.
      // Close views only after the verified atomic commit; profile/login storage stays untouched.
      DirectReleaseAll();
      stateFormatFloor=recovery&&floor<4?restoredVersion:Math.Max(floor,restoredVersion);
      tokens.Clear();stateLoaded=true;stateLoadFailed=false;
      return Task.FromResult<object>(true);
    };
    // Legacy RPC remains available but never bypasses verified atomic restore.
    handlers["backupFiles"]=a=>{throw new Exception("请使用完整备份恢复流程。");};
    handlers["detach"]=a=>{tokens.Clear();return Task.FromResult<object>(true);};
    if(mode=="--storage301"||mode=="--private3415-storage")Storage301Fixtures(state,files);
  }
  void Storage301Fixtures(string state,string files){
    handlers["storageFixture"]=a=>{
      string action=Str(a,"action");
      if(action=="fixtureAttachment")return Task.FromResult(PutFile("storage-fixture.txt",new byte[]{1,4,9}));
      else if(action=="failNextCommit")failCommit301=true;
      else if(action=="attachmentExists")return Task.FromResult<object>(File.Exists(FileKey(Str(a,"file"))));
      else if(action=="deleteAttachment")File.Delete(FileKey(Str(a,"file")));
      else if(action=="malformedState")CommitState(state,ProtectState("{broken"));
      else if(action=="nonObjectState")CommitState(state,ProtectState("[1]"));
      else if(action=="corruptState")File.WriteAllBytes(state,new byte[]{1,2,3});
      else if(action=="missingState"){if(File.Exists(state))File.Delete(state);priorDataPresent=true;}
      else if(action=="stateBytes")return Task.FromResult<object>(File.Exists(state)?Convert.ToBase64String(File.ReadAllBytes(state)):"");
      else if(action=="legacy"){
        string key=DateTime.Now.ToString("yyyyMMdd-HHmmss")+"-abcdef0123";
        var folder=Snapshot(key);Directory.CreateDirectory(folder);
        File.Copy(state,Path.Combine(folder,"state.bin"),false);
        foreach(var file in AttachmentFiles(files)){
          string d=Path.Combine(folder,"files");Directory.CreateDirectory(d);File.Copy(file,Path.Combine(d,Path.GetFileName(file)),false);
        }
        return Task.FromResult<object>(key);
      }else if(action=="removeManifest")File.Delete(Path.Combine(Snapshot(Str(a,"key")),"manifest.bin"));
      else if(action=="corruptBackup")File.WriteAllBytes(Path.Combine(Snapshot(Str(a,"key")),"state.bin"),new byte[]{1,2,3});
      else if(action=="removeAttachment"){
        var paths=AttachmentFiles(Path.Combine(Snapshot(Str(a,"key")),"files"));if(paths.Length==0)throw new Exception("fixture missing attachment");File.Delete(paths[0]);
      }else if(action=="conflictAttachment"){
        var paths=AttachmentFiles(files);if(paths.Length==0)throw new Exception("fixture missing attachment");
        File.WriteAllBytes(paths[0],ProtectedData.Protect(new byte[]{7,8,9},null,DataProtectionScope.CurrentUser));
      }else throw new Exception("invalid storage fixture");
      return Task.FromResult<object>(true);
    };
  }
}