package app.osistema;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

import java.time.LocalDateTime;

/** Regras do Anki no Salão do Saber: a que dia o baralho pertence e quantos cards faltam. */
public class AnkiTest {
    @Test public void diaViraAs4h() {
        assertEquals("2026-12-30", Anki.dia(LocalDateTime.of(2026, 12, 30, 4, 0)));
        assertEquals("2026-12-30", Anki.dia(LocalDateTime.of(2026, 12, 30, 23, 59)));
        assertEquals("2026-12-30", Anki.dia(LocalDateTime.of(2026, 12, 31, 3, 59)));
        assertEquals("2026-12-31", Anki.dia(LocalDateTime.of(2027, 1, 1, 0, 30)));
    }

    @Test public void faltam_somaAprenderRevisarENovos() {
        assertEquals(23, Anki.faltam("[3,15,5]"));
        assertEquals(0, Anki.faltam("[0, 0, 0]"));
        assertEquals(-1, Anki.faltam(null)); // sem leitura não é baralho zerado
        assertEquals(-1, Anki.faltam("[]"));
        assertEquals(-1, Anki.faltam("abc"));
    }

    @Test public void diasFeitos_semRepetirESoOsUltimos() {
        assertEquals("2026-12-30", Anki.juntar("", "2026-12-30"));
        assertEquals("2026-12-30", Anki.juntar("2026-12-30", "2026-12-30"));
        String l = "";
        for (int i = 1; i <= 20; i++) l = Anki.juntar(l, String.format("2026-12-%02d", i));
        assertEquals(14, l.split(",").length);
        assertEquals("2026-12-07", l.split(",")[0]);
    }
}
