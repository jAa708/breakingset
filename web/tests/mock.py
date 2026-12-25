"""A pretend model on this computer, for the tests: it answers like the real service, with answers written by hand."""
import copy
import json
import re
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DRAFT = {
    'sector': 'manufacturing', 'currency': 'USD',
    'sales': {'v': 42000, 'unit': 'month', 'quote': 'We sell about US$42,000 a month'},
    'customers': [{'name': 'Harbour Press', 'amount': {'v': 50, 'unit': 'percent', 'quote': 'half of it to Harbour Press'}, 'pays_in': {'v': 60, 'unit': 'days', 'quote': 'who pays after 60 days'}}],
    'suppliers': [{'name': 'the paper mill', 'amount': {'v': 12000, 'unit': 'month', 'quote': 'The paper mill takes 12,000 a month'}}],
    'payroll': {'v': 15000, 'unit': 'month', 'quote': 'Wages are 15,000'}, 'rent': {'v': 3000, 'unit': 'month', 'quote': 'rent 3,000'},
    'cash': {'v': 21000, 'unit': 'money', 'quote': 'we have 21,000 in the bank'}, 'loans': [], 'channels': [], 'existing_protections': []}
WORDS = ('We are a small print shop. We sell about US$42,000 a month, half of it to Harbour Press, who pays after 60 days. The paper mill takes 12,000 a month. '
         'Wages are 15,000 and rent 3,000, and we have 21,000 in the bank.')


# the same shop told with contradictions: two rents, and customers that buy more than all the sales
TWO_RENTS = WORDS.replace('US$', '') + ' The rent is 4,500, I think. Marrow Books takes 70 percent of our sales. We are nine people.'
TWICE = copy.deepcopy(DRAFT)
TWICE['customers'].append({'name': 'Marrow Books', 'amount': {'v': 70, 'unit': 'percent', 'quote': 'Marrow Books takes 70 percent of our sales'}})
TWICE['conflicts'] = [{'field': 'rent', 'quotes': ['rent 3,000', 'The rent is 4,500']}]
del TWICE['currency']

# what a model proposes for the haulage example, in two rounds; the checks of ai/ let them through
PROPOSALS = [
    [{"story": "A late frost ruins the berries, so C2 buys fewer refrigerated loads and C1 pays late for the fruit that still arrives", "events": [{"type": "demand_fall", "target": "C2", "size": 0.8, "days": 200}, {"type": "customer_late", "target": "C1", "size": 60, "days": 300}], "later": 30, "month": None, "why": "Growers lose a whole season to one cold night"},
     {"story": "The food inspector finds a warm trailer, so a claim arrives for the spoiled load and C1 buys less while the trucks are checked", "events": [{"type": "lawsuit", "target": None, "size": 25, "days": 1}, {"type": "demand_fall", "target": "C1", "size": 0.6, "days": 200}], "later": 15, "month": None, "why": "Supermarkets stop a carrier after one broken cold chain"},
     {"story": "A recall of refrigeration units leaves S2 without spare parts, so S2 cannot deliver and C1 buys less of the chilled transport", "events": [{"type": "supplier_fails", "target": "S2", "size": 1, "days": 45}, {"type": "demand_fall", "target": "C1", "size": 0.5, "days": 200}], "later": 10, "month": None, "why": "One maker sells the cooling units of most trailers"}],
    [{"story": "The bridge to the depot closes for repairs, so the trucks cannot leave the yard and C2 buys less of the refrigerated transport", "events": [{"type": "premises_stop", "target": None, "size": 1, "days": 60}, {"type": "demand_fall", "target": "C2", "size": 0.5, "days": 90}], "later": 20, "month": None, "why": "A single road reaches the yard"}]]


# one cause for two blows of the haulage example, as a model would write it: one that leaves it without cash, two that it gets through, and one that the checks refuse
def half(kind, target, days): return {'type': kind, 'target': target, 'size': 1, 'days': days}


def causes(asked):
    """Of the pairs of the question, by what they hit: their order is of the engine."""
    lines = [re.match(r'- (P\d+): (.*)', l) for l in asked.split('\n')]; pair = lambda *words: next(m[1] for m in lines if m and all(w in m[2] for w in words))
    return [{'pair': pair('leaves (C1)', 'leaves (C2)'), 'cause': 'The cold-chain certificate of the trucks is suspended after a new audit, so C1 and C2 stop ordering until it is renewed', 'events': [half('demand_fall', 'C1', 180), half('demand_fall', 'C2', 180)], 'later': 0, 'why': 'Large buyers of chilled food load only with a certified carrier', 'question': 'Do C1 and C2 both ask for that certificate?'},
            {'pair': pair('leaves (C2)', 'pays late (C1)'), 'cause': 'A frost ruins the fruit of the region, so C2 stops ordering and C1 pays late', 'events': [half('demand_fall', 'C2', 150), {**half('customer_late', 'C1', 365), 'size': 45}], 'later': 0, 'why': 'Both sell the same fruit', 'question': 'Do C1 and C2 sell the same fruit?'},
            {'pair': pair('leaves (C1)', 'gets dearer (S1)'), 'cause': 'The road to the port closes for 60 days, so S1 asks more and C1 leaves', 'events': [half('input_price', 'S1', 180), half('customer_lost', 'C1', 365)], 'later': 0, 'why': 'Both use that road', 'question': 'Do both use that road?'}]


def is_cause(system): return system.startswith('An engine has found pairs of blows')
def is_adversary(system): return system.startswith(('Find what could go wrong for one particular business', 'Turn ideas about one business'))


class Handler(BaseHTTPRequestHandler):
    seen, mode, draft = [], 'good', DRAFT

    def log_message(self, *args): pass

    def _head(self, code):
        self.send_response(code)
        for k, v in (('access-control-allow-origin', '*'), ('access-control-allow-headers', '*'), ('content-type', 'application/json')): self.send_header(k, v)
        self.end_headers()

    def do_OPTIONS(self): self._head(204)

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['content-length'])))
        Handler.seen.append(body)
        if Handler.mode == 'down': self._head(500); return
        if 'job' in body: self.hosted(body); return
        system, user = body['messages'][0]['content'], body['messages'][-1]['content']
        if Handler.mode == 'slow': time.sleep(40)
        if is_cause(system): text = json.dumps(causes(user))
        elif is_adversary(system): text = json.dumps(self.blows(system))
        else: text = json.dumps(Handler.draft)
        self._head(200)
        self.wfile.write(json.dumps({'choices': [{'message': {'content': text}}]}).encode())


    def hosted(self, body):
        """The function of api/, as the page sees it: the name of a job and its variables, and { text } or { error }."""
        if Handler.mode == 'slow': time.sleep(32)
        if Handler.mode == 'limit': self._head(429); self.wfile.write(json.dumps({'error': 'limit'}).encode()); return
        words = {'customer_lost': 'a large customer leaves', 'customer_late': 'a customer pays late', 'input_price': 'a purchase gets dearer'}
        asked = '\n'.join('- {}: {}'.format(p['id'], ' + '.join(f"{words.get(b['type'], b['type'])} ({b['target']})" for b in p['blows'])) for p in body['vars'].get('pairs', []))
        try: self._head(200); self.wfile.write(json.dumps({'text': json.dumps(causes(asked) if body['job'] == 'cause' else [])}).encode())
        except ConnectionError: pass                    # the page did not wait

    def blows(self, system):
        """First the ideas, then the events of the same ideas: two questions in each round. The second round has another idea, and after that the same ones come again."""
        asked = [b['messages'][0]['content'] for b in Handler.seen if is_adversary(b['messages'][0]['content'])]
        round_ = PROPOSALS[((len(asked) - 1) // 2) % len(PROPOSALS)]
        return round_ if system.startswith('Turn ideas about one business') else [p['story'] for p in round_]


def start(port=8139):
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server
