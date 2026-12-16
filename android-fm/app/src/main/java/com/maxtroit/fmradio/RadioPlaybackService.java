package com.maxtroit.fmradio;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.media3.common.AudioAttributes;
import androidx.media3.common.C;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.DefaultLoadControl;
import androidx.media3.session.CommandButton;
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;
import androidx.media3.session.SessionCommand;
import androidx.media3.session.SessionResult;
import androidx.media3.session.SessionCommands;

import com.google.common.util.concurrent.Futures;
import com.google.common.util.concurrent.ListenableFuture;

import java.util.Collections;

@UnstableApi
public class RadioPlaybackService extends MediaSessionService {
 public static final String ACTION_PLAY="com.maxtroit.fmradio.PLAY";
 public static final String ACTION_PAUSE="com.maxtroit.fmradio.PAUSE";
 public static final String ACTION_STOP="com.maxtroit.fmradio.STOP";
 public static final String EXTRA_URL="radio_url", EXTRA_TITLE="radio_title", EXTRA_SUBTITLE="radio_subtitle", EXTRA_TARGET_LATENCY_MS="radio_target_latency_ms";
 private static final String COMMAND_STOP="com.maxtroit.fmradio.MEDIA_STOP";
 private ExoPlayer player;
 private MediaSession session;
 private final SessionCommand stopCommand=new SessionCommand(COMMAND_STOP,Bundle.EMPTY);

 @Override public void onCreate() {
  super.onCreate();
  DefaultLoadControl loadControl=new DefaultLoadControl.Builder()
    .setBufferDurationsMs(5000,15000,1000,2500).build();
  player=new ExoPlayer.Builder(this).setLoadControl(loadControl).build();
  player.setAudioAttributes(new AudioAttributes.Builder()
    .setUsage(C.USAGE_MEDIA)
    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(),true);
  player.addListener(new Player.Listener(){
   @Override public void onPlayerError(PlaybackException error){
    Log.e("FMRadio","Stream playback failed",error);
   }
  });
  MediaSession.Callback callback=new MediaSession.Callback(){
   @Override public MediaSession.ConnectionResult onConnect(MediaSession mediaSession,MediaSession.ControllerInfo controller){
    SessionCommands commands=MediaSession.ConnectionResult.DEFAULT_SESSION_COMMANDS
      .buildUpon().add(stopCommand).build();
    CommandButton stopButton=new CommandButton.Builder(CommandButton.ICON_STOP)
      .setDisplayName("Stop FM")
      .setSessionCommand(stopCommand)
      .setSlots(new int[]{CommandButton.SLOT_OVERFLOW})
      .build();
    return new MediaSession.ConnectionResult.AcceptedResultBuilder(mediaSession)
      .setAvailableSessionCommands(commands)
      .setMediaButtonPreferences(Collections.singletonList(stopButton))
      .build();
   }
   @Override public ListenableFuture<SessionResult> onCustomCommand(
      MediaSession mediaSession,MediaSession.ControllerInfo controller,
      SessionCommand command,Bundle args){
    if(COMMAND_STOP.equals(command.customAction)){
     stopPlayback();
     return Futures.immediateFuture(new SessionResult(SessionResult.RESULT_SUCCESS));
    }
    return Futures.immediateFuture(new SessionResult(SessionResult.RESULT_ERROR_NOT_SUPPORTED));
   }
  };
  CommandButton stopButton=new CommandButton.Builder(CommandButton.ICON_STOP)
    .setDisplayName("Stop FM")
    .setSessionCommand(stopCommand)
    .setSlots(new int[]{CommandButton.SLOT_OVERFLOW})
    .build();
  session=new MediaSession.Builder(this,player)
    .setCallback(callback)
    .setMediaButtonPreferences(Collections.singletonList(stopButton))
    .build();
 }

 private void stopPlayback(){
  if(player!=null){player.pause();player.stop();player.clearMediaItems();}
  stopSelf();
 }

 @Override public int onStartCommand(Intent intent,int flags,int startId) {
  try {
   if(intent!=null) {
    String action=intent.getAction();
    if(ACTION_PLAY.equals(action)) {
     String url=intent.getStringExtra(EXTRA_URL);
     if(url!=null && url.startsWith("https://")) {
      MediaMetadata metadata=new MediaMetadata.Builder()
       .setTitle(intent.getStringExtra(EXTRA_TITLE))
       .setArtist(intent.getStringExtra(EXTRA_SUBTITLE))
       .build();
      int targetLatencyMs=intent.getIntExtra(EXTRA_TARGET_LATENCY_MS,5000);
      targetLatencyMs=Math.max(3000,Math.min(12000,targetLatencyMs));
      MediaItem item=new MediaItem.Builder().setUri(Uri.parse(url)).setMediaMetadata(metadata)
       .setLiveConfiguration(new MediaItem.LiveConfiguration.Builder().setTargetOffsetMs(targetLatencyMs).build()).build();
      player.setMediaItem(item);
      player.prepare();
      player.play();
     } else {
      Log.w("FMRadio","Rejected non-HTTPS station URL");
     }
    } else if(ACTION_PAUSE.equals(action)) {
     if(player!=null)player.pause();
    } else if(ACTION_STOP.equals(action)) {
     stopPlayback();
    }
   }
  } catch(Exception e) {
   Log.e("FMRadio","Playback command failed",e);
  }
  return super.onStartCommand(intent,flags,startId);
 }

 @Nullable @Override public MediaSession onGetSession(MediaSession.ControllerInfo controllerInfo){
  return session;
 }

 @Override public void onDestroy(){
  if(session!=null)session.release();
  if(player!=null)player.release();
  super.onDestroy();
 }
}