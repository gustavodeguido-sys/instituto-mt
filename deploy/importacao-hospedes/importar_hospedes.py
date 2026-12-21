"""
Importação, uma única vez, da planilha "CONTROLE DE HOSPEDAGEM 2026" para o banco.

Duas etapas (guia completo no README.md desta pasta):

  1. conferir: lê a planilha e gera pacientes.csv e estadias.csv para revisão no Excel.
       python importar_hospedes.py conferir "<planilha.xlsx>" "<pasta de trabalho>"

  2. sql: confere os CSVs revisados e gera o SQL que roda no servidor (tudo ou nada).
       python importar_hospedes.py sql "<pasta de trabalho>" "<arquivo.sql>"

Só usa a biblioteca padrão do Python (o .xlsx é um zip de XMLs), então não há nada
para instalar. A planilha, os CSVs e o SQL têm dados de pacientes (LGPD): a pasta de
trabalho fica FORA do repositório, e nada disso vai para o git.
"""

from __future__ import annotations

import csv
import datetime as dt
import io
import re
import sys
import unicodedata
import uuid
import xml.etree.ElementTree as ET
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

UFS = {'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
       'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'}

# Quartos da casa (migrations V2/V3) e capacidade em pessoas. Cada hospedagem ocupa 2.
QUARTOS = {'01': 4, '02': 4, '03': 4, '04': 2}

# Situação clínica: como a pessoa pode escrever no CSV → nome do enum no banco.
# Tipo de transplante: lista fixa (enum TipoTransplante do Java, CHECK na migration V8).
# Como a pessoa pode escrever no CSV (sem acento/maiúsculas) → valor gravado no banco.
TIPOS_TRANSPLANTE = {
    'figado': 'FIGADO',
    'rim': 'RIM',
    'intestino': 'INTESTINO',
    'pancreas': 'PANCREAS',
    'multiplo': 'MULTIPLO',
    'multipla': 'MULTIPLO',
}

SITUACOES = {
    'pre-transplante': 'PRE_TRANSPLANTE',
    'pos-transplante': 'POS_TRANSPLANTE',
    'internado-hc': 'INTERNADO_HC',
    'internado-no-hc': 'INTERNADO_HC',
}

# Erros de digitação conhecidos nos nomes de cidade da planilha (chave sem acento).
CORRECOES_CIDADE = {'araras': 'Araras', 'araxo': 'Araxá'}

# Tamanhos das colunas no banco (V1): passar disso faria o INSERT falhar.
TAMANHO = {'nome': 150, 'cidade': 100}

COLUNAS_PACIENTES = ['id', 'paciente', 'cidade', 'uf', 'telefone', 'data_nascimento',
                     'tipo_transplante', 'observacoes']
COLUNAS_ESTADIAS = ['paciente_id', 'paciente', 'entrada', 'saida', 'acompanhante',
                    'outros_acompanhantes', 'quarto', 'situacao', 'alertas', 'linhas_planilha']


# ---------------------------------------------------------------------------
# Utilidades de texto e data
# ---------------------------------------------------------------------------

def limpar(texto: str | None) -> str:
    """Tira espaços sobrando ("  Darley  Neiva " → "Darley Neiva")."""
    return re.sub(r'\s+', ' ', texto or '').strip()


def chave(texto: str | None) -> str:
    """Forma de comparar nomes: sem acento, minúsculo e sem espaço duplo.
    Assim "Vinicius Thimóteo" e "Vinicius Thimoteo " são a mesma pessoa."""
    sem_acento = unicodedata.normalize('NFKD', limpar(texto))
    return ''.join(c for c in sem_acento if not unicodedata.combining(c)).lower()


def data_excel(valor: str) -> dt.date | None:
    """O Excel guarda data como número de dias desde 30/12/1899."""
    try:
        return dt.date(1899, 12, 30) + dt.timedelta(days=int(float(valor)))
    except (TypeError, ValueError):
        return None


def para_br(data: dt.date | None) -> str:
    return data.strftime('%d/%m/%Y') if data else ''


def de_br(texto: str) -> dt.date | None:
    """Lê 'DD/MM/AAAA' (como o Excel salva) ou 'AAAA-MM-DD'. Vazio → None.
    Lança ValueError se estiver preenchido mas não for uma data válida."""
    texto = limpar(texto)
    if not texto:
        return None
    for formato in ('%d/%m/%Y', '%d/%m/%y', '%Y-%m-%d'):
        try:
            return dt.datetime.strptime(texto, formato).date()
        except ValueError:
            pass
    raise ValueError(texto)


def separar_origem(texto: str) -> tuple[str, str]:
    """'Divinópolis - MG', 'Viamão-MG' ou 'RJ - Rio de Janeiro' → (cidade, UF)."""
    texto = limpar(texto)
    partes = [p for p in (x.strip() for x in re.split(r'\s*-\s*', texto)) if p]
    cidade, uf = texto, ''
    if len(partes) >= 2:
        if partes[-1].upper() in UFS:
            cidade, uf = ' - '.join(partes[:-1]), partes[-1].upper()
        elif partes[0].upper() in UFS:
            cidade, uf = ' - '.join(partes[1:]), partes[0].upper()
    return CORRECOES_CIDADE.get(chave(cidade), cidade), uf


def formatar_telefone(texto: str) -> str:
    """Formata com parênteses e hífen: assim o Excel trata como texto e não estraga o
    número (sem isso, 11975018017 vira 1,19E+10)."""
    digitos = re.sub(r'\D', '', texto or '')
    if len(digitos) not in (10, 11):
        return limpar(texto)
    return f'({digitos[:2]}) {digitos[2:-4]}-{digitos[-4:]}'


# ---------------------------------------------------------------------------
# Leitura do .xlsx (sem bibliotecas externas)
# ---------------------------------------------------------------------------

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'}


def _indice_coluna(referencia: str) -> int:
    """'C12' → 2 (A=0)."""
    n = 0
    for letra in re.match(r'[A-Z]+', referencia).group():
        n = n * 26 + ord(letra) - 64
    return n - 1


def ler_xlsx(caminho: Path) -> dict[str, list[tuple[int, list[str]]]]:
    """Devolve {aba: [(número da linha no Excel, [valores das colunas])]}."""
    z = zipfile.ZipFile(caminho)
    textos = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('m:si', NS):
            textos.append(''.join(t.text or '' for t in si.iter(f"{{{NS['m']}}}t")))
    livro = ET.fromstring(z.read('xl/workbook.xml'))
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    alvos = {r.get('Id'): r.get('Target') for r in rels}

    abas = {}
    for aba in livro.find('m:sheets', NS):
        arquivo = alvos[aba.get(f"{{{NS['r']}}}id")].lstrip('/')
        if not arquivo.startswith('xl/'):
            arquivo = 'xl/' + arquivo
        linhas = []
        for row in ET.fromstring(z.read(arquivo)).iter(f"{{{NS['m']}}}row"):
            valores = {}
            for c in row.findall('m:c', NS):
                v = c.find('m:v', NS)
                if c.get('t') == 'inlineStr':
                    valores[_indice_coluna(c.get('r'))] = ''.join(
                        x.text or '' for x in c.iter(f"{{{NS['m']}}}t"))
                elif v is not None:
                    valores[_indice_coluna(c.get('r'))] = (
                        textos[int(v.text)] if c.get('t') == 's' else v.text or '')
            if valores:
                linhas.append((int(row.get('r')),
                               [valores.get(i, '') for i in range(max(valores) + 1)]))
        abas[aba.get('name')] = linhas
    return abas


def _colunas_do_cabecalho(linhas, obrigatorias):
    """Acha a linha de cabeçalho (ENTRADA, PACIENTE...) e o índice de cada coluna."""
    for posicao, (_, valores) in enumerate(linhas):
        nomes = [chave(v).upper() for v in valores]
        if all(c in nomes for c in obrigatorias):
            return posicao, {c: nomes.index(c) for c in obrigatorias}
    raise SystemExit(f'Cabeçalho com {obrigatorias} não encontrado na planilha.')


def _celula(valores: list[str], i: int) -> str:
    return valores[i] if i < len(valores) else ''


# ---------------------------------------------------------------------------
# Etapa 1: conferir (planilha → CSVs)
# ---------------------------------------------------------------------------

@dataclass
class LinhaPlanilha:
    linha: int
    paciente: str
    entrada: dt.date
    saida: dt.date | None
    acompanhante: str
    anotacao: str
    origem: str


@dataclass
class Estadia:
    linhas: list[LinhaPlanilha]
    entrada: dt.date
    saida: dt.date | None
    alertas: list[str] = field(default_factory=list)


def ler_aba_pacientes(abas) -> list[LinhaPlanilha]:
    """Aba "Pacientes": uma linha por entrada/saída. Linha sem nome de paciente é a
    continuação do paciente de cima (normalmente troca de acompanhante)."""
    linhas = abas['Pacientes']
    inicio, col = _colunas_do_cabecalho(
        linhas, ['ENTRADA', 'PACIENTE', 'ACOMPANHANTE', 'ORIGEM', 'SAIDA'])
    resultado, paciente_atual = [], ''
    for numero, valores in linhas[inicio + 1:]:
        # Abaixo da lista vêm as tabelas de totais por mês: ali a leitura para.
        if chave(_celula(valores, col['ENTRADA'])) == 'mes':
            break
        entrada = data_excel(_celula(valores, col['ENTRADA']))
        if not entrada:
            continue
        nome = limpar(_celula(valores, col['PACIENTE']))
        paciente_atual = nome or paciente_atual
        resultado.append(LinhaPlanilha(
            linha=numero,
            paciente=paciente_atual,
            entrada=entrada,
            saida=data_excel(_celula(valores, col['SAIDA'])),
            acompanhante=limpar(_celula(valores, col['ACOMPANHANTE'])),
            # Coluna sem título entre ACOMPANHANTE e ORIGEM ("TX", "Intestino"...).
            anotacao=limpar(_celula(valores, col['ACOMPANHANTE'] + 1)),
            origem=limpar(_celula(valores, col['ORIGEM'])),
        ))
    return resultado


def ler_aba_cadastro(abas) -> dict[str, list[dict]]:
    """Aba "Cadastro": linha numerada = paciente; a linha seguinte traz o telefone.
    Devolve {chave do nome: [cadastros]} (um paciente pode aparecer mais de uma vez)."""
    if 'Cadastro' not in abas:
        return {}
    linhas = abas['Cadastro']
    inicio, col = _colunas_do_cabecalho(linhas, ['PACIENTE', 'ORIGEM'])
    cadastros: dict[str, list[dict]] = {}
    corpo = linhas[inicio + 1:]
    for i, (_, valores) in enumerate(corpo):
        nome = limpar(_celula(valores, col['PACIENTE']))
        if not limpar(_celula(valores, 0)).isdigit() or not nome:
            continue
        seguinte = corpo[i + 1][1] if i + 1 < len(corpo) else []
        telefone = _celula(seguinte, 5) if 'telefone' in chave(_celula(seguinte, 4)) else ''
        cadastros.setdefault(chave(nome), []).append({
            'nome': nome,
            'origem': limpar(_celula(valores, col['ORIGEM'])),
            'telefone': limpar(telefone),
        })
    return cadastros


def agrupar_estadias(linhas: list[LinhaPlanilha]) -> list[Estadia]:
    """Junta as linhas de um mesmo paciente que se sobrepõem (ou emendam no dia
    seguinte) numa estadia só: na planilha, trocar de acompanhante abre outra linha,
    mas o paciente não saiu da casa. Sem isso, tempo médio e contagens sairiam inflados."""
    estadias: list[Estadia] = []
    for linha in sorted(linhas, key=lambda l: l.entrada):
        atual = estadias[-1] if estadias else None
        cabe_na_atual = (
            atual is not None and atual.saida is not None
            and linha.entrada <= atual.saida + dt.timedelta(days=1))
        if cabe_na_atual:
            atual.linhas.append(linha)
            if linha.saida is None:
                # Linha aberta dentro de uma estadia que tem saída: a saída da estadia vale.
                atual.alertas.append(
                    f'linha {linha.linha} sem saída; considerada dentro desta estadia')
            elif linha.saida > atual.saida:
                atual.saida = linha.saida
        else:
            if atual is not None and atual.saida is None:
                atual.alertas.append(
                    f'SEM SAÍDA, mas o paciente volta em {para_br(linha.entrada)}: preencha a saída')
            estadias.append(Estadia([linha], linha.entrada, linha.saida))

    for e in estadias:
        if e.saida is None and not any('SEM SAÍDA' in a for a in e.alertas):
            e.alertas.append('SEM SAÍDA: se ainda está na casa, preencha quarto e situação; '
                             'se já saiu, preencha a saída')
        elif e.saida == e.entrada:
            e.alertas.append('entrada e saída no mesmo dia: confira')
        if not any(l.acompanhante for l in e.linhas):
            e.alertas.append('SEM ACOMPANHANTE (obrigatório)')
    return estadias


def conferir(planilha: Path, pasta: Path) -> None:
    abas = ler_xlsx(planilha)
    linhas = ler_aba_pacientes(abas)
    cadastros = ler_aba_cadastro(abas)

    por_paciente: dict[str, list[LinhaPlanilha]] = {}
    for linha in linhas:
        por_paciente.setdefault(chave(linha.paciente), []).append(linha)
    # Ordem de chegada: P01 é quem entrou primeiro.
    ordem = sorted(por_paciente, key=lambda k: min(l.entrada for l in por_paciente[k]))

    pacientes_csv, estadias_csv = [], []
    for n, k in enumerate(ordem, start=1):
        id_paciente = f'P{n:02d}'
        suas_linhas = por_paciente[k]
        cadastro = cadastros.get(k, [])
        observacoes = []

        # Origem: a do cadastro do paciente vale mais que a das linhas da aba Pacientes,
        # que às vezes traz a cidade do acompanhante.
        origens = [c['origem'] for c in cadastro] + [l.origem for l in suas_linhas]
        origens = [o for o in origens if o]
        cidade, uf = separar_origem(origens[0]) if origens else ('', '')
        outras = sorted({' - '.join(filter(None, separar_origem(o))) for o in origens}
                        - {' - '.join(filter(None, (cidade, uf)))})
        if outras:
            observacoes.append('outras origens na planilha: ' + ', '.join(outras))
        if not uf:
            observacoes.append('UF não identificada')
        if not cadastro:
            observacoes.append('não está na aba Cadastro')

        anotacoes = sorted({l.anotacao for l in suas_linhas if l.anotacao})
        if anotacoes:
            observacoes.append('anotação na planilha: ' + ', '.join(anotacoes))

        nome = cadastro[0]['nome'] if cadastro else suas_linhas[0].paciente
        pacientes_csv.append({
            'id': id_paciente,
            'paciente': nome,
            'cidade': cidade,
            'uf': uf,
            'telefone': formatar_telefone(cadastro[0]['telefone']) if cadastro else '',
            'data_nascimento': '',
            'tipo_transplante': '',
            'observacoes': '; '.join(observacoes),
        })

        for e in agrupar_estadias(suas_linhas):
            acompanhantes = []
            for l in e.linhas:
                if l.acompanhante and chave(l.acompanhante) not in map(chave, acompanhantes):
                    acompanhantes.append(l.acompanhante)
            estadias_csv.append({
                'paciente_id': id_paciente,
                'paciente': nome,
                'entrada': para_br(e.entrada),
                'saida': para_br(e.saida),
                'acompanhante': acompanhantes[0] if acompanhantes else '',
                'outros_acompanhantes': ' / '.join(acompanhantes[1:]),
                'quarto': '',
                'situacao': '',
                'alertas': '; '.join(e.alertas),
                'linhas_planilha': ', '.join(str(l.linha) for l in e.linhas),
            })

    pasta.mkdir(parents=True, exist_ok=True)
    escrever_csv(pasta / 'pacientes.csv', COLUNAS_PACIENTES, pacientes_csv)
    escrever_csv(pasta / 'estadias.csv', COLUNAS_ESTADIAS, estadias_csv)

    com_alerta = sum(1 for e in estadias_csv if e['alertas'])
    com_obs = sum(1 for p in pacientes_csv if p['observacoes'])
    print(f'{len(linhas)} linhas lidas da aba Pacientes.')
    print(f'{len(pacientes_csv)} pacientes ({com_obs} com observações) → {pasta / "pacientes.csv"}')
    print(f'{len(estadias_csv)} estadias ({com_alerta} com alertas) → {pasta / "estadias.csv"}')


def escrever_csv(caminho: Path, colunas: list[str], linhas: list[dict]) -> None:
    # utf-8-sig + ";" : é o formato que o Excel em português abre direto, com acentos.
    with caminho.open('w', encoding='utf-8-sig', newline='') as f:
        escritor = csv.DictWriter(f, fieldnames=colunas, delimiter=';')
        escritor.writeheader()
        escritor.writerows(linhas)


# ---------------------------------------------------------------------------
# Etapa 2: sql (CSVs revisados → SQL)
# ---------------------------------------------------------------------------

def ler_csv(caminho: Path) -> list[dict]:
    """Lê o CSV como o Excel salvar: UTF-8 ou ANSI (cp1252), com ";" ou ","."""
    bruto = caminho.read_bytes()
    try:
        texto = bruto.decode('utf-8-sig')
    except UnicodeDecodeError:
        texto = bruto.decode('cp1252')
    primeira = texto.splitlines()[0] if texto else ''
    separador = ';' if primeira.count(';') >= primeira.count(',') else ','
    return [{k.strip(): limpar(v) for k, v in linha.items() if k}
            for linha in csv.DictReader(io.StringIO(texto), delimiter=separador)]


def sql_texto(valor: str | None) -> str:
    return 'NULL' if not valor else "'" + valor.replace("'", "''") + "'"


def sql_data(valor: dt.date | None) -> str:
    return f"DATE '{valor.isoformat()}'" if valor else 'NULL'


def gerar_sql(pasta: Path, destino: Path) -> None:
    pacientes = ler_csv(pasta / 'pacientes.csv')
    estadias = ler_csv(pasta / 'estadias.csv')
    erros: list[str] = []
    hoje = dt.date.today()

    # --- pacientes ---
    ids: dict[str, dict] = {}
    for n, p in enumerate(pacientes, start=2):  # linha 1 do CSV é o cabeçalho
        onde = f'pacientes.csv linha {n} ({p.get("paciente", "")})'
        if not p.get('id') or p['id'] in ids:
            erros.append(f'{onde}: id vazio ou repetido')
            continue
        if not p.get('paciente') or len(p['paciente']) > TAMANHO['nome']:
            erros.append(f'{onde}: nome vazio ou com mais de {TAMANHO["nome"]} letras')
        if p.get('uf') and p['uf'].upper() not in UFS:
            erros.append(f'{onde}: UF "{p["uf"]}" não existe')
        if len(p.get('cidade', '')) > TAMANHO['cidade']:
            erros.append(f'{onde}: cidade muito longa')
        tipo_txt = chave(p.get('tipo_transplante', ''))
        tipo = TIPOS_TRANSPLANTE.get(tipo_txt) if tipo_txt else None
        if tipo_txt and not tipo:
            erros.append(f'{onde}: tipo de transplante "{p["tipo_transplante"]}" inválido '
                         '(use fígado, rim, intestino, pâncreas ou múltiplo)')
        telefone = re.sub(r'\D', '', p.get('telefone', ''))
        if telefone and len(telefone) not in (10, 11):
            erros.append(f'{onde}: telefone "{p["telefone"]}" precisa de DDD + 8 ou 9 dígitos')
        try:
            nascimento = de_br(p.get('data_nascimento', ''))
            if nascimento and not dt.date(1900, 1, 1) <= nascimento <= hoje:
                erros.append(f'{onde}: data de nascimento fora do razoável')
        except ValueError:
            erros.append(f'{onde}: data de nascimento "{p["data_nascimento"]}" inválida')
            nascimento = None
        ids[p['id']] = {**p, 'uuid': uuid.uuid4(), 'telefone_digitos': telefone, 'tipo': tipo,
                        'nascimento': nascimento, 'acompanhantes': {}}

    # --- estadias ---
    hospedagens = []
    ocupacao: dict[str, int] = {}
    for n, e in enumerate(estadias, start=2):
        onde = f'estadias.csv linha {n} ({e.get("paciente", "")}, entrada {e.get("entrada", "")})'
        paciente = ids.get(e.get('paciente_id', ''))
        if not paciente:
            erros.append(f'{onde}: paciente_id "{e.get("paciente_id")}" não está em pacientes.csv')
            continue
        try:
            entrada, saida = de_br(e.get('entrada', '')), de_br(e.get('saida', ''))
        except ValueError as ex:
            erros.append(f'{onde}: data inválida "{ex}"')
            continue
        if not entrada:
            erros.append(f'{onde}: sem data de entrada')
            continue
        if saida and saida < entrada:
            erros.append(f'{onde}: saída antes da entrada')
        if (saida or entrada) > hoje:
            erros.append(f'{onde}: data no futuro')

        quarto = e.get('quarto', '').zfill(2) if e.get('quarto') else ''
        if quarto and quarto not in QUARTOS:
            erros.append(f'{onde}: quarto "{e["quarto"]}" não existe (use 01 a 04)')
        situacao_txt = chave(e.get('situacao', '')).replace(' ', '-')
        situacao = SITUACOES.get(situacao_txt) if situacao_txt else None
        if situacao_txt and not situacao:
            erros.append(f'{onde}: situação "{e["situacao"]}" inválida '
                         '(use pre-transplante, pos-transplante ou internado-hc)')

        # Em andamento: mesma regra do banco (CHECK da V7) e do formulário do sistema.
        if saida is None:
            if not quarto or not situacao:
                erros.append(f'{onde}: sem saída (ainda hospedado) exige quarto e situação')
            if not paciente.get('tipo'):
                erros.append(f'{onde}: paciente hospedado agora precisa de tipo_transplante '
                             'em pacientes.csv (o formulário do sistema exige)')
            if quarto:
                ocupacao[quarto] = ocupacao.get(quarto, 0) + 2

        nomes = [e.get('acompanhante', '')] + e.get('outros_acompanhantes', '').split('/')
        nomes = [limpar(x) for x in nomes if limpar(x)]
        if not e.get('acompanhante'):
            erros.append(f'{onde}: acompanhante é obrigatório')
            continue
        for nome in nomes:
            if len(nome) > TAMANHO['nome']:
                erros.append(f'{onde}: nome de acompanhante muito longo')
            # Um registro por acompanhante distinto do paciente, reaproveitado entre estadias.
            paciente['acompanhantes'].setdefault(chave(nome), (uuid.uuid4(), nome))
        hospedagens.append({
            'paciente': paciente,
            'acompanhante': paciente['acompanhantes'][chave(nomes[0])][0],
            'entrada': entrada, 'saida': saida, 'quarto': quarto, 'situacao': situacao,
        })

    for quarto, pessoas in ocupacao.items():
        if pessoas > QUARTOS[quarto]:
            erros.append(f'quarto {quarto}: {pessoas} pessoas hospedadas agora, '
                         f'capacidade {QUARTOS[quarto]}')

    sem_estadia = [p['paciente'] for p in ids.values() if not p['acompanhantes']]
    if sem_estadia:
        erros.append('pacientes sem nenhuma estadia: ' + ', '.join(sem_estadia))

    if erros:
        print(f'{len(erros)} problema(s) nos CSVs. Corrija e rode de novo; nenhum SQL foi gerado:')
        for erro in erros:
            print('  -', erro)
        raise SystemExit(1)

    # --- SQL ---
    sql = [
        f'-- Importação da planilha de hospedagem, gerada em {dt.datetime.now():%d/%m/%Y %H:%M}.',
        '-- CONTÉM DADOS DE PACIENTES: não versionar; apagar do servidor depois de usar.',
        '-- Roda inteira ou nada (BEGIN/COMMIT). Ver deploy/importacao-hospedes/README.md.',
        r'\set ON_ERROR_STOP on',
        'BEGIN;',
        '',
        '-- Trava contra rodar duas vezes (ou num banco que já tem hóspedes): duplicaria tudo.',
        'DO $$ BEGIN',
        '  IF EXISTS (SELECT 1 FROM hospedagem) OR EXISTS (SELECT 1 FROM paciente) THEN',
        "    RAISE EXCEPTION 'Importação cancelada: o banco já tem pacientes ou hospedagens.';",
        '  END IF;',
        'END $$;',
        '',
        'INSERT INTO paciente (id, nome, tipo_transplante, telefone, cidade_origem, uf, data_nascimento) VALUES',
        ',\n'.join(
            f"  ('{p['uuid']}', {sql_texto(p['paciente'])}, {sql_texto(p['tipo'])}, "
            f"{sql_texto(p['telefone_digitos'])}, {sql_texto(p.get('cidade'))}, "
            f"{sql_texto(p.get('uf', '').upper())}, {sql_data(p['nascimento'])})"
            for p in ids.values()) + ';',
        '',
        'INSERT INTO acompanhante (id, nome, parentesco, paciente_id) VALUES',
        ',\n'.join(
            f"  ('{id_a}', {sql_texto(nome)}, NULL, '{p['uuid']}')"
            for p in ids.values() for id_a, nome in p['acompanhantes'].values()) + ';',
        '',
        'INSERT INTO hospedagem (id, paciente_id, acompanhante_id, quarto_id, data_entrada,',
        '                        data_saida_prevista, data_saida, situacao_clinica) VALUES',
        ',\n'.join(
            f"  ('{uuid.uuid4()}', '{h['paciente']['uuid']}', '{h['acompanhante']}', "
            + (f"(SELECT id FROM quarto WHERE numero = '{h['quarto']}')" if h['quarto'] else 'NULL')
            + f", {sql_data(h['entrada'])}, NULL, {sql_data(h['saida'])}, {sql_texto(h['situacao'])})"
            for h in hospedagens) + ';',
        '',
        '-- Conferência: deve bater com o que o script mostrou.',
        'SELECT (SELECT count(*) FROM paciente) AS pacientes,',
        '       (SELECT count(*) FROM acompanhante) AS acompanhantes,',
        '       (SELECT count(*) FROM hospedagem) AS hospedagens,',
        '       (SELECT count(*) FROM hospedagem WHERE data_saida IS NULL) AS em_andamento;',
        '',
        'COMMIT;',
        '',
    ]
    destino.write_text('\n'.join(sql), encoding='utf-8')
    total_acomp = sum(len(p['acompanhantes']) for p in ids.values())
    em_andamento = sum(1 for h in hospedagens if h['saida'] is None)
    print(f'SQL gerado em {destino}')
    print(f'  pacientes={len(ids)} acompanhantes={total_acomp} '
          f'hospedagens={len(hospedagens)} em_andamento={em_andamento}')


if __name__ == '__main__':
    if len(sys.argv) != 4 or sys.argv[1] not in ('conferir', 'sql'):
        print(__doc__)
        raise SystemExit(2)
    if sys.argv[1] == 'conferir':
        conferir(Path(sys.argv[2]), Path(sys.argv[3]))
    else:
        gerar_sql(Path(sys.argv[2]), Path(sys.argv[3]))
