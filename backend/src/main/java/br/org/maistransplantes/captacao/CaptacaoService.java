package br.org.maistransplantes.captacao;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.captacao.dto.ContatoEmpresaDto;
import br.org.maistransplantes.captacao.dto.NovoContatoEmpresaDto;



@Service
public class CaptacaoService {
    private final ContatoEmpresaRepository repository;

    public CaptacaoService(ContatoEmpresaRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ContatoEmpresaDto> listar(YearMonth mes) {
        LocalDate inicio = mes.atDay(1);
        LocalDate fim = mes.atEndOfMonth();

         return repository.findByDataContatoBetweenOrderByDataContatoAsc(inicio, fim)
                .stream().map(ContatoEmpresaDto::de).toList();    
    }

    @Transactional
    public ContatoEmpresaDto cadastrar(NovoContatoEmpresaDto dto) {
       ContatoEmpresa novoContato = new ContatoEmpresa();  
       novoContato.setEmpresa(dto.empresa());
       novoContato.setResponsavel(dto.responsavel());
       novoContato.setEmail(dto.email());
       novoContato.setTelefone(dto.telefone());
       novoContato.setDataContato(dto.dataContato());
       novoContato.setResposta(dto.resposta());
       novoContato.setObservacoes(dto.observacoes());

       ContatoEmpresa salvo = repository.save(novoContato);
       return ContatoEmpresaDto.de(salvo);
       
    }
}
