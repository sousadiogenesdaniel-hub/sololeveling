package app.osistema;

import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.time.LocalDate;
import org.junit.Test;

/** Regra que bloqueia mesmo se o app não for aberto. Descanso = sexta (5). 19/11/2026 é quinta. */
public class PrefsTest {
    static LocalDate d(String s) { return LocalDate.parse(s); }
    static final int SEXTA = 5;

    @Test public void abriuHoje_naoDeduzNada() {
        assertFalse(Prefs.missed(d("2026-11-01"), d("2026-11-19"), d("2026-11-18"), SEXTA, d("2026-11-19")));
    }
    @Test public void treinouOntem_eAbriuOntem_semFalta() {
        assertFalse(Prefs.missed(d("2026-11-01"), d("2026-11-18"), d("2026-11-18"), SEXTA, d("2026-11-19")));
    }
    @Test public void abriuOntemSemTreinar_eNaoAbriuMais_falta() {
        assertTrue(Prefs.missed(d("2026-11-01"), d("2026-11-18"), d("2026-11-17"), SEXTA, d("2026-11-19")));
    }
    @Test public void ontemFoiDescanso_semFalta() {
        // sábado 21: ontem (sexta 20) foi descanso; treinou quinta 19
        assertFalse(Prefs.missed(d("2026-11-01"), d("2026-11-19"), d("2026-11-19"), SEXTA, d("2026-11-21")));
    }
    @Test public void sumiuVariosDias_falta() {
        assertTrue(Prefs.missed(d("2026-11-01"), d("2026-11-15"), d("2026-11-15"), SEXTA, d("2026-11-19")));
    }
    @Test public void cobrancaAindaNaoComecou_semFalta() {
        assertFalse(Prefs.missed(d("2026-11-25"), d("2026-11-15"), null, SEXTA, d("2026-11-19")));
    }
    @Test public void semTrilhaOuSemSync_semFalta() {
        assertFalse(Prefs.missed(null, d("2026-11-15"), null, SEXTA, d("2026-11-19")));
        assertFalse(Prefs.missed(d("2026-11-01"), null, null, SEXTA, d("2026-11-19")));
    }
    @Test public void diaDaSemanaNoFormatoJavaScript() {
        assertTrue(Prefs.jsWeekday(d("2026-11-22")) == 0); // domingo
        assertTrue(Prefs.jsWeekday(d("2026-11-20")) == 5); // sexta
    }

    // troca do descanso de uma semana (2.5): descanso na terça 24/11 em vez da sexta 27/11
    static final java.util.Set<String> TER = java.util.Set.of("2026-11-24"), SEX = java.util.Set.of("2026-11-27");
    @Test public void descansoTrocado_naoEFalta() {
        assertFalse(Prefs.missed(d("2026-11-01"), d("2026-11-23"), d("2026-11-23"), SEXTA, d("2026-11-25"), TER, SEX));
        assertTrue(Prefs.missed(d("2026-11-01"), d("2026-11-23"), d("2026-11-23"), SEXTA, d("2026-11-25")));
    }
    @Test public void sextaQueVirouMissao_eFalta() {
        assertTrue(Prefs.missed(d("2026-11-01"), d("2026-11-26"), d("2026-11-26"), SEXTA, d("2026-11-28"), TER, SEX));
        assertFalse(Prefs.missed(d("2026-11-01"), d("2026-11-26"), d("2026-11-26"), SEXTA, d("2026-11-28")));
    }
    @Test public void isRest_trocas() {
        assertTrue(Prefs.isRest(d("2026-11-24"), SEXTA, TER, SEX));
        assertFalse(Prefs.isRest(d("2026-11-27"), SEXTA, TER, SEX));
        assertTrue(Prefs.isRest(d("2026-11-20"), SEXTA, TER, SEX));
        assertFalse(Prefs.isRest(d("2026-11-23"), SEXTA, TER, SEX));
    }
}
