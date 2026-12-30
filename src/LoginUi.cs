using System;
using System.Drawing;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.IO;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

partial class Hub {
  // The login monitor can observe element visibility, never form values, messages or URLs with parameters.
  private const string SignInState=@"(()=>{
    if(!document.body || location.protocol!=='https:')return 'empty';
    const seen=selector=>Array.from(document.querySelectorAll(selector)).some(x=>{
      const r=x.getBoundingClientRect(),cs=getComputedStyle(x);
      return r.width>8&&r.height>6&&cs.visibility!=='hidden'&&cs.display!=='none'&&cs.opacity!=='0';
    });
    if(seen('input[type=password],input[type=email],input[type=tel],iframe[src*=captcha],iframe[src*=challenge],input[autocomplete=username],input[autocomplete=one-time-code]'))return 'form';
    if(seen('textarea,[contenteditable=true],[contenteditable=plaintext-only],[role=textbox]'))return 'editor';
    if(seen('input:not([type]),input[type=text]'))return 'form';
    if(seen('button,[role=button],form,iframe,a[href],h1,h2,p,main article,[role=main] [tabindex],canvas,video'))return 'page';
    // Inspect layout only. No page text, links or form values leave the page.
    if(document.body.childElementCount>0){
      const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
      const rect=document.createRange();
      let node;
      for(let i=0;i<150&&(node=walker.nextNode());i++){
        rect.selectNodeContents(node);
        const box=rect.getBoundingClientRect();
        if(box.width>10&&box.height>6)return 'partial';
      }
      if(seen('img,svg,[role=progressbar]'))return 'partial';
    }
    return 'empty';
  })()";
  class LoginState {
    public WebView2 Tab;
    public string Published="",Id, Host="", Failure="", Area="waiting";
    public int Attempt=0, Step=0;
    public ulong Latest;
    public bool Initial, Locked, Completed, Cancelled, HomeRequest, NextCheck, ValidDocument;
    public DateTime Start=DateTime.UtcNow;
    public DateTime Changed=DateTime.UtcNow;
  }
  readonly Dictionary<string,LoginState> visits=new Dictionary<string,LoginState>();
  readonly Label hint=new Label{Dock=DockStyle.Top,Height=44,Padding=new Padding(10,0,8,0),
    AutoEllipsis=true,TextAlign=ContentAlignment.MiddleLeft,BackColor=Color.FromArgb(241,240,255),ForeColor=Color.FromArgb(69,55,155)};
  readonly Panel waiting=new Panel{Dock=DockStyle.Fill,BackColor=Color.FromArgb(248,249,253),Visible=false};
  readonly Label waitTitle=new Label{AutoSize=false,Dock=DockStyle.Top,Height=52,TextAlign=ContentAlignment.MiddleCenter};
  readonly Label waitText=new Label{AutoSize=false,Dock=DockStyle.Top,Height=78,TextAlign=ContentAlignment.TopCenter,Padding=new Padding(14,6,14,0),ForeColor=Color.FromArgb(81,88,104)};
  readonly Panel actionArea=new Panel {Dock=DockStyle.Top,Height=52};
  readonly Button tryAgain=new Button{Width=166,Height=39,Text="重新打开登录页",FlatStyle=FlatStyle.Flat,BackColor=Color.FromArgb(91,76,218),ForeColor=Color.White,Cursor=Cursors.Hand};
  void CreateLoginPanel(){
    var inner=new Panel{Height=200,BackColor=waiting.BackColor};
    waitTitle.Font=new Font("Microsoft YaHei UI",14,FontStyle.Bold);
    tryAgain.FlatAppearance.BorderSize=0;tryAgain.Click+=(s,e)=>RestartSelected();
    actionArea.Controls.Add(tryAgain);
    actionArea.Resize+=(s,e)=>tryAgain.Left=(actionArea.Width-tryAgain.Width)/2;
    inner.Controls.Add(actionArea);inner.Controls.Add(waitText);inner.Controls.Add(waitTitle);
    waiting.Controls.Add(inner);
    waiting.Resize+=(s,e)=>{inner.Width=waiting.ClientSize.Width;inner.Top=Math.Max(10,(waiting.ClientSize.Height-inner.Height)/2);};
    browserArea.Controls.Add(waiting);
  }
  bool Current(LoginState state){
    LoginState current;
    return !IsDisposed&&!Disposing&&!state.Tab.IsDisposed&&visits.TryGetValue(state.Id,out current)&&current==state;
  }
  static string ShortHost(string url){
    Uri u;return Uri.TryCreate(url,UriKind.Absolute,out u)&&u.Scheme=="https"?u.Host:"";
  }
  void RepaintPage(LoginState state){
    if(!Current(state))return;
    if(state.Published!=state.Area){
      state.Published=state.Area;
      var publishedStatus=state.Area=="waiting"?"连接中":state.Area=="failed"?"网页异常":state.Area=="form"?"待登录或验证":state.Area=="editor"?"待接入":"待确认";
      Emit(new{@event="web",id=state.Id,status=publishedStatus,retries=state.Attempt,reason=state.Failure});
    }
    if(shown!=state.Id)return;
    string host=state.Host;
    address.Text=alias+"    ·    "+(host.Length>0?host:"正在打开");
    bool failed=state.Area=="failed", loading=state.Area=="waiting";
    var seconds=Math.Max(0,(int)(DateTime.UtcNow-state.Start).TotalSeconds);
    string status;
    if(failed)status="登录页未能打开。可以重试，不会清除已保存的账号。";
    else if(loading)status="正在连接 Muse 官网，请等待登录框出现。";
    else if(state.Area=="form")status="请在下方官网输入手机号或邮箱，点「继续」并按网页提示验证。";
    else if(state.Area=="editor")status="打开一个空白聊天，点一下输入框，再点上方「接入对话」。";
    else status="请在下方官网完成登录。进入聊天后，再点「接入对话」。";
    if(hint.Text!=status)hint.Text=status;
    hint.Visible=!fixture||mode=="--recovery";
    if(loading||failed){
      string title=failed?(state.Failure=="空白页"?"页面还未显示内容":"连接中断，请重试"):state.Attempt>0?"正在重新连接 Muse":"正在打开 Muse 登录页";
      if(waitTitle.Text!=title)waitTitle.Text=title;
      string retry=state.Attempt>0?"  ·  已重试 "+state.Attempt+" 次":"";
      string explain=failed?((state.Failure=="blocked"?"该跳转不在支持的登录网站内。":state.Failure=="空白页"?"已收到网页，仍在等待内容显示。可以手动重开。":"未能载入可用页面，请检查网络后重试。")+"\n"+(host.Length>0?host+"   ":"")+state.Failure):
        ("首次打开可能经过多次跳转，无需反复点击。\n已等待 "+seconds+" 秒"+retry);
      if(waitText.Text!=explain)waitText.Text=explain;
      tryAgain.Visible=failed||seconds>26;
      waiting.Visible=true;waiting.BringToFront();
    }else{
      waiting.Visible=false;state.Tab.BringToFront();
    }
  }
  void RestartSelected(){
    LoginState state;
    if(!visits.TryGetValue(shown,out state)||!Current(state))return;
    if(!state.Initial&&state.Area!="failed"&&MessageBox.Show(this,"将返回 Muse 首页，未提交的内容可能丢失。继续吗？","重新打开登录页",MessageBoxButtons.YesNo)!=DialogResult.Yes)return;
    BeginLogin(state);
  }
  void BeginLogin(LoginState state){
    state.Start=DateTime.UtcNow;state.Attempt=0;state.Locked=false;state.Initial=true;
    GoHome(state);
  }
  void GoHome(LoginState state){
    state.Area="waiting";state.Failure="";state.Cancelled=false;state.Completed=false;state.ValidDocument=false;
    state.HomeRequest=true;state.Changed=DateTime.UtcNow;state.Host=ShortHost(startUrl);
    RepaintPage(state);
    try{
      var url=startUrl;
      if(mode=="--recovery"&&state.Attempt==0)url="https://fixture.example/empty.html";
      state.Tab.CoreWebView2.Navigate(url);
    }catch{state.Initial=false;state.Area="failed";state.Failure="页面初始化失败";RepaintPage(state);}
  }
  void WatchLogin(string id,WebView2 tab,bool directSide=false){
    var state=new LoginState{Id=id,Tab=tab};
    visits[id]=state;
    var w=tab.CoreWebView2;
    w.NavigationStarting+=(s,e)=>{
      if(!Current(state))return;
      if(directSide&&!Private404NavigationStarting(id,tab,e)){e.Cancel=true;return;} if(Quota346ShouldBlockProgrammaticNav(id,tab,e)){e.Cancel=true;return;}
      Private403Invalidate(id);InvalidateBinding(id);
      state.Latest=e.NavigationId;state.Step++;state.Changed=DateTime.UtcNow;
      state.Completed=false;state.ValidDocument=false;state.Host=ShortHost(e.Uri);state.Cancelled=e.Cancel;
      state.Failure=e.Cancel?"blocked":"";
      if(!state.HomeRequest&&!e.IsRedirected&&e.IsUserInitiated)state.Locked=true;
      state.HomeRequest=false;
      if(state.Initial&&!state.Locked)state.Area="waiting";else state.Area="page";
      if(test)File.AppendAllText(report,id[0]+" "+state.Host+" locked="+state.Locked+" redirected="+e.IsRedirected+" allowed="+(!e.Cancel)+"\n");
      RepaintPage(state);
    };
    w.SourceChanged+=(s,e)=>{if(Current(state)){if(directSide)Private404ObserveDirectSource(id,tab);Private403ObserveSource(id);state.Host=ShortHost(w.Source);RepaintPage(state);}};
    w.NavigationCompleted+=(s,e)=>{
      if(!Current(state)||e.NavigationId!=state.Latest)return;
      state.Completed=true;state.ValidDocument=e.IsSuccess&&!state.Cancelled;state.Changed=DateTime.UtcNow;
      if(!state.Cancelled)state.Failure=e.IsSuccess?"":e.WebErrorStatus.ToString();
      if(mode=="--recovery"&&state.Attempt==0&&id.StartsWith("A"))state.Failure="ConnectionAborted";
      if(test)File.AppendAllText(report,id[0]+" status="+e.HttpStatusCode+" "+(state.Failure==""?"OK":state.Failure)+"\n");
      if(!state.Initial&&e.IsSuccess)state.Area="page";
      RepaintPage(state);
    };
    w.ProcessFailed+=(s,e)=>{
      if(!Current(state))return;
      Private403Invalidate(id);InvalidateBinding(id);
      if(e.ProcessFailedKind==CoreWebView2ProcessFailedKind.RenderProcessExited){
        state.Failure="页面进程已退出";state.Locked=false;state.Area="failed";state.Initial=false;RepaintPage(state);
      }
    };
    if(directSide){Private404StartInitial(id,tab,state);return;} if(fixture&&mode!="--recovery"&&mode!="--batch"){state.Area="page";state.Initial=false;w.Navigate(startUrl);return;}
    BeginLogin(state);MonitorLogin(state);
  }
  bool CanRetry(string reason){
    switch(reason){
      case "ConnectionAborted":case "ConnectionReset":case "Disconnected":
      case "Timeout":case "CannotConnect":case "HostNameNotResolved":
      case "ServerUnreachable":case "OperationCanceled":case "空白页":
      case "UnexpectedError":return true;
      default:return false;
    }
  }
  async void MonitorLogin(LoginState state){
    while(Current(state)){
      await Task.Delay((mode=="--batch"||mode=="--recovery")?100:state.Initial||state.NextCheck||state.Area=="failed"&&shown==state.Id?420:1600);
      if(!Current(state))return;
      if(!state.Initial&&!state.NextCheck&&(tokens.ContainsKey(state.Id)||
        (shown!=state.Id&&(state.Area!="page"&&state.Area!="failed"||(DateTime.UtcNow-state.Changed).TotalSeconds>35))))continue;
      state.NextCheck=false;
      var step=state.Step;
      var elapsed=(DateTime.UtcNow-state.Changed).TotalSeconds;
      var total=(DateTime.UtcNow-state.Start).TotalSeconds;
      string kind="empty";
      try{
        var w=state.Tab.CoreWebView2;
        if(ShortHost(w.Source)!=""&&AllowedForLogin(w.Source))kind=js.Deserialize<string>(await w.ExecuteScriptAsync(SignInState))??"empty";
      }catch{}
      if(!Current(state)||state.Step!=step)continue;
      bool usable=kind=="form"||kind=="editor"||((kind=="page"&&elapsed>3.5||kind=="partial"&&elapsed>12)&&state.ValidDocument);
      if(usable&&!state.Cancelled){
        if(kind=="partial")kind="page";
        state.Area=kind;state.Initial=false;state.Locked=true;state.Failure="";
        if(kind=="page")state.Completed=false;
        RepaintPage(state);continue;
      }
      if(!state.Initial){state.Completed=false;continue;}
      if(state.Cancelled){state.Area="failed";state.Initial=false;RepaintPage(state);continue;}
      bool blank=state.ValidDocument&&state.Completed&&kind=="empty"&&elapsed>(mode=="--recovery"?0.35:22);
      bool failed=state.Failure!=""&&elapsed>(mode=="--recovery"?0.15:2.5+2*state.Attempt);
      bool timeout=elapsed>38||total>70+38*state.Attempt;
      if(blank||failed||timeout){
        if(state.Failure=="")state.Failure=timeout?"Timeout":"空白页";
        if(!state.Locked&&state.Attempt<(state.Failure=="空白页"?1:3)&&CanRetry(state.Failure)){
          state.Attempt++;
          if(test)File.AppendAllText(report,idForLog(state)+" retry "+state.Failure+"\n");
          GoHome(state);continue;
        }
        state.Initial=false;
        state.Area=state.Locked?"page":"failed";
      }
      RepaintPage(state);
    }
  }
  string idForLog(LoginState state){return state.Id.Substring(0,1);}
  bool AllowedForLogin(string url){return fixture?IsChat(url):Allowed(url);}
}
