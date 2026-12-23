import json, os, pathlib, re, subprocess
os.environ['USE_HUB_KERNELS'] = 'NO'            # transformers would otherwise fetch and run code of third parties
HERE = pathlib.Path(__file__).resolve().parent.parent
WORK = pathlib.Path(os.environ.get('READER_WORK') or exit('READER_WORK is needed: the folder for weights, examples and answers'))
EXAM = HERE.parent / 'evidence/reader-exam/exam'            # only its development cases and its grader are used here
SYSTEM = subprocess.run(['node', '--input-type=module', '-e', f"import {{SYSTEM}} from '{(HERE / 'src/prompt.js').as_uri()}'; process.stdout.write(SYSTEM)"], capture_output=True, text=True, encoding='utf8', check=True).stdout
def room(gb=2, floor=26):
    """stops before writing if the disk would be left with less than `floor` GB"""
    import shutil; free = shutil.disk_usage(WORK).free / 1e9
    if free - gb < floor: raise SystemExit(f'only {free:.1f} GB free: nothing written')
def user_text(r): t = r['words'].strip(); return t + ('\n\nTABLE\n' + r['table'].strip() if r.get('table') and r['table'].strip() else '')
def messages(r): return [{'role': 'system', 'content': SYSTEM}, {'role': 'user', 'content': user_text(r)}]
def prompt(tok, r): return tok.apply_chat_template(messages(r), tokenize=False, add_generation_prompt=True, enable_thinking=False)
def load(p): return [json.loads(l) for l in pathlib.Path(p).read_text(encoding='utf8').splitlines() if l.strip()]
def dev_cases():
    out = []
    for f in sorted((EXAM / 'dev/cases').glob('*.json')): c = json.loads(f.read_text(encoding='utf8')); out.append({'id': c['id'], 'lang': c['language'], 'kind': c['kind'], 'words': c['words'], 'table': c['table_csv']})
    return out
