package in.teamragnarok.twingaze;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.hardware.biometrics.BiometricPrompt;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name="SentriLife",permissions={@Permission(alias="alerts",strings={"android.permission.POST_NOTIFICATIONS"})})
public class SentriLifePlugin extends Plugin {
    @Override public void load() { handleOnNewIntent(getActivity().getIntent()); }

    @Override protected void handleOnNewIntent(Intent intent) {
        if (intent != null && JourneyReceiver.OPEN.equals(intent.getAction())) {
            intent.setAction(null);
            long due=JourneyReceiver.prefs(getContext()).getLong("due",0);
            if (due>0 && due<=System.currentTimeMillis()) {
                JSObject data=new JSObject();
                data.put("due",due);
                notifyListeners("reminder",data,true);
            }
        }
    }

    // Only the wrapped data key is persisted. Protect its wrapping key with Android Keystore.
    @PluginMethod public synchronized void storageKey(PluginCall call) {
        final String alias="sentri.evidence.wrap.v1";
        byte[] raw=null;
        try {
            java.security.KeyStore ks=java.security.KeyStore.getInstance("AndroidKeyStore");
            ks.load(null);
            SharedPreferences store=getContext().getSharedPreferences("sentri_keys",0);
            String saved=store.getString("key",null);
            if (!ks.containsAlias(alias)) {
                if(saved!=null)throw new IllegalStateException();
                javax.crypto.KeyGenerator gen=javax.crypto.KeyGenerator.getInstance("AES","AndroidKeyStore");
                gen.init(new android.security.keystore.KeyGenParameterSpec.Builder(alias,
                    android.security.keystore.KeyProperties.PURPOSE_ENCRYPT|android.security.keystore.KeyProperties.PURPOSE_DECRYPT)
                    .setKeySize(256).setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
                gen.generateKey();
            }
            java.security.Key key=ks.getKey(alias,null);
            javax.crypto.Cipher cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
            int flags=android.util.Base64.NO_WRAP;
            if(saved==null){
                raw=new byte[32];new java.security.SecureRandom().nextBytes(raw);
                cipher.init(javax.crypto.Cipher.ENCRYPT_MODE,key);
                String wrapped=android.util.Base64.encodeToString(cipher.doFinal(raw),flags);
                if(!store.edit().putString("key",wrapped).putString("iv",android.util.Base64.encodeToString(cipher.getIV(),flags)).commit())
                    throw new IllegalStateException();
            }else{
                byte[] iv=android.util.Base64.decode(store.getString("iv",""),flags);
                cipher.init(javax.crypto.Cipher.DECRYPT_MODE,key,new javax.crypto.spec.GCMParameterSpec(128,iv));
                raw=cipher.doFinal(android.util.Base64.decode(saved,flags));
            }
            JSObject r=new JSObject();r.put("value",android.util.Base64.encodeToString(raw,flags));call.resolve(r);
        }catch(Exception ex){call.reject("Secure storage unavailable. Existing data has been retained.");}
        finally{if(raw!=null)java.util.Arrays.fill(raw,(byte)0);}
    }
    @PluginMethod public void precision(PluginCall call) {
        Context c=getContext();
        try {
            if (Build.VERSION.SDK_INT>=31 && call.getBoolean("request",false) && !JourneyReceiver.exact(c)){
                getActivity().startActivity(new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,
                    android.net.Uri.parse("package:"+c.getPackageName())));
            }
            JSObject r=new JSObject();r.put("exact",JourneyReceiver.exact(c));call.resolve(r);
        }catch(Exception e){call.reject("Open Android Settings and check Alarms & reminders for Sentri.");}
    }
    @PluginMethod public void timer(PluginCall call) {
        Context c=getContext();
        long due=call.getData().optLong("due",-1L);
        if(due>0 && Build.VERSION.SDK_INT>=33 && getPermissionState("alerts")!=PermissionState.GRANTED){
            requestPermissionForAlias("alerts",call,"afterPermission"); return;
        }
        applyTimer(call,due);
    }
    @PermissionCallback private void afterPermission(PluginCall call) {
        if(getPermissionState("alerts")!=PermissionState.GRANTED){call.reject("Enable Sentri notifications to start a journey.");return;}
        // Permission UI can stay open longer than the entire reminder interval.
        long interval=call.getData().optLong("interval",0L);
        applyTimer(call,interval>0 ? System.currentTimeMillis()+interval : call.getData().optLong("due",-1L));
    }
    private void applyTimer(PluginCall call,long due) {
        Context c=getContext();
        synchronized(JourneyReceiver.class){
            try{
                NotificationManager m=JourneyReceiver.manager(c);
                if(due>0){
                    if(!m.areNotificationsEnabled() || (Build.VERSION.SDK_INT>=26 && m.getNotificationChannel(JourneyReceiver.CHANNEL).getImportance()==0)){
                        call.reject("Enable Journey reminders in Android notification settings.");return;
                    }
                    JourneyReceiver.schedule(c,due);
                }else if(due==0)c.getSystemService(AlarmManager.class).cancel(JourneyReceiver.pending(c));
                if(due>=0){
                    JourneyReceiver.prefs(c).edit().putLong("due",due).apply();
                    m.cancel(JourneyReceiver.ID);
                }
                JSObject r=new JSObject();r.put("due",JourneyReceiver.prefs(c).getLong("due",0));call.resolve(r);
            }catch(Exception e){call.reject("Could not schedule a reminder. Check notification settings.");}
        }
    }
    /** Draft only, never direct SMS. Recipient and body are separate to prevent URI injection. */
    @PluginMethod public void draftCheckIn(PluginCall call) {
        String phone=call.getString("phone","");
        String body=call.getString("body","").trim();
        if (!phone.matches("[+]?[0-9]{7,15}") || body.isEmpty() || body.length()>320) {
            call.reject("Check the phone number and message."); return;
        }
        getActivity().runOnUiThread(()->{
            try {
                Intent draft=new Intent(Intent.ACTION_SENDTO,android.net.Uri.fromParts("smsto",phone,null));
                draft.putExtra("sms_body",body);
                getActivity().startActivity(draft);
                call.resolve();
            } catch (Exception e) { call.reject("No SMS app available. Nothing was sent."); }
        });
    }
    @PluginMethod public void unlock(PluginCall call) {
        getActivity().runOnUiThread(()->{
            KeyguardManager km=getContext().getSystemService(KeyguardManager.class);
            if(!km.isDeviceSecure()){call.reject("Set up an Android screen lock first.");return;}
            try {
                if(Build.VERSION.SDK_INT>=29){
                    BiometricPrompt.Builder b=new BiometricPrompt.Builder(getActivity()).setTitle("Sentri privacy vault")
                        .setSubtitle("Verify your identity to access saved evidence").setDeviceCredentialAllowed(true);
                    b.build().authenticate(new android.os.CancellationSignal(),getContext().getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r){call.resolve();}
                        @Override public void onAuthenticationError(int code,CharSequence msg){call.reject(msg.toString());}
                    });
                }else{
                    Intent i=km.createConfirmDeviceCredentialIntent("Sentri privacy vault","Verify to access saved evidence");
                    if(i==null){call.reject("Screen lock unavailable.");return;}
                    startActivityForResult(call,i,"verified");
                }
            }catch(Exception e){call.reject("Authentication unavailable. Check your device lock.");}
        });
    }
    @ActivityCallback private void verified(PluginCall call,androidx.activity.result.ActivityResult r){
        if(call==null)return;
        if(r.getResultCode()==Activity.RESULT_OK)call.resolve();else call.reject("Authentication cancelled.");
    }
    @PluginMethod public void secure(PluginCall call){
        getActivity().runOnUiThread(()->{
            int flag=android.view.WindowManager.LayoutParams.FLAG_SECURE;
            if(call.getBoolean("on",false))getActivity().getWindow().addFlags(flag);
            else getActivity().getWindow().clearFlags(flag);
            call.resolve();
        });
    }
}
