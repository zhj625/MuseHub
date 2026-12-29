using System;
using System.IO;
using System.Threading.Tasks;
#if SPEECH
using System.Speech.Synthesis;
#endif
partial class Hub {
#if SPEECH
  SpeechSynthesizer reader;
  static SpeechSynthesizer MakeVoice(){
    var voice=new SpeechSynthesizer();
    foreach(var item in voice.GetInstalledVoices()){
      if(item.Enabled&&item.VoiceInfo.Culture.TwoLetterISOLanguageName=="zh"){
        voice.SelectVoice(item.VoiceInfo.Name); break;
      }
    }
    return voice;
  }
#endif
  partial void Extra(){
#if SPEECH
    handlers["speak"]=a=>{
      if(reader!=null){reader.SpeakAsyncCancelAll();}
      string text=Str(a,"text");
      if(text.Length>0){
        if(reader==null)reader=MakeVoice();
        reader.SpeakAsync(text);
      }
      return Task.FromResult<object>(true);
    };
    FormClosed+=(s,e)=>{if(reader!=null){reader.SpeakAsyncCancelAll();reader.Dispose();}};
    if(fixture)handlers["voiceTest"]=a=>{
      using(var synth=MakeVoice())
      using(var buffer=new MemoryStream()){
        synth.SetOutputToWaveStream(buffer);synth.Speak("本地朗读测试");
        return Task.FromResult<object>(new{length=buffer.Length,culture=synth.Voice.Culture.Name});
      }
    };
#else
    handlers["speak"]=a=>{throw new Exception("本机缺少 Windows 语音合成组件。");};
#endif
  }
}
