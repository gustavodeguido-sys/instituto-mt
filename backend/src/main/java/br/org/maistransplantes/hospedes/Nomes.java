package br.org.maistransplantes.hospedes;

import java.text.Normalizer;
import java.util.Locale;

// Comparação de nomes digitados à mão (pessoas, cidades, tipos de transplante).
final class Nomes {
    private Nomes() {}

    // "  Ana Rosa  Neiva" e "ana rosa neiva" viram a mesma chave: sem acento, minúsculo e
    // sem espaço sobrando. Normalizer.NFD separa a letra do acento, e \p{M} apaga o acento.
    static String chave(String nome) {
        String semAcento = Normalizer.normalize(nome == null ? "" : nome, Normalizer.Form.NFD)
            .replaceAll("\\p{M}", "");
        return semAcento.trim().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT);
    }
}
