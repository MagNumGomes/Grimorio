const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = function withCaptureWidget(config) {
  config = withAndroidManifest(config, c => {
    const app = c.modResults.manifest.application[0]; app.receiver ??= [];
    if (!app.receiver.some(r => r.$['android:name'] === '.CaptureWidgetProvider')) app.receiver.push({
      $: { 'android:name': '.CaptureWidgetProvider', 'android:exported': 'false', 'android:label': 'Capturar no Grimório' },
      'intent-filter': [{ action: [{ $: { 'android:name': 'android.appwidget.action.APPWIDGET_UPDATE' } }] }],
      'meta-data': [{ $: { 'android:name': 'android.appwidget.provider', 'android:resource': '@xml/capture_widget_info' } }],
    });
    return c;
  });
  return withDangerousMod(config, ['android', async c => {
    const root = path.join(c.modRequest.platformProjectRoot, 'app/src/main');
    const write = (file, content) => { const dest = path.join(root, file); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, content); };
    const pkg = c.android.package;
    write(`java/${pkg.replaceAll('.', '/')}/CaptureWidgetProvider.kt`, `package ${pkg}
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

class CaptureWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    for (id in ids) {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse("grimorio://capture")).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      val pending = PendingIntent.getActivity(context, id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      val views = RemoteViews(context.packageName, R.layout.capture_widget)
      views.setOnClickPendingIntent(R.id.capture_button, pending)
      manager.updateAppWidget(id, views)
    }
  }
}
`);
    write('res/xml/capture_widget_info.xml', `<?xml version="1.0" encoding="utf-8"?><appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android" android:minWidth="180dp" android:minHeight="60dp" android:updatePeriodMillis="0" android:initialLayout="@layout/capture_widget" android:resizeMode="horizontal" android:widgetCategory="home_screen" />`);
    write('res/layout/capture_widget.xml', `<?xml version="1.0" encoding="utf-8"?><TextView xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/capture_button" android:layout_width="match_parent" android:layout_height="match_parent" android:gravity="center" android:padding="16dp" android:background="#403243" android:textColor="#F5DEAA" android:textSize="18sp" android:text="✦ Capturar no Grimório" android:contentDescription="Capturar nova tarefa no Grimório" />`);
    return c;
  }]);
};
