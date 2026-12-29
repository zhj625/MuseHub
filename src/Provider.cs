using System;
using System.Text;
using System.Text.RegularExpressions;
using System.Security.Cryptography;
using System.IO;
using System.Threading.Tasks;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Windows.Forms;
using Obj = System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  static string ProviderPath(string id){
    if(!Regex.IsMatch(id,@"\A[A-F0-9]{12}\z"))throw new Exception("接口编号无效。");
    return Path.Combine(data,"providers",id+".bin");
  }
  static Uri Endpoint(string raw){
    Uri uri;
    if(!Uri.TryCreate(raw,UriKind.Absolute,out uri)||uri.Scheme!="https"||uri.IsLoopback||
       uri.HostNameType!=UriHostNameType.Dns||uri.UserInfo!=""||uri.Query!=""||uri.Fragment!=""||
       !uri.AbsolutePath.EndsWith("/chat/completions",StringComparison.Ordinal)||raw.Length>512)
       throw new Exception("请填写可信的 HTTPS 完整地址，以 /chat/completions 结尾。不要带密钥、查询参数或登录信息。");
    return uri;
  }
  static Obj ReadProvider(string id){
    try{
      var bytes=ProtectedData.Unprotect(File.ReadAllBytes(ProviderPath(id)),Encoding.UTF8.GetBytes(id),DataProtectionScope.CurrentUser);
      return js.Deserialize<Obj>(Encoding.UTF8.GetString(bytes));
    }catch{throw new Exception("当前 Windows 用户没有此接口配置，请重新配置。");}
  }
  static string ParseAnswer(string body){
    try{
      var choices=(System.Collections.ArrayList)js.Deserialize<Obj>(body)["choices"];
      string result=Str((Obj)((Obj)choices[0])["message"],"content").Trim();
      if(result.Length>0&&result.Length<=60000)return result;
    }catch{}
    throw new Exception("接口未返回可用的文字回复，未自动重发。");
  }
  // Preview and submit use the same immutable local request values. The fixture
  // exercises this boundary without opening a network client or storing prompts.
  int providerFixtureApprovals=0,providerFixtureSubmits=0;
  string providerFixtureDecision="yes";
  bool providerFixtureExact=false;
  string providerFixtureApprovalFingerprint="";
  static string ProviderRequestFingerprint(Uri uri,string body){
    using(var hash=SHA256.Create())return Convert.ToBase64String(hash.ComputeHash(Encoding.UTF8.GetBytes(uri.AbsoluteUri+"\n"+body)));
  }
  bool ConfirmProvider(Uri uri,string model,string prompt,string body){
    if(test){
      providerFixtureApprovals++;
      var request=js.Deserialize<Obj>(body);
      var messages=(System.Collections.ArrayList)request["messages"];
      providerFixtureExact=Str(request,"model")==model&&messages.Count==1&&
        Str((Obj)messages[0],"role")=="user"&&Str((Obj)messages[0],"content")==prompt&&
        uri.AbsoluteUri.EndsWith("/chat/completions",StringComparison.Ordinal);
      providerFixtureApprovalFingerprint=ProviderRequestFingerprint(uri,body);
      if(providerFixtureDecision=="cancel"){providerFixtureDecision="yes";providerFixtureApprovalFingerprint="";return false;}
      return true;
    }
    using(var dialog=new Form()){
      dialog.Text="外部接口发送确认";
      dialog.StartPosition=FormStartPosition.CenterParent;
      dialog.Width=760;dialog.Height=650;dialog.MinimizeBox=false;dialog.MaximizeBox=true;
      var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=1,RowCount=3,Padding=new Padding(12)};
      layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
      layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));
      layout.RowStyles.Add(new RowStyle(SizeType.AutoSize));
      var info=new TextBox{ReadOnly=true,Multiline=true,WordWrap=true,ScrollBars=ScrollBars.Vertical,Dock=DockStyle.Top,Height=118,
        Text="目标 HTTPS 地址："+uri.AbsoluteUri+"\r\n模型："+model+" · "+prompt.Length+" 字符\r\n下方为本次完整发送内容。服务可能计费；已提交的请求无法撤回。"};
      var tabs=new TabControl{Dock=DockStyle.Fill};
      var readable=new TabPage("完整发送文字");
      readable.Controls.Add(new TextBox{ReadOnly=true,Multiline=true,ScrollBars=ScrollBars.Both,WordWrap=true,Dock=DockStyle.Fill,MaxLength=0,Text=prompt});
      var raw=new TabPage("实际 JSON 请求");
      raw.Controls.Add(new TextBox{ReadOnly=true,Multiline=true,ScrollBars=ScrollBars.Both,WordWrap=false,Dock=DockStyle.Fill,MaxLength=0,Text=body});
      tabs.TabPages.Add(readable);tabs.TabPages.Add(raw);
      var controls=new FlowLayoutPanel{Dock=DockStyle.Fill,AutoSize=true,FlowDirection=FlowDirection.RightToLeft};
      var cancel=new Button{Text="取消",DialogResult=DialogResult.Cancel,AutoSize=true};
      var accept=new Button{Text="确认向该服务发送",DialogResult=DialogResult.Yes,AutoSize=true};
      controls.Controls.Add(cancel);controls.Controls.Add(accept);
      layout.Controls.Add(info,0,0);layout.Controls.Add(tabs,0,1);layout.Controls.Add(controls,0,2);
      dialog.Controls.Add(layout);dialog.CancelButton=cancel;dialog.Shown+=(s,e)=>cancel.Focus();
      return dialog.ShowDialog(this)==DialogResult.Yes;
    }
  }
  async Task<object> AskProvider(Obj a){
    Obj config;Uri uri;string model,prompt,body;
    try{
      config=ReadProvider(Key(a));uri=Endpoint(Str(config,"url"));
      model=Str(config,"model");prompt=Str(a,"prompt");
      if(prompt.Length<1||prompt.Length>80000)throw new Exception("发送内容过长或为空。");
      if(test&&(!(upgrade||product33)||uri.Host!="example.invalid"||prompt.Contains("为客户端解析回复")))throw new Exception("离线测试不允许外部请求。");
      body=js.Serialize(new{model=model,stream=false,messages=new[]{new{role="user",content=prompt}}});
    }catch(Exception ex){throw new Exception("[PROVIDER_NOT_SENT] "+ex.Message);}
    if(!ConfirmProvider(uri,model,prompt,body))
      throw new Exception("[PROVIDER_NOT_SENT] 已取消，本次接口请求未发送。");
    if(test){
      providerFixtureSubmits++;
      providerFixtureExact=providerFixtureExact&&providerFixtureApprovalFingerprint==ProviderRequestFingerprint(uri,body);
      providerFixtureApprovalFingerprint="";
      // Reset simulated decision per request. No fixture pathway can perform HTTP.
      var decision=providerFixtureDecision;providerFixtureDecision="yes";
      if(decision=="unknown")throw new Exception("[PROVIDER_DELIVERY_UNKNOWN] 模拟超时，送达情况未知，未自动重发。");
      return ParseAnswer("{\"choices\":[{\"message\":{\"content\":\"模拟接口回复\"}}]}");
    }
    try{
      using(var client=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false,UseCookies=false,UseDefaultCredentials=false})){
        client.Timeout=TimeSpan.FromSeconds(110);client.MaxResponseContentBufferSize=2097152;
        client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",Str(config,"token"));
        using(var post=new StringContent(body,Encoding.UTF8,"application/json"))
        using(var response=await client.PostAsync(uri,post)){
          if(!response.IsSuccessStatusCode)throw new Exception("接口返回 HTTP "+(int)response.StatusCode+"。未重试，未跟随重定向。");
          return ParseAnswer(await response.Content.ReadAsStringAsync());
        }
      }
    }catch(TaskCanceledException){throw new Exception("[PROVIDER_DELIVERY_UNKNOWN] 接口超时，送达情况未知，请核对后再试。");}
     catch(HttpRequestException){throw new Exception("[PROVIDER_DELIVERY_UNKNOWN] 接口请求未完成，请核对送达情况。未自动重发。");}
     catch(Exception ex){throw new Exception("[PROVIDER_DELIVERY_UNKNOWN] "+ex.Message);}
  }
  void Providers(){
    handlers["providerSave"]=a=>{
      string id=Key(a),token=Str(a,"token"),model=Str(a,"model");
      var uri=Endpoint(Str(a,"url"));
      if(!Regex.IsMatch(model,@"\A[A-Za-z0-9._/:-]{1,128}\z")||!Regex.IsMatch(token,@"\A[!-~]{4,3072}\z"))throw new Exception("请检查模型名称和密钥格式。");
      var raw=Encoding.UTF8.GetBytes(js.Serialize(new{url=uri.AbsoluteUri,model=model,token=token}));
      var path=ProviderPath(id);Directory.CreateDirectory(Path.GetDirectoryName(path));
      var tmp=path+".tmp";
      File.WriteAllBytes(tmp,ProtectedData.Protect(raw,Encoding.UTF8.GetBytes(id),DataProtectionScope.CurrentUser));
      if(File.Exists(path))File.Replace(tmp,path,null);else File.Move(tmp,path);
      return Task.FromResult<object>(new{host=uri.IdnHost,model=model});
    };
    handlers["providerInfo"]=a=>{
      try{
        var c=ReadProvider(Key(a));
        return Task.FromResult<object>(new{host=Endpoint(Str(c,"url")).IdnHost,model=Str(c,"model")});
      }catch{return Task.FromResult<object>(null);}
    };
    handlers["providerChat"]=AskProvider;
    if(test&&(upgrade||product33))handlers["providerFixture"]=a=>{
      var decision=Str(a,"decision");
      if(decision=="yes"||decision=="cancel"||decision=="unknown")providerFixtureDecision=decision;
      return Task.FromResult<object>(new{approvals=providerFixtureApprovals,submits=providerFixtureSubmits,exact=providerFixtureExact});
    };
  }
}

