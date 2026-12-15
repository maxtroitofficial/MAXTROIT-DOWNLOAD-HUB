package com.maxtroit.fmradio;
import android.app.Application;
import android.os.Build;
import android.util.Log;
import java.io.File;
import java.io.FileOutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;

public class FMRadioApplication extends Application {
 @Override public void onCreate() {
  super.onCreate();
  final Thread.UncaughtExceptionHandler previous=Thread.getDefaultUncaughtExceptionHandler();
  Thread.setDefaultUncaughtExceptionHandler((thread,error)->{
   try {
    StringWriter sw=new StringWriter();error.printStackTrace(new PrintWriter(sw));
    String report="time="+System.currentTimeMillis()+"\\nthread="+thread.getName()+"\\ndevice="+Build.MANUFACTURER+" "+Build.MODEL+"\\nandroid="+Build.VERSION.RELEASE+" api="+Build.VERSION.SDK_INT+"\\n\\n"+sw;
    File f=new File(getFilesDir(),"fm-crash.log");
    FileOutputStream out=new FileOutputStream(f,false);out.write(report.getBytes(java.nio.charset.StandardCharsets.UTF_8));out.close();
    Log.e("FMRadio","Uncaught app exception; report saved",error);
   } catch(Exception writeError){Log.e("FMRadio","Could not save crash report",writeError);}
   if(previous!=null)previous.uncaughtException(thread,error);
  });
 }
}
