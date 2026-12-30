package com.sms24xgateway;

import android.Manifest;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.os.Build;
import android.telephony.SmsManager;
import android.telephony.SmsMessage;
import android.telephony.SubscriptionInfo;
import android.telephony.SubscriptionManager;
import android.view.WindowManager;

import androidx.core.content.ContextCompat;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Sends SMS through the phone's own SIM and reports real results:
 *  - "sms24xSent":      the radio accepted (or refused) every part of the message.
 *  - "sms24xDelivered": the network returned a delivery report (status report) for every part.
 * Nothing is ever reported as sent or delivered unless Android says so.
 */
public class SmsModule extends ReactContextBaseJavaModule {
  private static final String ACTION_SENT = "com.sms24xgateway.SMS_SENT";
  private static final String ACTION_DELIVERED = "com.sms24xgateway.SMS_DELIVERED";

  private static class Track {
    final int total;
    final AtomicInteger sentOk = new AtomicInteger();
    final AtomicInteger sentDone = new AtomicInteger();
    final AtomicInteger delivered = new AtomicInteger();
    final AtomicInteger deliveredDone = new AtomicInteger();
    volatile String error = null;
    volatile String deliveryError = null;
    Track(int total) { this.total = total; }
  }

  private final ConcurrentHashMap<String, Track> tracks = new ConcurrentHashMap<>();
  private final AtomicInteger requestCodes = new AtomicInteger(1);
  private final ReactApplicationContext ctx;

  public SmsModule(ReactApplicationContext c) {
    super(c);
    ctx = c;
    ContextCompat.registerReceiver(c, new BroadcastReceiver() {
      @Override public void onReceive(Context context, Intent intent) { onSent(intent, getResultCode()); }
    }, new IntentFilter(ACTION_SENT), ContextCompat.RECEIVER_NOT_EXPORTED);
    ContextCompat.registerReceiver(c, new BroadcastReceiver() {
      @Override public void onReceive(Context context, Intent intent) { onDelivered(intent, getResultCode()); }
    }, new IntentFilter(ACTION_DELIVERED), ContextCompat.RECEIVER_NOT_EXPORTED);
  }

  @Override public String getName() { return "Sms24x"; }

  private void emit(String event, String id, boolean ok, String error) {
    WritableMap m = Arguments.createMap();
    m.putString("id", id);
    m.putBoolean("ok", ok);
    if (error != null) m.putString("error", error);
    try {
      ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit(event, m);
    } catch (Exception ignored) { /* JS not running: status will be retried by the app */ }
  }

  private static String sentError(int code) {
    switch (code) {
      case SmsManager.RESULT_ERROR_GENERIC_FAILURE: return "Phone reported: generic failure";
      case SmsManager.RESULT_ERROR_NO_SERVICE: return "Phone reported: no service";
      case SmsManager.RESULT_ERROR_NULL_PDU: return "Phone reported: null PDU";
      case SmsManager.RESULT_ERROR_RADIO_OFF: return "Phone reported: radio off (airplane mode?)";
      default: return "Phone reported: send error " + code;
    }
  }

  private void onSent(Intent intent, int resultCode) {
    String id = intent.getStringExtra("id");
    Track t = id == null ? null : tracks.get(id);
    if (t == null) return;
    if (resultCode == Activity.RESULT_OK) t.sentOk.incrementAndGet(); else t.error = sentError(resultCode);
    if (t.sentDone.incrementAndGet() == t.total) {
      boolean ok = t.sentOk.get() == t.total;
      emit("sms24xSent", id, ok, ok ? null : t.error);
      if (!ok) tracks.remove(id);
    }
  }

  private void onDelivered(Intent intent, int resultCode) {
    String id = intent.getStringExtra("id");
    Track t = id == null ? null : tracks.get(id);
    if (t == null) return;
    boolean ok = resultCode == Activity.RESULT_OK;
    try {
      byte[] pdu = intent.getByteArrayExtra("pdu");
      String format = intent.getStringExtra("format");
      if (pdu != null) {
        SmsMessage sm = SmsMessage.createFromPdu(pdu, format);
        int st = sm.getStatus();
        if (st >= 0x20 && st < 0x40) return;            // still trying: wait for the final report
        ok = ok && st < 0x20;                           // 0x00..0x1F = delivered
        if (!ok && t.deliveryError == null) t.deliveryError = "Network reported: not delivered";
      }
    } catch (Exception ignored) { /* keep resultCode verdict */ }
    if (ok) t.delivered.incrementAndGet(); else if (t.deliveryError == null) t.deliveryError = "Network reported: not delivered";
    if (t.deliveredDone.incrementAndGet() == t.total) {
      emit("sms24xDelivered", id, t.delivered.get() == t.total, t.delivered.get() == t.total ? null : t.deliveryError);
      tracks.remove(id);
    }
  }

  private boolean has(String perm) {
    return ContextCompat.checkSelfPermission(ctx, perm) == PackageManager.PERMISSION_GRANTED;
  }

  private SmsManager managerFor(int slot) {
    int subId = -1;
    try {
      if (has(Manifest.permission.READ_PHONE_STATE)) {
        SubscriptionManager sm = (SubscriptionManager) ctx.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE);
        List<SubscriptionInfo> list = sm.getActiveSubscriptionInfoList();
        if (list != null) for (SubscriptionInfo i : list) if (i.getSimSlotIndex() == slot - 1) subId = i.getSubscriptionId();
      }
    } catch (Exception ignored) {}
    if (subId < 0) return null;
    if (Build.VERSION.SDK_INT >= 31) return ctx.getSystemService(SmsManager.class).createForSubscriptionId(subId);
    return SmsManager.getSmsManagerForSubscriptionId(subId);
  }

  @ReactMethod
  public void simCount(Promise p) {
    try {
      if (!has(Manifest.permission.READ_PHONE_STATE)) { p.resolve(0); return; }
      SubscriptionManager sm = (SubscriptionManager) ctx.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE);
      List<SubscriptionInfo> l = sm.getActiveSubscriptionInfoList();
      p.resolve(l == null ? 0 : l.size());
    } catch (Exception e) { p.resolve(0); }
  }

  /** Starts a send. Resolves once handed to Android; the real result arrives as events. */
  @ReactMethod
  public void send(String id, String mobile, String message, int slot, Promise p) {
    try {
      if (!has(Manifest.permission.SEND_SMS)) { p.reject("NO_PERMISSION", "SMS permission not granted"); return; }
      SmsManager mgr = managerFor(slot);
      if (mgr == null) {
        if (slot != 1) { p.reject("NO_SIM", "SIM " + slot + " not found"); return; }
        mgr = Build.VERSION.SDK_INT >= 31 ? ctx.getSystemService(SmsManager.class) : SmsManager.getDefault();
      }
      ArrayList<String> parts = mgr.divideMessage(message);
      Track t = new Track(parts.size());
      tracks.put(id, t);
      ArrayList<PendingIntent> sent = new ArrayList<>(), deliv = new ArrayList<>();
      int flags = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
      // Delivery reports must be mutable so Android can attach the status-report PDU.
      int dflags = (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0) | PendingIntent.FLAG_UPDATE_CURRENT;
      for (int i = 0; i < parts.size(); i++) {
        Intent si = new Intent(ACTION_SENT).setPackage(ctx.getPackageName()).putExtra("id", id);
        Intent di = new Intent(ACTION_DELIVERED).setPackage(ctx.getPackageName()).putExtra("id", id);
        sent.add(PendingIntent.getBroadcast(ctx, requestCodes.getAndIncrement(), si, flags));
        deliv.add(PendingIntent.getBroadcast(ctx, requestCodes.getAndIncrement(), di, dflags));
      }
      if (parts.size() == 1) mgr.sendTextMessage(mobile, null, message, sent.get(0), deliv.get(0));
      else mgr.sendMultipartTextMessage(mobile, null, parts, sent, deliv);
      p.resolve(parts.size());
    } catch (Exception e) {
      tracks.remove(id);
      p.reject("SEND_FAILED", e.getMessage() == null ? "Send failed" : e.getMessage());
    }
  }

  @ReactMethod
  public void keepAwake(final boolean on) {
    final Activity a = getCurrentActivity();
    if (a == null) return;
    a.runOnUiThread(() -> {
      if (on) a.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      else a.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    });
  }

  @ReactMethod public void addListener(String eventName) {}
  @ReactMethod public void removeListeners(Integer count) {}
}
