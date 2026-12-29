using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using Obj=System.Collections.Generic.Dictionary<string,object>;
partial class Hub {
  void BatchHandlers(){
    handlers["prepare"]=async a=>{
      if(Private3415Busy())throw new Exception("正在新建独立对话，请等待或取消。");
      var id=Key(a);
      var owner=Str(a,"profile");
      for(int i=0;loading.Contains(id)&&i<300;i++)await Task.Delay(50);
      bool existing=tabs.ContainsKey(id);
      var v=await OpenTab(id,owner,true,Private3415RequestedKind(a,id,owner));
      var st=visits[id];
      try{
        bool retry=existing&&Str(a,"retry")=="1"&&st.Area=="failed"&&!st.Locked&&!tokens.ContainsKey(id);
        if(retry&&shown!=id){
          DisplayView(v,renderArea,false);
          await Task.Delay(test?150:750);
        }
        if(existing&&Current(st)&&!st.Initial&&!tokens.ContainsKey(id)&&IsChat(v.CoreWebView2.Source)){
          int step=st.Step;
          string area="";
          try{area=js.Deserialize<string>(await v.CoreWebView2.ExecuteScriptAsync(SignInState));}catch{}
          if(Current(st)&&st.Step==step&&!st.Initial&&(area=="editor"||area=="form"||st.ValidDocument&&(area=="page"||area=="partial"))){
            st.Area=area=="partial"?"page":area;st.Failure="";st.Locked=true;RepaintPage(st);
          }
        }
        if(retry&&Current(st)&&st.Area=="failed"&&!st.Locked&&!tokens.ContainsKey(id)){
          BeginLogin(st);
        }
        while(Current(st)&&st.Initial)await Task.Delay(test?45:220);
        if(!Current(st))throw new Exception("该网页已关闭。");
        return new{area=st.Area,existing=existing,attempt=st.Attempt,reason=st.Failure};
      }finally{
        if(Current(st)&&shown!=id&&v.Parent==renderArea&&!st.Initial)v.Visible=false;
      }
    };
    if(mode=="--batch")handlers["batchFixture"]=async a=>{
      var id=Key(a);var st=visits[id];var w=tabs[id].CoreWebView2;
      switch(Str(a,"scene")){
        case "same": await w.ExecuteScriptAsync("window.sameAnswer=true");break;
        case "partial": await w.ExecuteScriptAsync("var n=document.createElement('article');n.innerText='RTABC000111222\\n测试前半段';document.querySelector('main').append(n)");break;
        case "late": await w.ExecuteScriptAsync("document.querySelector('article').innerText+='\\nENDABC000111222'");break;
        case "live": await w.ExecuteScriptAsync("window.liveAnswer=true");break;
        case "home": await w.ExecuteScriptAsync("history.replaceState(null,'','/');window.roomAfterSend=true");break;
        case "history": await w.ExecuteScriptAsync("document.querySelector('main').innerHTML='<article>unrelated</article>'");break;
        case "form": await w.ExecuteScriptAsync("document.body.insertAdjacentHTML('beforeend','<input type=password>')");break;
        case "draft": await w.ExecuteScriptAsync("box.value='draft'");break;
        case "clear": await w.ExecuteScriptAsync("box.value='';document.querySelector('input[type=password]')?.remove()");break;
        case "fail": st.Area="failed";st.Locked=false;st.Failure="ConnectionAborted";RepaintPage(st);break;
      }
      return await w.ExecuteScriptAsync("String(count)");
    };
    if(mode=="--batch")handlers["visibilityProbe"]=async a=>{
      var id=Key(a);var st=visits[id];
      string op=Str(a,"scene");
      if(op=="fail"){st.Area="failed";st.Failure="Timeout";st.Initial=false;RepaintPage(st);}
      var result=await tabs[id].CoreWebView2.ExecuteScriptAsync(@"(()=>{
        if(!window.__paintProbe){
          window.__paintProbe=true;
          const commit=()=>{if(!document.hidden)window.__rendered=true};
          document.addEventListener('visibilitychange',commit);commit();
        }
        return {shown:!document.hidden,rendered:!!window.__rendered,painted:!!window.__painted,width:innerWidth,height:innerHeight}
      })()");
      return new{page=js.DeserializeObject(result),area=st.Area};
    };
    if(mode=="--batch")handlers["batchInfo"]=a=>Task.FromResult<object>(new{count=tabs.Count,visible=pane.Visible,selected=shown,profiles=owners.Count});
  }
}
