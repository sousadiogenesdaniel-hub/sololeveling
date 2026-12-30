package app.osistema;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Recebe os alarmes agendados pelo Scheduler. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        if (Scheduler.ACT_LEMBRETE.equals(intent.getAction())) Scheduler.reminder(c);
        Scheduler.evaluate(c);
        if (Anki.ligado(c)) { // confere o baralho do dia com o app fechado (fora da thread principal)
            PendingResult r = goAsync();
            new Thread(() -> { try { Anki.conferir(c.getApplicationContext()); } finally { r.finish(); } }).start();
        }
    }
}
