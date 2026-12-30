using System;
using System.Collections.Generic;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Obj=System.Collections.Generic.Dictionary<string,object>;

// Standalone synthetic harness; compiles just the outcome store and this
// stub, never the application or actual WebView/renderer state.
partial class Hub {
  static bool test=true,stateLoaded=true,stateLoadFailed=false;
  static string data;
  readonly Dictionary<string,Func<Obj,Task<object>>> handlers=new Dictionary<string,Func<Obj,Task<object>>>();
  static string Str(Obj a,string k){return a.ContainsKey(k)?Convert.ToString(a[k]):"";}
  bool Private3415Busy(){return false;}
  public Hub(string root){data=root;Private404OutcomeInstall();}
  public object Invoke(string name,Obj req){req["op"]=name;req["req"]="1";return handlers[name](req).GetAwaiter().GetResult();}
}
class Outcome404Test {
  static void Check(bool ok,string what){if(!ok)throw new Exception(what);}
  static string Status(object v){return (string)v.GetType().GetProperty("status").GetValue(v,null);}
  static string Intent(object v){return (string)v.GetType().GetProperty("intent").GetValue(v,null);}
  static Obj Step(string intent,string phase,string status,string reason){return new Obj{{"intent",intent},{"phase",phase},{"status",status},{"reason",reason}};}
  static void Expect(Private404OutcomeStore s,string phase,string result,string reason,bool terminal,bool dismissed=false){
    var v=s.Latest();
    Check(v.Count==7&&(int)v["schema"]==1&&(string)v["phase"]==phase&&(string)v["outcome"]==result&&(string)v["reason"]==reason&&(bool)v["terminal"]==terminal&&(bool)v["dismissed"]==dismissed,"unexpected fixed outcome projection");
  }
  static void Main(string[] args){
    if(args.Length!=1||!Directory.Exists(args[0])||Directory.GetFileSystemEntries(args[0]).Length!=0)throw new Exception("fresh isolated empty fixture directory required");
    string root=args[0],file=Path.Combine(root,"private404-outcome.json"),temp=file+".tmp";
    var s=new Private404OutcomeStore(root);
    Expect(s,"none","none","none",true);
    Check(!s.Valid("bad")&&!s.Native("bad","open","pending","waiting",false),"missing generation admitted");
    string i=s.Begin();
    Check(i!=null&&Regex.IsMatch(i,@"\A[0-9a-f]{32}\z"),"valid process-only generation");
    Expect(s,"intent","pending","requested",false);
    Check(!s.Dismiss(),"ongoing intent cannot dismiss");
    Check(!s.Desk(i,"open","pending","waiting")&&!s.Desk(i,"save","created-local","saved")&&!s.Desk(i,"commit","bound","committed")&&!s.Desk(i,"cleanup","bound","committed")&&!s.Desk(i,"wait","pending","actual sensitive text"),"desk privilege/status/enum escalation");
    Check(s.Desk(i,"wait","pending","busy")&&s.Desk(i,"wait","before-action","cancelled"),"wait then terminal cancellation");
    Expect(s,"wait","before-action","cancelled",true);
    Check(!s.Valid(i)&&!s.Desk(i,"wait","pending","waiting"),"terminal generation reused");
    Check(!File.ReadAllText(file).Contains(i),"intent leaked");
    Check(s.Dismiss(),"dismiss terminal");Expect(s,"wait","before-action","cancelled",true,true);
    Expect(new Private404OutcomeStore(root),"wait","before-action","cancelled",true,true);

    string j=s.Begin();Check(j!=null&&j!=i&&!s.Valid(i)&&s.Valid(j),"new generation supersedes");
    Check(s.Native(j,"open","pending","waiting",false),"open receipt");
    Directory.CreateDirectory(temp);
    Check(!s.Native(j,"direct-nav-attempt","open-possible","waiting",false),"before-direct durable failure not blocked");
    Expect(s,"open","pending","waiting",false);
    Directory.Delete(temp);
    var beforeAction=new Private404OutcomeStore(root);
    Expect(beforeAction,"open","before-action","interrupted",true);
    Check(s.Native(j,"direct-nav-attempt","open-possible","waiting",false),"durable pre-nav evidence");
    Expect(s,"direct-nav-attempt","open-possible","waiting",false);
    Directory.CreateDirectory(temp);
    Check(!s.Native(j,"verified-blank","open-possible","verified",false),"later write failure not refused");
    Expect(s,"direct-nav-attempt","open-possible","waiting",false);
    Directory.Delete(temp);
    var afterAttempt=new Private404OutcomeStore(root);Expect(afterAttempt,"direct-nav-attempt","open-possible","interrupted",true);
    Check(s.Native(j,"verified-blank","open-possible","verified",false),"verified blank");
    Check(s.Desk(j,"save","open-possible","saving")&&s.Desk(j,"save","created-local","saved")&&s.Desk(j,"commit","created-local","committing"),"durable local creation");
    Check(!s.Desk(j,"cleanup","bound","committed"),"desk cannot assert native bound");
    Check(s.Native(j,"cleanup","before-action","commit-failed",true),"native cleanup retains more advanced evidence");
    Expect(s,"cleanup","created-local","commit-failed",true);
    Check(s.Desk(j,"cleanup","open-possible","uncertain"),"same terminal cleanup should be idempotent");Expect(s,"cleanup","created-local","commit-failed",true);
    Check(s.Dismiss()&&new Private404OutcomeStore(root).Dismiss(),"idempotent persistent dismiss");

    string k=s.Begin();Check(s.Native(k,"open","pending","waiting",false)&&s.Native(k,"direct-nav-attempt","open-possible","waiting",false)&&s.Native(k,"verified-blank","open-possible","verified",false),"new flow evidence");
    Check(!s.Native(k,"commit","bound","committed",true),"native cannot claim bound before local saved");
    Check(s.Desk(k,"save","open-possible","saving")&&s.Desk(k,"save","created-local","saved")&&s.Desk(k,"commit","created-local","committing")&&s.Native(k,"commit","bound","committed",true),"committed bound");
    Expect(s,"commit","bound","committed",true);
    Check(s.Desk(k,"cleanup","created-local","uncertain")&&!s.Desk(j,"cleanup","before-action","uncertain"),"bound no-op and stale cleanup rejected");Expect(s,"commit","bound","committed",true);
    string raw=File.ReadAllText(file);
    Check(raw.Length<1024&&!raw.Contains(k)&&!raw.Contains(j)&&!raw.Contains(i)&&!raw.Contains("http")&&!raw.Contains("account")&&!raw.Contains("session")&&!raw.Contains("prompt"),"receipt private leak/cap");
    Check(Directory.GetFileSystemEntries(root).Length==1,"history or temp accumulation");
    Directory.CreateDirectory(temp);
    Check(s.Begin()==null,"initial receipt failure must prevent token");
    Expect(s,"commit","bound","committed",true);
    Directory.Delete(temp);

    var hub=new Hub(root);
    Check(Status(hub.Invoke("private404OutcomeBegin",new Obj{{"unknown","actual raw text"}}))=="invalid","unexpected begin payload accepted");
    var b=hub.Invoke("private404OutcomeBegin",new Obj());Check(Status(b)=="ready","desk begin");string q=Intent(b);
    Check(Status(hub.Invoke("private404OutcomeStep",new Obj{{"intent",q},{"phase","wait"},{"status","pending"},{"reason","waiting"},{"raw","arbitrary source"}}))=="invalid","raw desk payload accepted");
    Check(Status(hub.Invoke("private404OutcomeStep",Step(q,"wait","before-action","timeout")))=="ok","fixed desk terminal");
    var latest=hub.Invoke("private404OutcomeLatest",new Obj()) as Obj;
    Check(latest!=null&&latest.Count==7&&(string)latest["outcome"]=="before-action"&&!latest.ContainsKey("intent"),"read projection leak");
    Check(Status(hub.Invoke("private404OutcomeDismiss",new Obj()))=="ok","dismiss RPC");
    Expect(new Private404OutcomeStore(root),"wait","before-action","timeout",true,true);
    foreach(string reason in new[]{"history-present","draft-or-attachment","modal-visible","page-busy","editor-missing","editor-ambiguous","editor-unrecognized","document-loading","view-changed","lease-busy","login-visible","verification-visible"}){
      string d=s.Begin();Check(d!=null&&s.Native(d,"open","pending","waiting",false)&&s.Native(d,"direct-nav-attempt","open-possible","waiting",false)&&s.Native(d,"cleanup","open-possible",reason,true),"fixed detailed terminal category rejected");
      Check(s.Desk(d,"cleanup","open-possible","uncertain"),"late generic desk cleanup");Expect(new Private404OutcomeStore(root),"cleanup","open-possible",reason,true);
    }
    File.WriteAllText(file,new string('x',1025));Expect(new Private404OutcomeStore(root),"none","none","invalid",true);
    File.WriteAllText(file,"{\"schema\":1,\"phase\":\"commit\",\"outcome\":\"bound\",\"reason\":\"committed\",\"terminal\":true,\"at\":1,\"dismissed\":false,\"raw\":\"private\"}");
    Expect(new Private404OutcomeStore(root),"none","none","invalid",true);
    Console.WriteLine("PASS 4.0.4 one anonymous atomic latest receipt; fixed RPC validation, process-only stale token, fail-closed pre-navigation, conservative post-attempt/local-save outcomes, bound only after durable local save, restart interruption and dismissal, corruption/cap, zero real account/GUI/network.");
  }
}