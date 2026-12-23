"""Makes the folder of the second repository: the packed files as they are, ready for GitHub Pages. usage: site.py PACKED_FILES_DIR OUT_DIR [--page breakingset]
OUT_DIR is only emptied if this program made it. Every file is checked against its hash, and the folder against the limits of GitHub."""
import argparse, gzip, hashlib, html, json, pathlib, shutil
a = argparse.ArgumentParser(); a.add_argument('files', type=pathlib.Path); a.add_argument('out', type=pathlib.Path); a.add_argument('--page', default='breakingset', help='name of the repository of the page, on the same site'); a = a.parse_args()
HERE = pathlib.Path(__file__).resolve().parent.parent; src = (HERE / 'src/manifest.js').read_text(encoding='utf8'); VERSION = src.split('VERSION = "')[1].split('"')[0]; F = [json.loads(l.strip().rstrip(',')) for l in src.split('\n') if l.startswith('  {')]
B = json.loads((HERE.parent / 'evidence/reader-exam/browser.json').read_text(encoding='utf8')); w, s = B['whole form'], B['without the sector']; pc = lambda x, k, n: f'{100 * x[k] / x[n]:.1f} %'
if a.out.exists() and any(a.out.iterdir()):
    keep = {'.git'}; assert (a.out / '.nojekyll').exists() and (a.out / 'config.json.gz').exists(), f'{a.out} was not made by this program'; [shutil.rmtree(x) if x.is_dir() else x.unlink() for x in a.out.iterdir() if x.name not in keep]
a.out.mkdir(parents=True, exist_ok=True)
for f in F:
    z = (a.files / f['file']).read_bytes(); assert len(z) == f['bytes'] and hashlib.sha256(gzip.decompress(z)).hexdigest() == f['sha256'], f['file']; (a.out / f['file']).write_bytes(z)
for n in ('LICENSE.txt', 'NOTICE.txt', 'LICENSE-onnxruntime.txt'): (a.out / n).write_bytes((a.files / n).read_bytes())
W = lambda n, t: (a.out / n).write_text(t, encoding='utf8', newline='\n'); W('.nojekyll', ''); W('.gitattributes', '# as they are: no change of line endings, and no LFS (GitHub Pages does not serve it)\n* -text\n')
mb = sum(f['bytes'] for f in F) / 1e6; card = (a.files / 'README.md').read_text(encoding='utf8').split('---\n', 2)[2].strip()
card = card.replace("It was made for the stress test for companies called BreakingSet,", 'It was made for BreakingSet, a stress test for any company,')
W('README.md', card + f'''

## What this repository is
The files that the page downloads when somebody asks it to read their words on their own computer. They are in a repository of their own because of their size. The code, the exam and the way they were made are in the repository of the page.
GitHub Pages serves them at `/breakingset-reader/`, beside the page, which is at `/{a.page}/` of the same site. A new version of the model changes all the hashes: the page and these files have to be published together.
''')
W('index.html', f'''<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The small reader of BreakingSet</title><meta name="robots" content="noindex">
<style>:root{{color-scheme:light dark;font:17px/1.55 system-ui,sans-serif}}body{{max-width:38rem;margin:12vh auto;padding:0 20px}}h1{{font-size:1.4rem;line-height:1.25}}a.go{{display:inline-block;margin:10px 0;padding:10px 18px;border:1px solid;border-radius:8px;text-decoration:none;color:inherit;font-weight:600}}small{{opacity:.75}}</style>
<h1>These are the files of the small reader of BreakingSet</h1>
<p>BreakingSet is a stress test for any company. If you want, it can read your own words with a small model that runs on your computer, and your words are not sent anywhere. This address only keeps the {len(F)} files of that model ({mb:.0f} MB). There is nothing to open here.</p>
<p><a class="go" href="../{a.page}/">Go to BreakingSet</a></p>
<p lang="es">BreakingSet es una prueba de resistencia para cualquier empresa. Si quieres, puede leer tus palabras con un modelo pequeño que corre en tu computador, sin enviarlas a ninguna parte. Aquí solo están los archivos de ese modelo.</p>
<p><small>Version {VERSION}. In a sealed exam of 60 invented businesses it got {pc(w, "right", "expected")} of the facts right. How it was made, and its licences: <a href="https://github.com/">see the README of this repository</a>.</small></p>
<script>const n=location.hostname.split('.')[0],r=location.pathname.split('/')[1];if(location.hostname.endsWith('.github.io'))document.querySelector('small a').href=`https://github.com/${{n}}/${{r}}`</script>
</html>
''')
S = [(f.stat().st_size, f.name) for f in a.out.iterdir() if f.is_file()]; big = max(S); total = sum(x for x, _ in S); MiB = 1048576
print(f'{len(S)} files, {total / 1e6:.1f} MB. Largest: {big[1]}, {big[0] / MiB:.2f} MiB (GitHub warns over 50 and refuses over 100). Site: {total / 1e9:.2f} GB of 1. Push: {total / 1e9:.2f} GB of 2. First downloads a month under the soft limit of 100 GB: about {int(100e9 // (mb * 1e6))}'); assert big[0] < 100 * MiB and total < 1e9
