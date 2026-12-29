// External text providers are configured independently from website profiles.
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
  async Task<object> AskProvider(Obj a){
    var config=ReadProvider(Key(a));
    var uri=Endpoint(Str(config,"url"));string model=Str(config,"model"),prompt=Str(a,"prompt");
    if(prompt.Length<1||prompt.Length>80000)throw new Exception("发送内容过长或为空。");
    if(test){
      if(!upgrade||uri.Host!="example.invalid"||prompt.Contains("为客户端解析回复"))throw new Exception("离线测试不允许外部请求。");
      return ParseAnswer("{\"choices\":[{\"message\":{\"content\":\"模拟接口回复\"}}]}");
    }
    if(MessageBox.Show(this,"将向 "+uri.IdnHost+" 的 "+model+" 发送本次请求（"+prompt.Length+" 字符）。可能含本话题近期消息、角色、群成员名、共享资料、知识条目和引用。该服务可能计费。确认发送？","外部接口确认",MessageBoxButtons.YesNo,MessageBoxIcon.Warning,MessageBoxDefaultButton.Button2)!=DialogResult.Yes)
      throw new Exception("已取消，本次接口请求未发送。");
    using(var client=new HttpClient(new HttpClientHandler{AllowAutoRedirect=false,UseCookies=false,UseDefaultCredentials=false})){
      client.Timeout=TimeSpan.FromSeconds(110);client.MaxResponseContentBufferSize=2097152;
      client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",Str(config,"token"));
      var body=js.Serialize(new{model=model,stream=false,messages=new[]{new{role="user",content=prompt}}});
      try{
        using(var post=new StringContent(body,Encoding.UTF8,"application/json"))
        using(var response=await client.PostAsync(uri,post)){
          if(!response.IsSuccessStatusCode)throw new Exception("接口返回 HTTP "+(int)response.StatusCode+"。未重试，未跟随重定向。");
          return ParseAnswer(await response.Content.ReadAsStringAsync());
        }
      }catch(TaskCanceledException){throw new Exception("接口超时，送达情况未知，请核对后再试。");}
       catch(HttpRequestException){throw new Exception("接口请求未完成，请检查网络或返回大小。");}
    }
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
  }
}
