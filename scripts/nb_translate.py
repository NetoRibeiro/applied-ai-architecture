"""Gera as versões em espanhol (.es.ipynb) dos notebooks de uma semana.

Uso:
  python scripts/nb_translate.py extract NN            # lista os trechos traduzíveis
  python scripts/nb_translate.py apply NN arquivo.txt  # grava os .es.ipynb

`extract` escreve em stdout os trechos únicos do exercício e do gabarito:
  @@M<n>  célula markdown inteira
  @@L<n>  linha de código com comentário, string com texto ou dentro de
          string de várias linhas
O arquivo de tradução repete só os ids que mudam, no mesmo formato:
  @@M3
  texto traduzido...
  @@L12
  linha traduzida (a indentação original é mantida)
Ids ausentes ficam como estão. Depois das trocas, `apply` ajusta links
(.ipynb -> .es.ipynb, Conceitos.md -> Conceitos.es.md), o selo do Colab,
o marcador de lacuna e o nome do notebook nos metadados.

Identificadores de código (nomes de variáveis e funções) não mudam, para o
gabarito em espanhol continuar executando exatamente como o original.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def find_notebooks(week: int):
    pad = f'{week:02d}'
    ex = glob.glob(os.path.join(ROOT, '0*', '**', f'semana_{pad}_exercicio.ipynb'), recursive=True)
    gab = glob.glob(os.path.join(ROOT, '0*', '**', f'semana_{pad}_gabarito.ipynb'), recursive=True)
    if len(ex) != 1 or len(gab) != 1:
        sys.exit(f'notebooks da semana {pad} não encontrados: {ex} {gab}')
    return ex[0], gab[0]


def load(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def source_of(cell):
    src = cell.get('source', '')
    return ''.join(src) if isinstance(src, list) else src


STRING_WITH_TEXT = re.compile(r"""(['"])(?:(?!\1).)*[A-Za-zÀ-ú]{2,}\s+[A-Za-zÀ-ú]{2,}(?:(?!\1).)*\1""")
ACCENT = re.compile(r'[À-ÿ]')
# Chamadas cujo texto aparece para quem roda o notebook.
VISIBLE_TEXT_CALL = re.compile(
    r'''(print|assert|raise|xlabel|ylabel|title|suptitle|set_title|legend|label\s*=|text\()[^'"]*['"][^'"]*[A-Za-zÀ-ú]{3,}'''
)


def candidate_lines(code: str):
    """Linhas de código que podem ter texto em português."""
    out = []
    in_triple = None
    for line in code.split('\n'):
        stripped = line.strip()
        take = False
        if in_triple:
            take = True
            if stripped.count(in_triple) % 2 == 1:
                in_triple = None
        else:
            for q in ('"""', "'''"):
                if stripped.count(q) % 2 == 1:
                    in_triple = q
                    take = True
                    break
            if stripped.startswith('!') or stripped.startswith('%'):
                take = take or bool(ACCENT.search(line))
            elif (
                '#' in line
                or STRING_WITH_TEXT.search(line)
                or ACCENT.search(line)
                or VISIBLE_TEXT_CALL.search(line)
            ):
                take = True
        if take and stripped:
            out.append(line)
    return out


def collect(week: int):
    ex_path, gab_path = find_notebooks(week)
    md, lines = [], []
    seen_md, seen_lines = set(), set()
    for path in (ex_path, gab_path):
        for cell in load(path)['cells']:
            src = source_of(cell)
            if cell['cell_type'] == 'markdown':
                if src not in seen_md:
                    seen_md.add(src)
                    md.append(src)
            else:
                for line in candidate_lines(src):
                    key = line.strip()
                    if key not in seen_lines:
                        seen_lines.add(key)
                        lines.append(key)
    return ex_path, gab_path, md, lines


MEMORY = os.environ.get('NB_TRANSLATE_MEMORY')


def load_memory():
    """Memória de tradução: linha original -> linha traduzida, entre semanas."""
    if MEMORY and os.path.exists(MEMORY):
        with open(MEMORY, encoding='utf-8') as f:
            return json.load(f)
    return {}


def cmd_extract(week: int):
    _, _, md, lines = collect(week)
    out = []
    for i, text in enumerate(md):
        out.append(f'@@M{i}\n{text}')
    memory = load_memory()
    for i, text in enumerate(lines):
        if text in memory:
            continue  # já traduzida em outra semana
        out.append(f'@@L{i}\n{text}')
    sys.stdout.reconfigure(encoding='utf-8')
    print('\n'.join(out))


def parse_translation(path: str):
    with open(path, encoding='utf-8') as f:
        raw = f.read()
    parts = re.split(r'^@@([ML]\d+)[ \t]*\n', raw, flags=re.M)
    result = {}
    for i in range(1, len(parts), 2):
        key = parts[i]
        body = parts[i + 1]
        if key.startswith('M'):
            body = body.rstrip('\n')
        else:
            body = body.rstrip('\n')
        result[key] = body
    return result


def localize_links(text: str) -> str:
    text = re.sub(r'(semana_\d{2}_(?:exercicio|gabarito))\.ipynb', r'\1.es.ipynb', text)
    text = re.sub(r'(Semana-\d{2}-Conceitos)\.md', r'\1.es.md', text)
    text = text.replace('PLANO_DE_ESTUDO.md', 'PLANO_DE_ESTUDO.es.md')
    text = text.replace('[![Abrir no Colab]', '[![Abrir en Colab]')
    text = text.replace('# [SEU CÓDIGO AQUI]', '# [TU CÓDIGO AQUÍ]')
    text = text.replace('`# [TU CÓDIGO AQUÍ]`', '`# [TU CÓDIGO AQUÍ]`')
    return text


def to_source_list(text: str):
    lines = text.split('\n')
    return [l + '\n' for l in lines[:-1]] + ([lines[-1]] if lines[-1] else [])


def cmd_apply(week: int, translation_file: str):
    ex_path, gab_path, md, lines = collect(week)
    tr = parse_translation(translation_file)
    md_map = {md[int(k[1:])]: v for k, v in tr.items() if k.startswith('M')}
    memory = load_memory()
    line_map = dict(memory)
    line_map.update({lines[int(k[1:])]: v.strip() for k, v in tr.items() if k.startswith('L')})
    unknown = [k for k in tr if (k[0] == 'M' and int(k[1:]) >= len(md)) or (k[0] == 'L' and int(k[1:]) >= len(lines))]
    if unknown:
        sys.exit(f'ids inexistentes: {unknown}')

    for path in (ex_path, gab_path):
        nb = load(path)
        for cell in nb['cells']:
            src = source_of(cell)
            if cell['cell_type'] == 'markdown':
                new = md_map.get(src, src)
            else:
                out_lines = []
                for line in src.split('\n'):
                    key = line.strip()
                    if key and key in line_map:
                        indent = line[: len(line) - len(line.lstrip())]
                        out_lines.append(indent + line_map[key])
                    else:
                        out_lines.append(line)
                new = '\n'.join(out_lines)
            cell['source'] = to_source_list(localize_links(new))
        colab = nb.setdefault('metadata', {}).setdefault('colab', {})
        base = os.path.basename(path).replace('.ipynb', '.es.ipynb')
        colab['name'] = base
        out_path = path.replace('.ipynb', '.es.ipynb')
        with open(out_path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(nb, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print('ok', os.path.relpath(out_path, ROOT))
    if MEMORY:
        for k, v in tr.items():
            if k.startswith('L'):
                memory[lines[int(k[1:])]] = v.strip()
        with open(MEMORY, 'w', encoding='utf-8') as f:
            json.dump(memory, f, ensure_ascii=False, indent=0)


if __name__ == '__main__':
    if len(sys.argv) >= 3 and sys.argv[1] == 'extract':
        cmd_extract(int(sys.argv[2]))
    elif len(sys.argv) >= 4 and sys.argv[1] == 'apply':
        cmd_apply(int(sys.argv[2]), sys.argv[3])
    else:
        sys.exit(__doc__)
