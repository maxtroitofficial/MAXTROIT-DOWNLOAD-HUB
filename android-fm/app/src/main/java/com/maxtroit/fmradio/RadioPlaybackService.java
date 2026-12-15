package com.maxtroit.fmradio;
import android.content.Intent;
import android.net.Uri;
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
import androidx.media3.session.MediaSession;
import androidx.media3.session.MediaSessionService;

@UnstableApi
public class RadioPlaybackService extends MediaSessionService {
 public static final String ACTION_PLAY="com.maxtroit.fmradio.PLAY";
 public static final String ACTION_PAUSE="com.maxtroit.fmradio.PAUSE";
 public static final String ACTION_STOP="com.maxtroit.fmradio.STOP";
 public static final String EXTRA_URL="radio_url", EXTRA_TITLE="radio_title", EXTRA_SUBTITLE="radio_subtitle";
 private ExoPlayer player;
 private MediaSession session;

 @Override public void onCreate() {
  super.onCreate();
  player=new ExoPlayer.Builder(this).build();
  player.setAudioAttributes(new AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MUSIC).build(),true);
  player.addListener(new Player.Listener(){
   @Override public void onPlayerError(PlaybackException error){Log.e("FMRadio","Stream playback failed",error);}
  });
  session=new MediaSession.Builder(this,player).build();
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
       .setArtist(intent.getStringExtra(EXTRA_SUBTITLE)).build();
      player.setMediaItem(new MediaItem.Builder().setUri(Uri.parse(url)).setMediaMetadata(metadata).build());
      player.prepare();
      player.play();
     }
    } else if(ACTION_PAUSE.equals(action)) {
     if(player!=null) player.pause();
    } else if(ACTION_STOP.equals(action)) {
     if(player!=null) {player.stop();player.clearMediaItems();}
     stopSelf();
    }
   }
  } catch(Exception e) {Log.e("FMRadio","Playback command failed",e);}
  return super.onStartCommand(intent,flags,startId);
 }

 @Nullable @Override public MediaSession onGetSession(MediaSession.ControllerInfo controllerInfo){return session;}
 @Override public void onDestroy(){if(session!=null)session.release();if(player!=null)player.release();super.onDestroy();}
}