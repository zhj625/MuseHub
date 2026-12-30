using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Text.RegularExpressions;
using Obj=System.Collections.Generic.Dictionary<string,object>;
partial class Hub {
  async Task<Obj> PageAction(string id,string op,object data){
    if(!tabs.ContainsKey(id))throw new Exception("请打开该账号并接入聊天页。");
    var w=tabs[id].CoreWebView2;
    if(!IsChat(w.Source))throw new Exception("请回到 Muse 的聊天页面。");
    string script=Asset("bridge.js");
    if(fixture)script=script.Replace("https://muse.ai","https://fixture.example");
    var result=await w.ExecuteScriptAsync("("+script+")("+js.Serialize(op)+","+js.Serialize(data)+")");
    Obj output=js.Deserialize<Obj>(result);
    if(output==null)throw new Exception("页面暂不可用。请核对当前发言，不会自动重发。");
    if(output.ContainsKey("error"))throw new Exception(Str(output,"error"));
    return output;
  }
  readonly Dictionary<string,string> awaitingReply=new Dictionary<string,string>();
  async Task CheckDestination(string id,bool sending=false,bool manual=false){
    if(!tabs.ContainsKey(id))throw new Exception("请先打开对应网页。");
    var view=tabs[id];var url=new Uri(view.CoreWebView2.Source);
    Private403Binding side;private403Bindings.TryGetValue(id,out side);
    if(!manual&&side!=null&&(!Private403NativeCurrent(side)||!side.Allocated&&side.Attempted))throw new Exception("独立侧聊尚未确认，请手动核对，不会自动重发。");
    foreach(string other in new List<string>(tokens.Keys)){
      if(other==id||!tabs.ContainsKey(other)||owners[other]!=owners[id])continue;
      var sibling=tabs[other];var existing=new Uri(sibling.CoreWebView2.Source);
      if(Private403SameIdentity(url.AbsoluteUri,existing.AbsoluteUri))throw new Exception("此独立侧聊地址已在另一会话使用，已停止发送。");
      bool bothSideNew=Private403NewRoute(url.AbsoluteUri)&&Private403NewRoute(existing.AbsoluteUri);
      if(!bothSideNew&&(existing.GetLeftPart(UriPartial.Path)!=url.GetLeftPart(UriPartial.Path)||existing.Query!=url.Query))continue;
      if(Private403NewRoute(url.AbsoluteUri)||Private403NewRoute(existing.AbsoluteUri)){
        string peerToken;
        if(manual||side==null||side.Attempted||side.Allocated||!Private403NativeCurrent(side)||!tokens.TryGetValue(other,out peerToken)||view==sibling||!await Private403PeerProof(other,peerToken)||!Private403NativeCurrent(side)||view.CoreWebView2.Source!=url.AbsoluteUri||sibling.CoreWebView2.Source!=existing.AbsoluteUri)
          throw new Exception("未能确认两个独立空白侧聊，请手动核对。");
        continue;
      }
      // Never share a controller or a conversation URL. A pair of clean
      // landing pages may have the same URL until the first question.
      string t,peer;
      tokens.TryGetValue(id,out t);tokens.TryGetValue(other,out peer);
      var a=await PageAction(id,"fresh",new{token=t,sending=sending});
      bool separatePrivateRoots=(Private3415IsSide(id)||Private3415IsSide(other))&&
        (Private3415IsSide(id)||id==owners[id])&&(Private3415IsSide(other)||other==owners[other])&&Private3415Root(url.AbsoluteUri)&&Private3415Root(existing.AbsoluteUri);
      var b=separatePrivateRoots?await PageAction(other,"private3415Peer",new{token=peer}):await PageAction(other,"fresh",new{token=peer,sending=false,joining=t==null});
      if(view==sibling||!a.ContainsKey("ok")||!true.Equals(a["ok"])||!b.ContainsKey("ok")||!true.Equals(b["ok"])||
         !tabs.ContainsKey(id)||!tabs.ContainsKey(other)||tabs[id]!=view||tabs[other]!=sibling||
         view.CoreWebView2.Source!=url.AbsoluteUri||sibling.CoreWebView2.Source!=existing.AbsoluteUri)
        throw new Exception("此网页与另一个会话冲突。请为本群打开独立的新聊天，点击输入框后接入。");
    }
  }
  async Task<object> Private3415AutoBind(string id,bool fixtureSetup=false){
    if(Private3415Busy())throw new Exception("正在新建独立对话，请等待或取消。");
    private402BindingOperations++;
    try{
    if(fixtureSetup&&(!test||!fixture))throw new Exception("测试专用入口。");
    if(tokens.ContainsKey(id)){
      // A previously confirmed live token may only be checked, never replaced by
      // selecting a different conversation. Existing behavior for groups remains.
      try{await CheckDestination(id);await PageAction(id,"check",new{token=tokens[id]});Emit(new{@event="bind",id=id,automatic=true});return true;}
      catch{InvalidateBinding(id);throw;}
    }
    if(!fixtureSetup&&!Private3415IsGroup(id))throw new Exception("主聊天及已有独立私聊需自行选择官网会话，再手动接入。");
    LoginState st;
    if(!visits.TryGetValue(id,out st)||!Current(st)||st.Area!="editor")throw new Exception("请核对网页是否已登录。");
    await CheckDestination(id);
    string token=Guid.NewGuid().ToString("N");int step=st.Step;
    await PageAction(id,"auto",new{token=token});
    if(!Current(st)||st.Step!=step||st.Area!="editor")throw new Exception("页面已经变化，请手动接入。");
    await CheckDestination(id);
    if(!Current(st)||st.Step!=step||st.Area!="editor")throw new Exception("接入期间页面发生变化。");
    if(!tokens.ContainsKey(id)){tokens[id]=token;Private3415RecordBinding(id);Emit(new{@event="bind",id=id,automatic=true});}
    return true;
    }finally{private402BindingOperations--;}
  }
  async Task<object> Private3415ManualBind(string id,bool fixtureSetup=false){
    if(Private3415Busy())throw new Exception("正在新建独立对话，请等待或取消。");
    private402BindingOperations++;
    try{
    if(fixtureSetup&&(!test||!fixture))throw new Exception("测试专用入口。");
    Microsoft.Web.WebView2.WinForms.WebView2 view;LoginState st;string owner;
    if(!tabs.TryGetValue(id,out view)||view==null||view.IsDisposed||!owners.TryGetValue(id,out owner)||!visits.TryGetValue(id,out st)||!Current(st)||!IsChat(view.CoreWebView2.Source)||st.Area=="form"||st.Area=="failed"||(!fixtureSetup&&(shown!=id||!pane.Visible||!view.Visible)))
      throw new Exception("请先手动打开并选择该账号的官网聊天页。");
    if(!fixtureSetup&&(active||awaitingReply.ContainsKey(id)))throw new Exception("请等待正在进行的任务结束。");
    long version=openVersion;int step=st.Step;string source=view.CoreWebView2.Source;
    Func<bool> same=()=>Current(st)&&tabs.ContainsKey(id)&&tabs[id]==view&&owners.ContainsKey(id)&&owners[id]==owner&&
      st.Step==step&&view.CoreWebView2.Source==source&&(fixtureSetup||openVersion==version&&shown==id&&pane.Visible&&view.Visible);
    await CheckDestination(id,false,true);if(!same())throw new Exception("页面已变化，请重新手动确认。");
    string token=Guid.NewGuid().ToString("N");
    await PageAction(id,"bind",new{token=token});
    if(!same()){InvalidateBinding(id);throw new Exception("页面已变化，请重新手动确认。");}
    tokens[id]=token;private403Bindings.Remove(id);Private3415RecordBinding(id);Emit(new{@event="bind",id=id});return true;
    }finally{private402BindingOperations--;}
  }
  partial void Relay(){
    handlers["autoBind"]=a=>Private3415AutoBind(Key(a));
    if(test&&fixture)handlers["bind"]=a=>Private3415ManualBind(Key(a),true);
    handlers["checkReply"]=async a=>{
      string id=Key(a),code=Str(a,"code");
      if(!Regex.IsMatch(code,@"\A[A-F0-9]{12}\z")||!owners.ContainsKey(id)||owners[id]!=Str(a,"profile"))
        throw new Exception("请打开原成员的聊天页，再找回回复。");
      string token;tokens.TryGetValue(id,out token);
      Private403Binding tracked;if(private403Bindings.TryGetValue(id,out tracked))return await Private403ReadAllocated(tracked,code);
      return await PageAction(id,"read",new{token=token,code=code});
    };
    handlers["page"]=async a=>{
      string id=Key(a),op=Str(a,"action"),code=Str(a,"code"),prompt=Str(a,"prompt");
      string turn,token;
      bool receipt=op=="read"||op=="ack";
      bool active=awaitingReply.TryGetValue(id,out turn)&&turn==code;
      if(!Regex.IsMatch(op,"^(check|fill|send|ack|read|fileReady)$")||(receipt&&!active))throw new Exception("当前回合已结束。");
      if(!tokens.TryGetValue(id,out token)&&!receipt)throw new Exception("请在网页点击输入框并接入对话。");
      if(prompt.Length>35000)throw new Exception("发言太长，请缩短共享资料。");
      if(op!="check"&&op!="fileReady"&&!Regex.IsMatch(code,"^[A-F0-9]{12}$"))throw new Exception("无效的回合。");
      Private403Binding side;private403Bindings.TryGetValue(id,out side);
      if(side!=null&&op=="ack"&&(!side.Allocated||side.Invalid||side.FirstTurn==code)){
        // Read-only outgoing evidence; a long assistant reply is not a failure.
        Obj ack=null;try{ack=await Private403Acknowledge(side,code);}catch{}
        if(ack!=null&&ack.ContainsKey("cleared")&&true.Equals(ack["cleared"]))return ack;
        side.Invalid=true;InvalidateBinding(id);if(active)awaitingReply.Remove(id);return new{cleared=false};
      }
      if(!receipt)await CheckDestination(id,op=="send");
      if(op=="ack"&&token==null)return new{cleared=true};
      if(side!=null&&!side.Allocated&&!receipt){
        if(op!="check"&&op!="fill"&&op!="send")throw new Exception("请先发送一条纯文字消息确认此独立侧聊，再使用附件。");
        await Private403FirstProof(side,op,code,prompt);
        if(op=="send"){side.Attempted=true;side.FirstTurn=code;}
      }
      if(op=="send")awaitingReply[id]=code;
      Obj result;
      try{result=side!=null&&op=="read"?await Private403ReadAllocated(side,code):await PageAction(id,op,new{token=token,prompt=prompt,code=code});}
      catch{if(side!=null&&(op=="read"||op=="send")){side.Invalid=true;InvalidateBinding(id);}throw;}
      if(side!=null&&!Private403NativeCurrent(side)){side.Invalid=true;InvalidateBinding(id);throw new Exception("侧聊页面已经变化，请手动核对；不会自动重发。");}      if(op=="read"&&result.ContainsKey("text")&&awaitingReply.TryGetValue(id,out turn)&&turn==code)awaitingReply.Remove(id);
      return result;
    };
  }
}
