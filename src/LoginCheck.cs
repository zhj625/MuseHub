using System;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Obj=System.Collections.Generic.Dictionary<string,object>;

partial class Hub {
  // Never used against the user's profiles. Exercise four empty, throwaway profiles.
  void AddLoginCheck(){
    if(mode=="--recovery")handlers["recovered"]=async a=>{
      string id=Key(a);
      var st=visits[id];
      for(int i=0;i<100;i++){
        await Task.Delay(100);
        if(st.Area=="editor"&&st.Attempt==1&&st.Tab.Visible&&!waiting.Visible)return true;
      }
      throw new Exception("Recovery "+st.Area+" "+st.Attempt+" "+st.Failure);
    };
    if(mode!="--login")return;
    handlers["checkLogin"]=async a=>{
      var id=Key(a);
      var tab=tabs[id];
      var w=tab.CoreWebView2;
      for(int i=0;i<220;i++){
        await Task.Delay(380);
        if(!IsChat(w.Source))continue;
        bool ready=false;
        try{ready=(await w.ExecuteScriptAsync(@"Array.from(document.querySelectorAll('input')).some(x=>{let r=x.getBoundingClientRect(); return !x.disabled && x.type!=='hidden' && r.width>60 && r.height>10 && r.bottom>0 && r.top<innerHeight && getComputedStyle(x).visibility!=='hidden'})"))=="true";}catch{}
        if(ready){
          await Task.Delay(500);
          if(shown!=id||waiting.Visible||!tab.Visible||tab.ClientSize.Width<160||tab.ClientSize.Height<160)throw new Exception("Account view is not visible.");
          if(id.StartsWith("D")){
            using(var output=File.Create(Path.Combine(root,"build","login-empty-test.png")))
              await w.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,output);
          }
          return new{visible=true,profile=w.Profile.ProfileName==("Muse_"+id),width=tab.ClientSize.Width,height=tab.ClientSize.Height};
        }
      }
      return new{visible=false,host=new Uri(w.Source).Host};
    };
  }
}
