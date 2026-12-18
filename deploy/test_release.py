import shutil
import subprocess
import unittest
from pathlib import Path
from unittest.mock import patch

import receive


class ReleaseTests(unittest.TestCase):
    def test_reject_data_loss(self):
        residents = [{'name': 'a', 'city': {'id': 1}}]
        growth = [{'level': 2, 'progress': 3, 'experience': 42}]
        before = dict(total=1, records=residents, growth=growth)
        for records in [[], [{'name': 'b'}], [{'name': 'a', 'city': {'id': 2}}]]:
            with self.assertRaises(RuntimeError):
                receive.verify(before, dict(total=len(records), records=records, growth=growth))
        for field in growth[0]:
            reduced = dict(growth[0])
            reduced[field] -= 1
            with self.assertRaises(RuntimeError):
                receive.verify(before, dict(total=1, records=residents, growth=[reduced]))
        receive.verify(before, dict(total=2, records=residents + [{'name': 'b'}],
                                    growth=[dict(level=3, progress=0, experience=0)]))

    def test_profession_progress_survives_construction(self):
        before = dict(total=1, records=[{'name': 'a'}], growth=[
            dict(level=2, progress=39, experience=0, trades={'philosopher': 12})])
        after = dict(before, growth=[dict(level=3, progress=0, experience=0)])
        with self.assertRaises(RuntimeError):
            receive.verify(before, after)
        after['growth'][0]['trades'] = {'philosopher': 13}
        receive.verify(before, after)

    def test_legacy_round_trip(self):
        root = Path(__file__).resolve().parents[1]
        with patch.object(receive, 'NODE', shutil.which('node')):
            state = receive.simulate(root, dict(records=[], growth={}))
            key = subprocess.check_output([
                receive.NODE, '--input-type=module', '-e',
                "import {regions} from './src/world/regions.js'; console.log(regions[0].legacyAxis.toArray().join(','))"
            ], cwd=root, text=True).strip()
            data = dict(records=[{'name': 'first'}], growth={key: dict(level=5, progress=0, experience=300)})
            restored = receive.simulate(root, data)
            self.assertEqual(state['total'], 0)
            self.assertEqual(restored['members'][0], [key, ['first']])
            self.assertEqual(restored['growth'][0], data['growth'][key])


if __name__ == '__main__':
    unittest.main()
