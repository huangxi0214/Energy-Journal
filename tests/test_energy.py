"""Regression tests for the public reader and its six priority topics."""
import json
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import parse_qs, urlparse

from jalert.fetch import fetch_crossref
from jalert.score import Scorer

ROOT = Path(__file__).resolve().parents[1]


class EnergyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cfg = json.loads((ROOT / 'config.json').read_text(encoding='utf-8'))
        cls.scorer = Scorer(cls.cfg['keywords'], cls.cfg['exclude_terms'], [])

    def topics(self, title, abstract=''):
        item = SimpleNamespace(title=title, abstract=abstract, doi='')
        return self.scorer.score(item).labels

    def test_priority_topics(self):
        self.assertEqual([k['label'] for k in self.cfg['keywords'] if k.get('focus')],
                         ['电力系统', '风电与光伏', '极端天气', '数据中心用电', '可再生能源制氢', '电解水制氢'])

    def test_hydrogen_pathways(self):
        labels = self.topics('Green hydrogen production by PEM water electrolysis')
        self.assertIn('可再生能源制氢', labels)
        self.assertIn('电解水制氢', labels)
        self.assertNotIn('可再生能源制氢', self.topics('Water electrolysis with coal power'))
        self.assertNotIn('电解水制氢', self.topics('CO₂ electrolysis for carbon monoxide'))
        self.assertIn('电解水制氢', self.topics('离网电解水制氢的容量规划'))

    def test_data_centres_need_energy_context(self):
        self.assertNotIn('数据中心用电', self.topics('Database indexing in data centres'))
        self.assertIn('数据中心用电', self.topics('Data-centre electricity demand'))

    def test_weather_and_supply(self):
        labels = self.topics('Power grids during extreme weather', 'Wind power and solar PV')
        self.assertTrue({'电力系统', '极端天气', '风电与光伏'} <= set(labels))

    def test_crossref_cursor_filters(self):
        response = (200, b'{"message":{"items":[]}}')
        with patch('jalert.fetch.http_request', return_value=response) as mock:
            fetch_crossref({'name':'Journal', 'issn':'1234-5678'}, '2026-02-01', 20, None)
        params = parse_qs(urlparse(mock.call_args.args[0]).query)
        self.assertIn('from-created-date:2026-02-01', params['filter'][0])
        self.assertEqual(params['cursor'], ['*'])
        self.assertNotIn('sort', params)
