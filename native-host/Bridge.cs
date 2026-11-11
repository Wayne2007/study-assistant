using System;
using System.IO;
using System.IO.Pipes;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Collections.Generic;
class Bridge {
 static object outputLock=new object();static Stream output=Console.OpenStandardOutput();
 static JavaScriptSerializer Serializer(){return new JavaScriptSerializer{MaxJsonLength=12*1024*1024,RecursionLimit=100};}
 static void Write(string json){var bytes=Encoding.UTF8.GetBytes(json);if(bytes.Length>1024*1024){string id="";try{id=Convert.ToString(Serializer().Deserialize<Dictionary<string,object>>(json)["id"]);}catch{}json=Serializer().Serialize(new{id=id,ok=false,error="回答过大，未发送，请缩小问题范围。"});}bytes=Encoding.UTF8.GetBytes(json);lock(outputLock){output.Write(BitConverter.GetBytes(bytes.Length),0,4);output.Write(bytes,0,bytes.Length);output.Flush();}}
 static byte[] ReadExact(Stream s,int count){var b=new byte[count];int read=0,n;while(read<count){n=s.Read(b,read,count-read);if(n==0)return null;read+=n;}return b;}
 static int Main(string[] args){
 string file=Environment.GetEnvironmentVariable("STUDY_ASSISTANT_CONFIG")??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),"StudyAssistant","bridge.json");
 Dictionary<string,object> config;
 try{config=Serializer().Deserialize<Dictionary<string,object>>(File.ReadAllText(file,Encoding.UTF8));if(args.Length==0||args[0]!=Convert.ToString(config["allowedOrigin"]))return 1;}catch{return 1;}
 var input=Console.OpenStandardInput();
 while(true){var header=ReadExact(input,4);if(header==null)break;int length=BitConverter.ToInt32(header,0);if(length<1||length>12*1024*1024)return 1;var bytes=ReadExact(input,length);if(bytes==null)break;string json=Encoding.UTF8.GetString(bytes);ThreadPool.QueueUserWorkItem(delegate{
 string id="";try{var request=Serializer().Deserialize<Dictionary<string,object>>(json);id=Convert.ToString(request["id"]);using(var pipe=new NamedPipeClientStream(".",Convert.ToString(config["pipeName"]),PipeDirection.InOut,PipeOptions.None)){pipe.Connect(2500);var payload="{\"token\":"+Serializer().Serialize(config["token"])+",\"request\":"+json+"}\n";var data=Encoding.UTF8.GetBytes(payload);pipe.Write(data,0,data.Length);pipe.Flush();using(var reader=new StreamReader(pipe,new UTF8Encoding(false))){var reply=reader.ReadLine();Write(reply??Serializer().Serialize(new{id=id,ok=false,error="桌面连接已结束。"}));}}}catch{Write(Serializer().Serialize(new{id=id,ok=false,error="无法连接学习助手，请先启动桌面软件。"}));}
 });}
 return 0;
 }
}
