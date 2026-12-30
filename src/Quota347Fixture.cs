using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  readonly Dictionary<WebView2,string> quota347FixtureScenes=new Dictionary<WebView2,string>();
  readonly Dictionary<WebView2,int> quota347FixturePosts=new Dictionary<WebView2,int>(),quota347FixtureGets=new Dictionary<WebView2,int>();
  const string Quota347FixtureReference="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const string Quota347Static="https://fixture.example/_next/static/immutable/chunks/quota347-fixture.js";
  const string Quota347ShiftStatic="https://fixture.example/_next/static/immutable/chunks/quota347-fixture-shift.js";
  int Quota347FixtureCount(string scene){return scene=="budget151"?151:scene=="budget200"?200:scene=="budget257"?257:1;}
  void Quota347InstallFixture(WebView2 view){
    if(!test||!(quota347||official411)||!fixture)throw new Exception("仅隔离验收。");
    var w=view.CoreWebView2;
    if(quota347FixtureScenes.ContainsKey(view))return;
    quota347FixtureScenes[view]="missing";quota347FixturePosts[view]=0;quota347FixtureGets[view]=0;
    // Install BEFORE first navigation. Microsoft documents that changing an
    // already-created virtual host resource loader might require reloading.
    // This fixture uses a closed native local response server from the outset.
    w.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
    w.WebResourceRequested+=async (s,e)=>{
      string current;if(!quota347FixtureScenes.TryGetValue(view,out current))current="missing";
      Uri u;bool local=Uri.TryCreate(e.Request.Uri,UriKind.Absolute,out u)&&u.Scheme=="https"&&u.Host=="fixture.example"&&u.IsDefaultPort&&String.IsNullOrEmpty(u.UserInfo);
      if(official411&&local&&e.Request.Method=="GET"&&u.AbsolutePath=="/"&&u.Query==""&&u.Fragment==""){
        string body=current=="auth-form"?"<input type=email autocomplete=username>":"<button data-testid=hatch-chat-switcher-trigger style=\"position:absolute;left:10px;top:10px;width:100px;height:34px\">Synthetic</button><textarea style=\"position:absolute;left:20px;top:80px;width:250px;height:80px\"></textarea>";
        string html="<!doctype html><html><head><meta charset=utf-8><script src=\""+Quota347Static+"\"></script></head><body>"+body+"</body></html>";
        e.Response=env.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(html)),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");return;
      }
      if(local&&e.Request.Method=="GET"&&u.AbsolutePath=="/chat.html"&&(u.Query==""||u.Query=="?wait=paint"||System.Text.RegularExpressions.Regex.IsMatch(u.Query,@"^\?room=[A-F0-9]{12}$"))){
        var content=File.ReadAllBytes(Path.Combine(root,"tests","chat.html"));
        e.Response=env.CreateWebResourceResponse(new MemoryStream(content),200,"OK","Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");return;
      }
      int fixtureCount=Quota347FixtureCount(current),fixtureIndex=0;
      var chunk=local?System.Text.RegularExpressions.Regex.Match(u.AbsolutePath,@"^/_next/static/immutable/chunks/quota347-fixture-([0-9]{1,3})\.js$"):null;
      bool allowedFixtureChunk=fixtureCount==1?e.Request.Uri==Quota347Static:chunk!=null&&chunk.Success&&u.Query==""&&u.Fragment==""&&Int32.TryParse(chunk.Groups[1].Value,out fixtureIndex)&&fixtureIndex>=1&&fixtureIndex<=fixtureCount;
      bool shifting=local&&current=="resource-shift"&&e.Request.Uri==Quota347ShiftStatic;
      if(local&&(allowedFixtureChunk||shifting)&&e.Request.Method=="GET"){
        quota347FixtureGets[view]++;
        string script="window.__quota347FixtureLoaded=true;";
        if(current!="missing"&&(fixtureCount==1||fixtureIndex>=fixtureCount-1))script+="if(false){var x;let f=(0,x.createServerReference)(\""+(shifting?new string('b',40):Quota347FixtureReference)+"\",x.callServer,void 0,x.findSourceMapURL,\"fetchSubscriptionAction\");}";
        if(current=="ambiguous")script+="if(false){var z;let g=(0,z.createServerReference)(\""+new string('b',40)+"\",z.callServer,void 0,z.findSourceMapURL,\"fetchSubscriptionAction\");}";
        e.Response=env.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(script)),200,"OK","Content-Type: application/javascript\r\nCache-Control: no-store");return;
      }
      if(local&&e.Request.Method=="POST"&&e.Request.Uri=="https://fixture.example/"){
        quota347FixturePosts[view]++;
        var def=e.GetDeferral();
        try{
          if(current=="slow")await Task.Delay(1400);
          int status=current=="denied"?403:current=="rate"?429:200;
          string pct=current=="malformed"?"-1":(current=="normal-other"||current=="budget200")?"11":"3";
          bool extended=current=="topup-exact"||current=="topup-date-only";
          string reset=current=="topup-date-only"?"":",\"resetsAt\":1800000000";
          string extras=extended?",\"usageRowLabel\":\"免费版\",\"statusSubtitle\":\"周限额重置时间：1月4日\",\"topupBalance\":1000000000,\"topupTotal\":1000000000,\"topupRowLabel\":\"额外的使用额度\",\"topupRowValueLabel\":\"已使用 0%（剩余 10 亿个词元）\",\"topupRowFooter\":\"从不过期\"":"";
          string body=status==200?"0:{\"a\":\"$@1\"}\n1:{\"success\":true,\"subscription\":{\"agreement\":{\"identity\":\"SYNTHETIC_PRIVATE_NOT_FOR_PROJECTION\"},\"usage\":{\"state\":\"LIMITED\",\"percentUsed\":"+pct+",\"quotaStatus\":\"LOW\""+reset+"}"+extras+"}}\n":"";
          e.Response=env.CreateWebResourceResponse(new MemoryStream(Encoding.UTF8.GetBytes(body)),status,status==200?"OK":status==403?"Forbidden":"Too Many Requests","Content-Type: text/x-component\r\nCache-Control: no-store");
        }catch{}finally{def.Complete();}
        return;
      }
      e.Response=env.CreateWebResourceResponse(new MemoryStream(new byte[0]),403,"Forbidden","Content-Type: text/plain");
    };
  }
  // Isolated actual-WebView race: after the native reservation, before the
  // page's final proof, load one other exact local immutable script. No real
  // website or production WebView can enter this hook.
  async Task Quota347FixtureShiftBeforeExecute(WebView2 view){
    string scene;if(!test||!(quota347||official411)||!fixture||!quota347FixtureScenes.TryGetValue(view,out scene)||scene!="resource-shift")return;
    var w=view.CoreWebView2;
    await w.ExecuteScriptAsync("(()=>{window.__quota347ShiftLoaded=false;const s=document.createElement('script');s.onload=()=>window.__quota347ShiftLoaded=true;s.setAttribute('data-quota347-fixture','1');s.src='"+Quota347ShiftStatic+"';document.head.append(s);})()");
    for(int i=0;i<60;i++){
      if(await w.ExecuteScriptAsync("window.__quota347ShiftLoaded===true&&performance.getEntriesByType('resource').some(x=>x.initiatorType==='script'&&x.name==='"+Quota347ShiftStatic+"')")=="true")return;
      await Task.Delay(60);
    }
    throw new Exception("合成资源变化未实际加载。");
  }
  async Task<object> Quota347ObserveFixture(Obj a){
    if(!test||!quota347||!fixture)throw new Exception("仅隔离验收。");
    string id=Key(a),scene=Str(a,"scene");WebView2 view;
    if(!tabs.TryGetValue(id,out view)||!tokens.ContainsKey(id)||!IsChat(view.CoreWebView2.Source))throw new Exception("未绑定合成网页。");
    if(scene=="inspect")return new{gets=quota347FixtureGets.ContainsKey(view)?quota347FixtureGets[view]:0,posts=quota347FixturePosts.ContainsKey(view)?quota347FixturePosts[view]:0};
    if(scene=="permit-inspect")return new{seen=quota343AutoSeen.Contains(id),cooldown=quota342RefreshLast.ContainsKey(id),startupCount=quota343StartupCount};
    if(scene=="clear-rate-test"){
      if(quota347Reading)throw new Exception("合成操作未结束。");
      quota342RefreshLast.Remove(id);return true;
    }
    if(scene=="marker-guard"){
      string dir=Path.Combine(root,"build");Directory.CreateDirectory(dir);
      string file=Path.Combine(dir,"quota347-marker-fixture-"+Guid.NewGuid().ToString("N")+".json"),own="synthetic reservation "+Guid.NewGuid().ToString("N");
      try{
        using(var f=new FileStream(file,FileMode.CreateNew,FileAccess.Write,FileShare.None))
        using(var writer=new StreamWriter(f))writer.Write(own);
        bool otherPreserved=!Quota347DeleteUnusedMarker(file,"another reservation")&&File.Exists(file);
        bool ownReleased=Quota347DeleteUnusedMarker(file,own)&&!File.Exists(file);
        return new{otherPreserved,ownReleased};
      }finally{if(File.Exists(file))File.Delete(file);}
    }
    if(scene=="reset-case"){
      if(quota347Reading)throw new Exception("合成操作未结束。");
      quota343AutoSeen.Remove(id);quota342RefreshLast.Remove(id);return true;
    }
    if(scene=="shell-input"){
      var shell=desk.CoreWebView2;if(shell==null||shell.Source!=ShellUrl)throw new Exception("合成工作台不在。");
      if(await shell.ExecuteScriptAsync("(()=>{const d=document.getElementById('draft');if(!d)return false;d.focus();return document.activeElement===d;})()")!="true")throw new Exception("合成输入框未聚焦。");
      await shell.CallDevToolsProtocolMethodAsync("Input.insertText",js.Serialize(new{text="Q"}));return true;
    }
    if(!System.Text.RegularExpressions.Regex.IsMatch(scene,"^(normal|normal-other|missing|ambiguous|denied|rate|malformed|slow|budget151|budget200|budget257|topup-exact|topup-missing|topup-date-only|resource-shift)$"))throw new Exception("未知合成条件。");
    var w=view.CoreWebView2;
    if(!quota347FixtureScenes.ContainsKey(view))throw new Exception("合成原始本地响应器未安装。");
    quota347FixtureScenes[view]=scene;quota347FixturePosts[view]=0;quota347FixtureGets[view]=0;
    int count=Quota347FixtureCount(scene);
    await w.ExecuteScriptAsync("(()=>{document.querySelectorAll('[data-quota347-fixture]').forEach(e=>e.remove());window.__quota347FixtureLoaded=false;performance.setResourceTimingBufferSize(600);performance.clearResourceTimings();window.__quota347FixtureOnLoad=0;window.__quota347FixtureOnError=false;for(let i=1;i<="+count+";i++){const s=document.createElement('script');s.onload=()=>window.__quota347FixtureOnLoad++;s.onerror=()=>window.__quota347FixtureOnError=true;s.setAttribute('data-quota347-fixture','1');s.src='https://fixture.example/_next/static/immutable/chunks/quota347-fixture'+("+count+"===1?'':'-'+i)+'.js';document.head.append(s);}})()");
    bool loaded=false,entry=false,onload=false,onerror=false;
    for(int i=0;i<180;i++){
      var status=js.DeserializeObject(await w.ExecuteScriptAsync("({loaded:window.__quota347FixtureLoaded===true,onload:window.__quota347FixtureOnLoad==="+count+",onerror:window.__quota347FixtureOnError===true,entry:performance.getEntriesByType('resource').filter(x=>x.name.startsWith('https://fixture.example/_next/static/immutable/chunks/quota347-fixture')&&x.initiatorType==='script').length==="+count+"})")) as Obj;
      if(status!=null){loaded=true.Equals(status["loaded"]);onload=true.Equals(status["onload"]);onerror=true.Equals(status["onerror"]);entry=true.Equals(status["entry"]);}
      if(loaded&&onload&&entry&&quota347FixtureGets[view]>=count)return true;
      if(onerror)break;await Task.Delay(80);
    }
    throw new Exception("合成公开资源未实际加载。GET="+quota347FixtureGets[view]+" loaded="+loaded+" onload="+onload+" onerror="+onerror+" entry="+entry+" sourceOK="+IsChat(w.Source));
  }
}