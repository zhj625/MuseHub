using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Obj=System.Collections.Generic.Dictionary<string,object>;

// Exactly one bounded anonymous receipt. The authorization generation is
// process-only and never part of this disk schema or its read projection.
sealed class Private404OutcomeStore {
  const string FileName="private404-outcome.json";
  const int Limit=1024;
  static readonly UTF8Encoding Utf8=new UTF8Encoding(false,true);
  static readonly HashSet<string> Phases=new HashSet<string>(StringComparer.Ordinal){"intent","wait","open","direct-nav-attempt","verified-blank","save","commit","cleanup"};
  static readonly HashSet<string> Outcomes=new HashSet<string>(StringComparer.Ordinal){"pending","before-action","open-possible","created-local","bound"};
  static readonly HashSet<string> Reasons=new HashSet<string>(StringComparer.Ordinal){"requested","waiting","busy","cancelled","timeout","unavailable","changed","blocked","invalid","auth","open-failed","route-failed","blank-unverified","verified","saving","save-failed","saved","committing","commit-failed","committed","cleanup","uncertain","receipt-write-failed","interrupted"};
  // Fixed diagnostic categories only; never store page text, selectors or identities.
  static readonly HashSet<string> DetailedReasons=new HashSet<string>(StringComparer.Ordinal){"history-present","draft-or-attachment","modal-visible","page-busy","editor-missing","editor-ambiguous","editor-unrecognized","document-loading","view-changed","lease-busy","login-visible","verification-visible"};
  readonly string dir,path,temp;
  readonly JavaScriptSerializer serializer=new JavaScriptSerializer{MaxJsonLength=Limit,RecursionLimit=4};
  string generation="";
  Receipt current;
  sealed class Receipt {
    public string Phase,Outcome,Reason;
    public bool Terminal,Dismissed;
    public long At;
    public Obj Projection(){return new Obj{{"schema",1},{"phase",Phase},{"outcome",Outcome},{"reason",Reason},{"terminal",Terminal},{"at",At},{"dismissed",Dismissed}};}
  }
  public Private404OutcomeStore(string directory){
    dir=Path.GetFullPath(directory);path=Path.Combine(dir,FileName);temp=path+".tmp";
  }
  static long Now(){return (long)(DateTime.UtcNow-new DateTime(1970,1,1,0,0,0,DateTimeKind.Utc)).TotalMilliseconds;}
  static Receipt New(string phase,string outcome,string reason,bool terminal,bool dismissed=false,long at=0){return new Receipt{Phase=phase,Outcome=outcome,Reason=reason,Terminal=terminal,Dismissed=dismissed,At=at==0?Now():at};}
  static Obj Empty(string reason){return new Obj{{"schema",1},{"phase","none"},{"outcome","none"},{"reason",reason},{"terminal",true},{"at",0L},{"dismissed",false}};}
  static int Rank(string outcome){return outcome=="bound"?3:outcome=="created-local"?2:outcome=="open-possible"?1:0;}
  static bool Allowed(string phase,string outcome,string reason){return phase!=null&&outcome!=null&&reason!=null&&Phases.Contains(phase)&&Outcomes.Contains(outcome)&&(Reasons.Contains(reason)||DetailedReasons.Contains(reason));}
  static bool TerminalReason(string reason){return reason=="busy"||reason=="cancelled"||reason=="timeout"||reason=="unavailable"||reason=="changed"||reason=="blocked"||reason=="invalid"||reason=="auth"||reason=="open-failed"||reason=="route-failed"||reason=="blank-unverified"||reason=="save-failed"||reason=="commit-failed"||reason=="cleanup"||reason=="uncertain"||reason=="receipt-write-failed"||reason=="interrupted"||DetailedReasons.Contains(reason);}
  static bool Shape(Receipt r){
    if(r==null||!Allowed(r.Phase,r.Outcome,r.Reason)||r.At<=0||r.At>Now()+300000||r.Dismissed&&!r.Terminal)return false;
    if(r.Terminal){
      if(r.Phase=="commit"&&r.Outcome=="bound"&&r.Reason=="committed")return true;
      if(!TerminalReason(r.Reason)||r.Outcome=="pending"||r.Outcome=="bound")return false;
      if(r.Phase=="cleanup")return true;
      if(r.Phase=="wait"&&r.Outcome=="before-action")return true;
      // Only a restart projection may finish a formerly pending phase; that
      // projection is written only by explicit dismissal.
      if(r.Reason!="interrupted")return false;
      if(r.Phase=="intent"||r.Phase=="open")return r.Outcome=="before-action";
      if(r.Phase=="direct-nav-attempt"||r.Phase=="verified-blank")return r.Outcome=="open-possible";
      if(r.Phase=="save")return r.Outcome=="open-possible"||r.Outcome=="created-local";
      return r.Phase=="commit"&&r.Outcome=="created-local";
    }
    if(r.Phase=="intent")return r.Outcome=="pending"&&r.Reason=="requested";
    if(r.Phase=="wait"||r.Phase=="open")return r.Outcome=="pending";
    if(r.Phase=="direct-nav-attempt")return r.Outcome=="open-possible";
    if(r.Phase=="verified-blank")return r.Outcome=="open-possible"&&r.Reason=="verified";
    if(r.Phase=="save")return r.Outcome=="open-possible"&&r.Reason=="saving"||r.Outcome=="created-local"&&r.Reason=="saved";
    return r.Phase=="commit"&&r.Outcome=="created-local"&&r.Reason=="committing";
  }
  static bool Ordinary(string p,bool directory){
    try{var a=File.GetAttributes(p);return (a&FileAttributes.ReparsePoint)==0&&((a&FileAttributes.Directory)!=0)==directory;}catch{return false;}
  }
  static bool Exists(string p){try{File.GetAttributes(p);return true;}catch(FileNotFoundException){return false;}catch(DirectoryNotFoundException){return false;}catch{return true;}}
  bool Write(Receipt next){
    if(!Shape(next)||!Ordinary(dir,true))return false;
    bool ours=false;
    try{
      // A previous process could have been interrupted during the one known
      // temporary file. Never follow a link or delete a directory.
      if(Exists(temp)){if(!Ordinary(temp,false))return false;File.Delete(temp);}
      if(Exists(path)&&!Ordinary(path,false))return false;
      byte[] bytes=Utf8.GetBytes(serializer.Serialize(next.Projection()));
      if(bytes.Length<1||bytes.Length>Limit)return false;
      using(var f=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){ours=true;f.Write(bytes,0,bytes.Length);f.Flush(true);}
      if(Exists(path)){if(!Ordinary(path,false))return false;File.Replace(temp,path,null);}
      else File.Move(temp,path);
      ours=false;return true;
    }catch{return false;}
    finally{if(ours&&Ordinary(temp,false))try{File.Delete(temp);}catch{}}
  }
  Receipt Read(out string error){
    error="none";
    if(!Ordinary(dir,true)){error="unavailable";return null;}
    if(!Exists(path))return null;
    if(!Ordinary(path,false)){error="invalid";return null;}
    try{
      byte[] bytes;
      using(var stream=new FileStream(path,FileMode.Open,FileAccess.Read,FileShare.Read)){
        if(stream.Length<1||stream.Length>Limit){error="invalid";return null;}
        bytes=new byte[(int)stream.Length];int n=0;
        while(n<bytes.Length){int count=stream.Read(bytes,n,bytes.Length-n);if(count<=0){error="invalid";return null;}n+=count;}
        if(stream.ReadByte()!=-1){error="invalid";return null;}
      }
      var m=serializer.DeserializeObject(Utf8.GetString(bytes)) as Obj;
      if(m==null||m.Count!=7||!m.ContainsKey("schema")||!(m["schema"] is int)||(int)m["schema"]!=1||
         !m.ContainsKey("phase")||!(m["phase"] is string)||!m.ContainsKey("outcome")||!(m["outcome"] is string)||
         !m.ContainsKey("reason")||!(m["reason"] is string)||!m.ContainsKey("terminal")||!(m["terminal"] is bool)||
         !m.ContainsKey("dismissed")||!(m["dismissed"] is bool)||!m.ContainsKey("at")||!(m["at"] is int||m["at"] is long)){
        error="invalid";return null;
      }
      var r=New((string)m["phase"],(string)m["outcome"],(string)m["reason"],(bool)m["terminal"],(bool)m["dismissed"],Convert.ToInt64(m["at"]));
      if(!Shape(r)||Convert.ToInt64(m["at"])<=0){error="invalid";return null;}return r;
    }catch{error="invalid";return null;}
  }
  // A restarted app cannot resume a process-only operation. Expose a fixed
  // conservative completion projection rather than reactivating or guessing.
  Receipt LatestReceipt(out string error){
    var r=Read(out error);
    if(r!=null&&!r.Terminal&&current==null)
      r=New(r.Phase,Rank(r.Outcome)==0?"before-action":r.Outcome,"interrupted",true,false,r.At);
    return r;
  }
  public Obj Latest(){string error;var r=LatestReceipt(out error);return r==null?Empty(error):r.Projection();}
  public bool Dismiss(){
    string error;var r=LatestReceipt(out error);
    if(r==null||!r.Terminal)return false;
    if(r.Dismissed)return true;
    var next=New(r.Phase,r.Outcome,r.Reason,true,true,r.At);
    if(!Write(next))return false;
    if(current!=null&&current.Terminal)current=next;
    return true;
  }
  public string Begin(){
    var next=New("intent","pending","requested",false);
    // Do not expose an intent token until its write completes; never reuse
    // the prior generation for a new explicit user action.
    if(!Write(next))return null;
    current=next;generation=Guid.NewGuid().ToString("N");return generation;
  }
  bool OwnToken(string intent){return intent!=null&&Regex.IsMatch(intent,@"\A[0-9a-f]{32}\z")&&String.Equals(generation,intent,StringComparison.Ordinal);}
  public bool Valid(string intent){return current!=null&&!current.Terminal&&OwnToken(intent);}
  bool Update(string intent,string phase,string outcome,string reason,bool terminal,bool desk){
    if(current==null||!OwnToken(intent)||!Allowed(phase,outcome,reason))return false;
    var prev=current;
    // Native failure may already have finalized the exact reason. A later
    // cleanup from the same desk intent is an idempotent no-op, never a
    // second write or a downgrade of a successful binding.
    if(prev.Terminal)return phase=="cleanup"&&terminal&&outcome!="pending"&&TerminalReason(reason)&&Rank(outcome)<=Rank(prev.Outcome);
    string nextOutcome=outcome;
    if(phase=="cleanup"){
      if(!terminal||outcome=="pending"||!TerminalReason(reason)||Rank(outcome)>Rank(prev.Outcome))return false;
      // A late error/cancellation cannot downgrade known local creation or
      // evidence of a possible direct navigation.
      nextOutcome=Rank(prev.Outcome)==0?"before-action":prev.Outcome;
    }else if(phase=="wait"&&desk){
      if(!(prev.Phase=="intent"||prev.Phase=="wait")||Rank(prev.Outcome)!=0)return false;
      if(terminal?(outcome!="before-action"||!TerminalReason(reason)):outcome!="pending")return false;
    }else if(phase=="open"&&!desk){
      if(terminal||outcome!="pending"||(prev.Phase!="intent"&&prev.Phase!="wait"&&prev.Phase!="open"))return false;
    }else if(phase=="direct-nav-attempt"&&!desk){
      if(terminal||outcome!="open-possible"||prev.Phase!="open"||prev.Outcome!="pending")return false;
    }else if(phase=="verified-blank"&&!desk){
      if(terminal||outcome!="open-possible"||prev.Phase!="direct-nav-attempt"||prev.Outcome!="open-possible"||reason!="verified")return false;
    }else if(phase=="save"&&desk){
      if(terminal||(prev.Phase!="verified-blank"&&prev.Phase!="save")||Rank(prev.Outcome)<1||Rank(prev.Outcome)>2)return false;
      if(outcome=="open-possible"){if(reason!="saving"||prev.Outcome!="open-possible")return false;}
      else if(outcome=="created-local"){if(reason!="saved")return false;}
      else return false;
    }else if(phase=="commit"){
      if((prev.Phase!="save"&&prev.Phase!="commit")||prev.Outcome!="created-local")return false;
      if(desk){if(terminal||outcome!="created-local"||reason!="committing")return false;}
      else if(terminal){if(outcome!="bound"||reason!="committed")return false;}
      else if(outcome!="created-local"||reason!="committing")return false;
    }else return false;
    if(Rank(nextOutcome)<Rank(prev.Outcome))return false;
    var next=New(phase,nextOutcome,reason,terminal);
    // A failed write leaves the last known conservative disk evidence intact.
    if(!Write(next))return false;
    current=next;return true;
  }
  public bool Native(string intent,string phase,string outcome,string reason,bool terminal){return Update(intent,phase,outcome,reason,terminal,false);}
  public bool Desk(string intent,string phase,string status,string reason){
    if(phase!="wait"&&phase!="save"&&phase!="commit"&&phase!="cleanup")return false;
    bool terminal=phase=="cleanup"||phase=="wait"&&status=="before-action";
    return Update(intent,phase,status,reason,terminal,true);
  }
}

partial class Hub {
  Private404OutcomeStore private404Outcome;
  void Private404OutcomeInstall(){
    private404Outcome=new Private404OutcomeStore(data);
    handlers["private404OutcomeBegin"]=a=>{
      if(!Private404OutcomeFields(a)||(!test&&(!stateLoaded||stateLoadFailed)))return Task.FromResult<object>(new{status="invalid"});
      if(Private3415Busy())return Task.FromResult<object>(new{status="busy"});
      string intent=private404Outcome.Begin();return Task.FromResult<object>(intent==null?(object)new{status="unavailable"}:new{status="ready",intent=intent});
    };
    handlers["private404OutcomeStep"]=a=>{
      if(!Private404OutcomeFields(a,"intent","phase","status","reason"))return Task.FromResult<object>(new{status="invalid"});
      bool ok=private404Outcome.Desk(Str(a,"intent"),Str(a,"phase"),Str(a,"status"),Str(a,"reason"));
      return Task.FromResult<object>(new{status=ok?"ok":"unavailable"});
    };
    handlers["private404OutcomeLatest"]=a=>Task.FromResult<object>(Private404OutcomeFields(a)?private404Outcome.Latest():(object)new{status="invalid"});
    handlers["private404OutcomeDismiss"]=a=>Task.FromResult<object>(new{status=Private404OutcomeFields(a)&&private404Outcome.Dismiss()?"ok":"unavailable"});
  }
  static bool Private404OutcomeFields(Obj a,params string[] names){
    if(a==null||a.Count!=2+names.Length||!a.ContainsKey("op")||!(a["op"] is string)||!a.ContainsKey("req")||!(a["req"] is string))return false;
    foreach(string name in names)if(!a.ContainsKey(name)||!(a[name] is string))return false;
    return true;
  }
  bool Private404OutcomeValid(string intent){return private404Outcome!=null&&private404Outcome.Valid(intent);}
  bool Private404OutcomeRecord(string intent,string phase,string outcome,string reason,bool terminal){
    return private404Outcome!=null&&private404Outcome.Native(intent,phase,outcome,reason,terminal);
  }
}