package com.grimorio.app

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.*
import com.facebook.react.uimanager.ViewManager

private fun expiryIntent(context: Context): PendingIntent = PendingIntent.getBroadcast(context, 71, Intent(context, DeepFocusExpiryReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

private fun restoreFocus(context: Context) {
  val saved = context.getSharedPreferences("grimorio-focus", Context.MODE_PRIVATE)
  if (!saved.getBoolean("active", false)) return
  val manager = context.getSystemService(NotificationManager::class.java)
  if (manager.isNotificationPolicyAccessGranted) {
    // Android 15+: ALL deactivates only this app's implicit rule, preserving other modes.
    val previous = if (Build.VERSION.SDK_INT >= 35) NotificationManager.INTERRUPTION_FILTER_ALL else saved.getInt("previous", NotificationManager.INTERRUPTION_FILTER_ALL)
    if (Build.VERSION.SDK_INT >= 35 || manager.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_NONE) manager.setInterruptionFilter(previous)
  }
  context.getSystemService(AlarmManager::class.java).cancel(expiryIntent(context))
  saved.edit().clear().apply()
}

class DeepFocusExpiryReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) { restoreFocus(context) }
}

class DeepFocusModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "GrimorioDeepFocus"
  override fun initialize() { super.initialize(); restoreFocus(context) }

  @ReactMethod fun requestAccess(promise: Promise) {
    try {
      val manager = context.getSystemService(NotificationManager::class.java)
      if (!manager.isNotificationPolicyAccessGranted) context.startActivity(Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      promise.resolve(manager.isNotificationPolicyAccessGranted)
    } catch (error: Exception) { promise.reject("FOCUS_ACCESS", error.message, error) }
  }

  @ReactMethod fun enable(minutes: Double, promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("FOCUS_ACTIVITY", "Abra o aplicativo para iniciar o foco."); return }
    activity.runOnUiThread {
      try {
        val manager = context.getSystemService(NotificationManager::class.java)
        if (!manager.isNotificationPolicyAccessGranted) { promise.reject("FOCUS_PERMISSION", "Autorize o acesso ao Não Perturbe e toque novamente em Ativar foco profundo."); return@runOnUiThread }
        val saved = context.getSharedPreferences("grimorio-focus", Context.MODE_PRIVATE)
        if (!saved.getBoolean("active", false)) saved.edit().putInt("previous", manager.currentInterruptionFilter).putBoolean("active", true).commit()
        manager.setInterruptionFilter(NotificationManager.INTERRUPTION_FILTER_NONE)
        context.getSystemService(AlarmManager::class.java).setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + (minutes.coerceIn(1.0, 1440.0) * 60000).toLong(), expiryIntent(context))
        promise.resolve(true)
      } catch (error: Exception) { restoreFocus(context); promise.reject("FOCUS_ENABLE", error.message, error) }
    }
  }

  @ReactMethod fun pinScreen(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null) { promise.reject("FOCUS_ACTIVITY", "Abra o aplicativo."); return }
    activity.runOnUiThread { try { activity.startLockTask(); promise.resolve(true) } catch (error: Exception) { promise.reject("FOCUS_PIN", error.message, error) } }
  }

  @ReactMethod fun disable(promise: Promise) {
    val activity = context.currentActivity
    try {
      restoreFocus(context)
      activity?.runOnUiThread { try { activity.stopLockTask() } catch (_: Exception) {} }
      promise.resolve(true)
    } catch (error: Exception) { promise.reject("FOCUS_DISABLE", error.message, error) }
  }
}

class DeepFocusPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(DeepFocusModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
