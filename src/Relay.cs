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
  async Task CheckDestination(string id,bool sending=false){
    if(!tabs.ContainsKey(id))throw new Exception("请先打开对应网页。");
    var view=tabs[id];var url=new Uri(view.CoreWebView2.Source);
    foreach(string other in new List<string>(tokens.Keys)){
      if(other==id||!tabs.ContainsKey(other)||owners[other]!=owners[id])continue;
      var sibling=tabs[other];var existing=new Uri(sibling.CoreWebView2.Source);
      if(existing.GetLeftPart(UriPartial.Path)!=url.GetLeftPart(UriPartial.Path)||existing.Query!=url.Query)continue;
      // Never share a controller or a conversation URL. A pair of clean
      // landing pages may have the same URL until the first question.
      string t,peer;
      tokens.TryGetValue(id,out t);tokens.TryGetValue(other,out peer);
      var a=await PageAction(id,"fresh",new{token=t,sending=sending});
      var b=await PageAction(other,"fresh",new{token=peer,sending=false,joining=t==null});
      if(view==sibling||!a.ContainsKey("ok")||!true.Equals(a["ok"])||!b.ContainsKey("ok")||!true.Equals(b["ok"])||
         !tabs.ContainsKey(id)||!tabs.ContainsKey(other)||tabs[id]!=view||tabs[other]!=sibling||
         view.CoreWebView2.Source!=url.AbsoluteUri||sibling.CoreWebView2.Source!=existing.AbsoluteUri)
        throw new Exception("此网页与另一个会话冲突。请为本群打开独立的新聊天，点击输入框后接入。");
    }
  }
  partial void Relay(){
    handlers["autoBind"]=async a=>{
      var id=Key(a);
      if(tokens.ContainsKey(id)){
        try{
          await CheckDestination(id);
          await PageAction(id,"check",new{token=tokens[id]});
          Emit(new{@event="bind",id=id,automatic=true});return true;
        }catch{InvalidateBinding(id);throw;}
      }
      LoginState st;
      if(!visits.TryGetValue(id,out st)||!Current(st)||st.Area!="editor")throw new Exception("请核对网页是否已登录。");
      await CheckDestination(id);
      string token=Guid.NewGuid().ToString("N");
      int step=st.Step;
      await PageAction(id,"auto",new{token=token});
      if(!Current(st)||st.Step!=step||st.Area!="editor")throw new Exception("页面已经变化，请手动接入。");
      await CheckDestination(id);
      if(!Current(st)||st.Step!=step||st.Area!="editor")throw new Exception("接入期间页面发生变化。");
      if(!tokens.ContainsKey(id)){
        tokens[id]=token;
        Emit(new{@event="bind",id=id,automatic=true});
      }
      return true;
    };
    handlers["bind"]=async a=>{
      string id=Key(a),token=Guid.NewGuid().ToString("N");
      await CheckDestination(id);InvalidateBinding(id);
      await PageAction(id,"bind",new{token=token});tokens[id]=token;
      Emit(new{@event="bind",id=id});return true;
    };
    handlers["checkReply"]=async a=>{
      string id=Key(a),code=Str(a,"code");
      if(!Regex.IsMatch(code,@"\A[A-F0-9]{12}\z")||!owners.ContainsKey(id)||owners[id]!=Str(a,"profile"))
        throw new Exception("请打开原成员的聊天页，再找回回复。");
      string token;tokens.TryGetValue(id,out token);
      return await PageAction(id,"read",new{token=token,code=code});
    };
    handlers["page"]=async a=>{
      string id=Key(a),op=Str(a,"action"),code=Str(a,"code"),prompt=Str(a,"prompt");
      string turn,token;
      bool receipt=op=="read"||op=="ack";
      bool active=awaitingReply.TryGetValue(id,out turn)&&turn==code;
      if(!Regex.IsMatch(op,"^(check|fill|send|ack|read|fileReady)$")||(receipt&&!active))throw new Exception("当前回合已结束。");
      if(!tokens.TryGetValue(id,out token)&&!receipt)throw new Exception("请在网页点击输入框并接入对话。");
      if(!receipt)await CheckDestination(id,op=="send");
      if(op=="ack"&&token==null)return new{cleared=true};
      if(prompt.Length>35000)throw new Exception("发言太长，请缩短共享资料。");
      if(op!="check"&&op!="fileReady"&&!Regex.IsMatch(code,"^[A-F0-9]{12}$"))throw new Exception("无效的回合。");
      if(op=="send")awaitingReply[id]=code;
      var result=await PageAction(id,op,new{token=token,prompt=prompt,code=code});
      if(op=="read"&&result.ContainsKey("text")&&awaitingReply.TryGetValue(id,out turn)&&turn==code)awaitingReply.Remove(id);
      return result;
    };
  }
}
