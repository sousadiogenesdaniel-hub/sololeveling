package app.osistema;

import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalDateTime;

/**
 * Salão do Saber (3.0): confere no AnkiDroid se o baralho escolhido foi zerado no dia, com a permissão do jogador.
 * Usa a API oficial do AnkiDroid (FlashCardsContract): só LÊ o nome dos baralhos e quantos cards faltam em cada um.
 */
final class Anki {
    private Anki() {}

    static final String PACOTE = "com.ichi2.anki", PERMISSAO = "com.ichi2.anki.permission.READ_WRITE_DATABASE";
    private static final String BARALHOS = "content://com.ichi2.anki.flashcards/decks";
    /** O dia do Anki vira às 4h (padrão dele): estudar à 1h da manhã ainda é o baralho de ontem. */
    static final int VIRADA = 4;
    private static final int GUARDA = 14;

    static boolean instalado(Context c) {
        try { c.getPackageManager().getPackageInfo(PACOTE, 0); return true; } catch (PackageManager.NameNotFoundException e) { return false; }
    }
    static boolean permitido(Context c) { return c.checkSelfPermission(PERMISSAO) == PackageManager.PERMISSION_GRANTED; }
    static String baralho(Context c) { return Prefs.sp(c).getString("ankiBaralho", ""); }
    static boolean ligado(Context c) { return !baralho(c).isEmpty() && permitido(c); }

    /** Dia (aaaa-mm-dd) a que o baralho de agora pertence. */
    static String dia(LocalDateTime agora) { return (agora.getHour() < VIRADA ? agora.minusDays(1) : agora).toLocalDate().toString(); }

    /** Cards que faltam, a partir da coluna deck_count: "[aprendendo, revisar, novos]". −1 = não deu para ler. */
    static int faltam(String contagem) {
        if (contagem == null) return -1;
        String s = contagem.replaceAll("[\\[\\]\\s]", "");
        if (s.isEmpty()) return -1;
        int n = 0;
        try { for (String p : s.split(",")) n += Integer.parseInt(p); } catch (NumberFormatException e) { return -1; }
        return n;
    }
    /** Junta um dia à lista guardada ("aaaa-mm-dd,…"), sem repetir e só com os últimos. */
    static String juntar(String lista, String dia) {
        if (("," + lista + ",").contains("," + dia + ",")) return lista;
        String[] p = (lista.isEmpty() ? dia : lista + "," + dia).split(",");
        StringBuilder b = new StringBuilder();
        for (int i = Math.max(0, p.length - GUARDA); i < p.length; i++) b.append(b.length() > 0 ? "," : "").append(p[i]);
        return b.toString();
    }

    /** Lê os baralhos e, se o escolhido estiver zerado, anota o dia como feito. Não chamar na thread principal. */
    static synchronized JSONArray conferir(Context c) {
        JSONArray l = new JSONArray();
        if (!permitido(c)) return l;
        String meu = baralho(c);
        try (Cursor k = c.getContentResolver().query(Uri.parse(BARALHOS), null, null, null, null)) {
            if (k == null) return l;
            int id = k.getColumnIndex("deck_id"), nome = k.getColumnIndex("deck_name"), qtd = k.getColumnIndex("deck_count");
            if (id < 0 || nome < 0 || qtd < 0) return l;
            while (k.moveToNext()) {
                int f = faltam(k.getString(qtd));
                if (f < 0) continue;
                String did = String.valueOf(k.getLong(id));
                // o id vai como texto: tem 13 dígitos ou mais
                l.put(new JSONObject().put("id", did).put("nome", k.getString(nome)).put("faltam", f));
                if (f == 0 && did.equals(meu)) {
                    SharedPreferences p = Prefs.sp(c);
                    p.edit().putString("ankiFeitos", juntar(p.getString("ankiFeitos", ""), dia(LocalDateTime.now()))).apply();
                }
            }
        } catch (Exception e) { Prefs.logError(c, "Anki: " + e.getClass().getSimpleName()); }
        return l;
    }

    static JSONObject status(Context c) {
        JSONObject o = new JSONObject();
        try {
            o.put("instalado", instalado(c)).put("permissao", permitido(c));
            o.put("baralhos", conferir(c));
            JSONArray f = new JSONArray();
            for (String d : Prefs.sp(c).getString("ankiFeitos", "").split(",")) if (!d.isEmpty()) f.put(d);
            o.put("feitos", f);
        } catch (Exception ignored) {}
        return o;
    }
}
