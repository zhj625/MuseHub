using System;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Windows.Forms;
using System.Xml;
using System.Xml.Linq;
using System.Runtime.InteropServices;
partial class Hub {
  [ComImport, Guid("89BCB740-6119-101A-BCB7-00DD010655AF"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface TextFilter{
    [PreserveSig] int Init(uint flags,uint count,IntPtr attributes,out uint result);
    [PreserveSig] int GetChunk(IntPtr chunk);
    [PreserveSig] int GetText(ref uint count,IntPtr value);
  }
  [DllImport("query.dll",CharSet=CharSet.Unicode,ExactSpelling=true)]
  static extern int LoadIFilter(string path,IntPtr outer,out TextFilter filter);
  [ComImport,Guid("B824B49D-22AC-4161-AC8A-9916E8FA3F7F"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface StreamInit { void Initialize(System.Runtime.InteropServices.ComTypes.IStream stream,uint mode); }
  [ComImport,Guid("00000109-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface StreamPersist { void GetClassID(out Guid cls); [PreserveSig] int IsDirty(); void Load(System.Runtime.InteropServices.ComTypes.IStream stream); }
  [DllImport("shlwapi.dll",CharSet=CharSet.Unicode,ExactSpelling=true,PreserveSig=false)]
  static extern void SHCreateStreamOnFileEx(string path,uint mode,uint attrib,bool create,IntPtr template,out System.Runtime.InteropServices.ComTypes.IStream stream);
  static string PdfText(string path){
    TextFilter f;
    if(LoadIFilter(path,IntPtr.Zero,out f)<0||f==null){
      var builtin=Activator.CreateInstance(Type.GetTypeFromCLSID(new Guid("6C337B26-3E38-4F98-813B-FBA18BAB64F5")));
      f=(TextFilter)builtin;
      System.Runtime.InteropServices.ComTypes.IStream stream;
      SHCreateStreamOnFileEx(path,32,0,false,IntPtr.Zero,out stream);
      try{
        if(builtin is StreamInit)((StreamInit)builtin).Initialize(stream,0);
        else ((StreamPersist)builtin).Load(stream);
      }finally{Marshal.ReleaseComObject(stream);}
    }
    IntPtr chunk=Marshal.AllocHGlobal(128),buf=Marshal.AllocHGlobal(8192);
    try{
      uint flags;
      var text=new StringBuilder();
      if(f.Init(0x5F,0,IntPtr.Zero,out flags)<0)throw new Exception("无法初始化 PDF 文本筛选器。");
      for(int i=0;i<5000&&text.Length<24000&&f.GetChunk(chunk)==0;i++){
        if((Marshal.ReadInt32(chunk,8)&1)==0)continue;
        
        while(text.Length<24000){
          uint n=4096;int r=f.GetText(ref n,buf);if(r<0||n==0||n>4096)break;
          text.Append(Marshal.PtrToStringUni(buf,(int)n));if(r!=0)break;
        }
        text.AppendLine();
      }
      return text.ToString();
    }finally{Marshal.FreeHGlobal(buf);Marshal.FreeHGlobal(chunk);Marshal.ReleaseComObject(f);}
  }
  static XDocument XmlPart(ZipArchiveEntry entry){
    if(entry==null)throw new Exception("找不到正文。");
    if(entry.Length>8000000)throw new Exception("文档内容过大。");
    using(var stream=entry.Open())
    using(var xml=XmlReader.Create(stream,new XmlReaderSettings{DtdProcessing=DtdProcessing.Prohibit,XmlResolver=null,MaxCharactersInDocument=8000000}))
      return XDocument.Load(xml);
  }
  static string DocText(string path){
    if(new FileInfo(path).Length>8388608)throw new Exception("请选择 8 MB 内文件。");
    string ext=Path.GetExtension(path).ToLowerInvariant();
    if(ext==".txt"||ext==".md"||ext==".csv")return File.ReadAllText(path,new UTF8Encoding(false,true));
    if(ext==".pdf")return PdfText(path);
    if(ext!=".docx"&&ext!=".xlsx")throw new Exception("请选择 DOCX、XLSX、PDF 或 UTF-8 文本。");
    using(var stream=File.OpenRead(path))
    using(var zip=new ZipArchive(stream,ZipArchiveMode.Read)){
      if(zip.Entries.Count>2000||zip.Entries.Sum(e=>e.Length)>40000000)throw new Exception("文档解压后过大。");
      var result=new StringBuilder();
      if(ext==".docx"){
        foreach(var p in XmlPart(zip.GetEntry("word/document.xml")).Descendants().Where(e=>e.Name.LocalName=="p")){
          result.AppendLine(String.Concat(p.Descendants().Where(e=>e.Name.LocalName=="t").Select(e=>e.Value)));
          if(result.Length>=24000)break;
        }
      }else{
        var strings=zip.GetEntry("xl/sharedStrings.xml");
        var values=strings==null?new string[0]:XmlPart(strings).Descendants().Where(e=>e.Name.LocalName=="si").Select(e=>e.Value).ToArray();
        foreach(var part in zip.Entries.Where(e=>Regex.IsMatch(e.FullName,@"^xl/worksheets/sheet\d+\.xml$"))){
          result.AppendLine("["+part.Name+"]");
          foreach(var row in XmlPart(part).Descendants().Where(e=>e.Name.LocalName=="row")){
            foreach(var cell in row.Elements().Where(e=>e.Name.LocalName=="c")){
              var v=cell.Elements().FirstOrDefault(e=>e.Name.LocalName=="v"||e.Name.LocalName=="is");
              if(v==null)continue;
              int idx;string val=v.Value;
              if((string)cell.Attribute("t")=="s"&&int.TryParse(val,out idx)&&idx>=0&&idx<values.Length)val=values[idx];
              result.Append((string)cell.Attribute("r")).Append("=").Append(val).Append('\t');
              if(result.Length>=24000)break;
            }
            result.AppendLine();if(result.Length>=24000)break;
          }
          if(result.Length>=24000)break;
        }
      }
      return result.ToString();
    }
  }
  void Reading(){
    handlers["document"]=async a=>{
      string path;
      using(var d=new OpenFileDialog{Filter="本地文档|*.txt;*.md;*.csv;*.docx;*.xlsx;*.pdf",CheckFileExists=true}){
        if(d.ShowDialog(this)!=DialogResult.OK)return null;path=d.FileName;
      }
      string s;
      try{s=(await Task.Run(()=>DocText(path))).Replace("\0","").Trim();}
      catch(Exception){throw new Exception("读取失败，请检查格式、加密和文件大小。PDF 需要系统文本筛选器。");}
      if(s.Length==0)throw new Exception("没有可提取的文字。扫描图像需要先做文字识别。");
      return new{name=Path.GetFileName(path),text=s.Substring(0,Math.Min(s.Length,24000)),cut=s.Length>=24000};
    };
    if(upgrade)handlers["docTest"]=async a=>{
      var file=Str(a,"file");if(!Regex.IsMatch(file,@"\Asample\.(pdf|docx|xlsx|txt)\z"))throw new Exception("fixture");
      return await Task.Run(()=>DocText(Path.Combine(root,"build","musehub-upgrade-"+file)));
    };
    var tray=new NotifyIcon{Icon=this.Icon,Text="MuseHub"};
    tray.Click+=(s,e)=>{Show();WindowState=FormWindowState.Normal;Activate();};
    FormClosed+=(s,e)=>{tray.Visible=false;tray.Dispose();};
    handlers["alert"]=a=>{
      if(!test&&(WindowState==FormWindowState.Minimized||!ContainsFocus)){
        tray.Visible=true;tray.ShowBalloonTip(3500,"MuseHub","有新回复，请回到应用查看。",ToolTipIcon.Info);
      }
      return Task.FromResult<object>(true);
    };
  }
}
