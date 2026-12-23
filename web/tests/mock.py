"""A pretend model on this computer, for the tests: it answers like the real service, with answers written by hand."""
import copy
import json
import threading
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
        system, user = body['messages'][0]['content'], body['messages'][-1]['content']
        if 'bad events that this particular business' in system: text = json.dumps(self.blows(user))
        elif 'letter' in user or 'summary' in user: text = Handler.letter
        else: text = json.dumps(Handler.draft)
        self._head(200)
        self.wfile.write(json.dumps({'choices': [{'message': {'content': text}}]}).encode())

    letter = 'Hello. Here is the summary: {{S1}} years.'

    def blows(self, user):
        k = sum('bad events that this particular' in b['messages'][0]['content'] for b in Handler.seen)
        like = {'customer_lost': 'customer_loss', 'customer_late': 'late_payment', 'premises_stop': 'premises_stop', 'demand_fall': 'sales_fall', 'lawsuit': 'lawsuit'}
        make = lambda story, type_, target, size, days: {'story': story, 'type': type_, 'target': target, 'size': size, 'duration_days': days, 'like': like[type_], 'why_plausible': 'It happens in this trade'}
        rounds = [
            [make('The supermarket rebuilds its central warehouse and holds every invoice for {{DURATION}}', 'customer_late', 'The supermarket', 70, 300), make('The bridge on the road to the depot closes for {{DURATION}}', 'premises_stop', None, 5, 60)],
            [make('A wet spring ruins the fruit harvest and orders fall {{SIZE}} for {{DURATION}}', 'demand_fall', None, .4, 240), make('A load arrives warm and the customer claims {{SIZE}}', 'lawsuit', None, 40, 1)],
            [make('A new low emission zone keeps half the trucks out for {{DURATION}}', 'premises_stop', None, 12, 90)], [make('A driver strike leaves the trucks parked for {{DURATION}}', 'premises_stop', None, 8, 30)]]
        return rounds[min(k, 4) - 1]


def start(port=8139):
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server
