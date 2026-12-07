import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('fetch_quotes', Path(__file__).resolve().parents[1] / 'scripts/fetch_quotes.py')
quotes = importlib.util.module_from_spec(spec)
spec.loader.exec_module(quotes)


class QuoteTests(unittest.TestCase):
    def test_supply_and_measurement_time_have_independent_provenance(self):
        snapshot = {'generated_at': '2026-10-31T01:00:00Z', 'markets': [
            {'id': 'pepecoin-network', 'current_price': .01, 'total_supply': 100, 'market_cap': 1,
             'last_updated': '2026-10-31T00:55:00Z'}]}
        network = {'columns': ['supply_pep', 'time'], 'rows': [[110, 1793354919]]}
        saved = quotes.saved_price(snapshot, network)
        self.assertEqual(saved['supply'], 110)
        self.assertEqual(saved['market_cap'], 1.1)
        self.assertEqual(saved['reported_market_cap'], 1)
        self.assertEqual(saved['updated_at'], '2026-10-31T00:55:00Z')

    def test_partial_provider_failure_keeps_previous_files_and_times(self):
        with tempfile.TemporaryDirectory() as folder:
            docs = Path(folder); (docs / 'data').mkdir()
            previous = '{"generated_at":"2026-10-30T01:00:00Z"}\n'
            file = docs / 'data/market-prices.json'; file.write_text(previous)
            with patch.object(quotes, 'DOCS', docs), patch.object(quotes, 'get', side_effect=[None, []]):
                self.assertEqual(quotes.main(), 0)
            self.assertEqual(file.read_text(), previous)

    def test_market_details_group_exchanges_and_keep_old_list_on_failure(self):
        pep = {'current_price': .0001, 'high_24h': .00011, 'low_24h': .00009, 'total_volume': 50000, 'market_cap_rank': 1500,
               'price_change_percentage_7d_in_currency': -3.5, 'price_change_percentage_24h': 2.0}
        price = {'updated_at': '2026-12-07T00:00:00Z', 'supply': 1e11, 'supply_time': '2026-12-06T00:00:00Z'}
        tickers = {'tickers': [
            {'market': {'name': 'MEXC'}, 'converted_volume': {'usd': 30000}},
            {'market': {'name': 'MEXC'}, 'converted_volume': {'usd': 10000}},
            {'market': {'name': 'CoinEx'}, 'converted_volume': {'usd': 10000}},
            {'market': {'name': 'Ghost'}, 'converted_volume': {'usd': 99999}, 'is_anomaly': True}]}
        out = quotes.pep_market(pep, price, {}, tickers)
        self.assertEqual([r['name'] for r in out['exchanges']], ['MEXC', 'CoinEx'])
        self.assertEqual(out['exchanges'][0]['share'], 80.0)
        self.assertEqual(out['change']['7d'], -3.5)
        self.assertEqual(out['change']['24h'], 2.0)   # falls back to the plain 24h field
        kept = quotes.pep_market(pep, price, out, None)
        self.assertEqual(kept['exchanges'], out['exchanges'])
        self.assertEqual(kept['exchanges_time'], out['exchanges_time'])


if __name__ == '__main__':
    unittest.main()
