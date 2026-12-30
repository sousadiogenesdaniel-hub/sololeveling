package app.osistema;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import java.time.LocalDate;
import java.time.LocalDateTime;
import org.junit.Test;

/** Regras do toque de recolher (20h às 8h, preço dobrando por noite, liberação da manhã depois das 5h). */
public class ToqueTest {
    static LocalDateTime t(String s) { return LocalDateTime.parse(s); }

    @Test public void janela_das20as8() {
        assertFalse(Toque.janela(t("2026-11-23T19:59")));
        assertTrue(Toque.janela(t("2026-11-23T20:00")));
        assertTrue(Toque.janela(t("2026-11-24T02:30")));
        assertTrue(Toque.janela(t("2026-11-24T07:59")));
        assertFalse(Toque.janela(t("2026-11-24T08:00")));
    }
    @Test public void madrugadaPertenceANoiteAnterior() {
        assertEquals("2026-11-23", Toque.noite(t("2026-11-23T22:00")));
        assertEquals("2026-11-23", Toque.noite(t("2026-11-24T03:00")));
        assertEquals("2026-11-24", Toque.noite(t("2026-11-24T20:30")));
    }
    @Test public void precoDobraAte640() {
        assertEquals(20, Toque.preco(0));
        assertEquals(40, Toque.preco(1));
        assertEquals(80, Toque.preco(2));
        assertEquals(640, Toque.preco(5));
        assertEquals(640, Toque.preco(30));
    }
    @Test public void manhaSoDepoisDas5() {
        assertFalse(Toque.manha(t("2026-11-24T04:59")));
        assertTrue(Toque.manha(t("2026-11-24T05:00")));
        assertTrue(Toque.manha(t("2026-11-24T07:30")));
        assertFalse(Toque.manha(t("2026-11-24T22:00")));
    }
    @Test public void fimEInicio() {
        assertEquals(t("2026-11-24T08:00"), Toque.fim(t("2026-11-23T21:00")));
        assertEquals(t("2026-11-24T08:00"), Toque.fim(t("2026-11-24T06:00")));
        assertEquals(t("2026-11-23T20:00"), Toque.proximoInicio(t("2026-11-23T09:00")));
        assertEquals(t("2026-11-24T20:00"), Toque.proximoInicio(t("2026-11-23T20:00")));
    }

    // ---- passe de viagem (2.6) ----
    static final LocalDate NOITE = LocalDate.parse("2026-12-12");
    @Test public void passeSoComAntecedencia() {
        assertTrue(Toque.passeAceito(NOITE, t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T21:00")));
        assertTrue(Toque.passeAceito(NOITE, t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T21:05"))); // folga do envio
        assertFalse(Toque.passeAceito(NOITE, t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T21:06")));
        assertFalse(Toque.passeAceito(NOITE, t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T23:30")));
        assertTrue(Toque.passeAceito(NOITE, t("2026-12-13T02:00"), t("2026-12-13T08:00"), t("2026-12-12T23:50"))); // de madrugada, mesma noite
        assertTrue(Toque.passeAceito(NOITE, t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-11T10:00")));
    }
    @Test public void passeDentroDaNoiteEAte10h() {
        assertTrue(Toque.passeAceito(NOITE, t("2026-12-12T20:00"), t("2026-12-13T06:00"), t("2026-12-12T12:00")));
        assertFalse(Toque.passeAceito(NOITE, t("2026-12-12T20:00"), t("2026-12-13T06:01"), t("2026-12-12T12:00")));
        assertFalse(Toque.passeAceito(NOITE, t("2026-12-12T19:00"), t("2026-12-13T02:00"), t("2026-12-12T12:00")));
        assertFalse(Toque.passeAceito(NOITE, t("2026-12-13T02:00"), t("2026-12-13T08:30"), t("2026-12-12T12:00")));
        assertFalse(Toque.passeAceito(NOITE, t("2026-12-13T03:00"), t("2026-12-13T02:00"), t("2026-12-12T12:00")));
        assertFalse(Toque.passeAceito(null, t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T12:00")));
    }
    @Test public void passeValeSoNaJanela() {
        assertFalse(Toque.dentroDoPasse(t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T22:59")));
        assertTrue(Toque.dentroDoPasse(t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-12T23:00")));
        assertTrue(Toque.dentroDoPasse(t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-13T03:00")));
        assertFalse(Toque.dentroDoPasse(t("2026-12-12T23:00"), t("2026-12-13T06:00"), t("2026-12-13T06:00")));
    }
    @Test public void passeSoLiberaVideo() {
        assertTrue(Toque.PASSE_APPS.contains("com.netflix.mediaclient"));
        assertTrue(Toque.PASSE_APPS.contains("com.crunchyroll.crunchyroid"));
        assertFalse(Toque.PASSE_APPS.contains("com.instagram.android"));
        assertFalse(Toque.PASSE_APPS.contains("com.android.chrome"));
        assertTrue(Toque.APPS.containsAll(Toque.PASSE_APPS));
    }
    @Test public void passeNaZonaSoComModoViagem() { // 3.0
        assertTrue(Toque.passeVale(true, true));
        assertFalse(Toque.passeVale(true, false));
        assertTrue(Toque.passeVale(false, false));
        assertTrue(Toque.passeVale(false, true));
    }
}
