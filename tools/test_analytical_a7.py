# SPDX-License-Identifier: MPL-2.0
"""Independent reference checks for A7 Pine optimizations (not a Pine runtime)."""
import math
import random
import unittest


def objective(direction, entry, refs):
    best = None
    for ref in refs:
        if ref is not None:
            distance = direction * (ref - entry)
            if distance > 0 and (best is None or distance < best):
                best = distance
    return best


def timing(start, previous_end, t, end, session_end, step):
    return (t == previous_end and step > 0 and end is not None
            and end - t == step and (t - start) % step == 0 and end <= session_end)


class A7ReferenceTests(unittest.TestCase):
    def test_directional_objective_scalar_equivalence(self):
        rng = random.Random(7)
        for _ in range(1000):
            refs = [rng.choice([None, rng.randrange(80, 121)]) for _ in range(9)]
            for d in [-1, 1]:
                expected = min((abs(x-100) for x in refs if x is not None and d*(x-100)>0), default=None)
                self.assertEqual(objective(d, 100, refs), expected)

    def test_no_objective(self):
        self.assertIsNone(objective(1, 100, [None, 99, 100]))

    def test_prefix_cross_equivalence(self):
        rng = random.Random(19)
        for length in [1, 15, 78, 390]:
            data = [rng.randrange(2) for _ in range(length)]
            prefix = [0]
            for x in data:
                prefix.append(prefix[-1] + x)
            for window in [1, 5, 20, 100]:
                for i in range(length):
                    self.assertEqual(prefix[i+1]-prefix[max(0,i+1-window)], sum(data[max(0,i+1-window):i+1]))

    def test_nominal_capacity(self):
        for minutes in range(1, 61):
            cap = min(500, math.ceil(390/minutes))
            for duration in [210, 390]:
                if duration % minutes == 0:
                    self.assertGreaterEqual(cap, duration//minutes)
        self.assertEqual(math.ceil(390/5), 78)

    def test_pivot_prefix_pruning(self):
        rng = random.Random(29)
        for _ in range(100):
            records = sorted(rng.randrange(1000) for _ in range(100))
            expected = [x for x in records if 1000-x<=150]
            while records and 1000-records[0]>150:
                records.pop(0)
            self.assertEqual(records, expected)

    def test_weighted_moment_selected_path(self):
        values = [100000000.01,100000000.02,100000000.05,100000000.1]
        weights = [2,0,3,5]
        total = mean = m2 = 0.0
        for x,w in zip(values,weights):
            if w:
                new_total=total+w
                delta=x-mean
                new_mean=mean+delta*w/new_total
                m2+=w*delta*(x-new_mean)
                total,mean=new_total,new_mean
        batch_mean=sum(x*w for x,w in zip(values,weights))/sum(weights)
        batch_var=sum(w*(x-batch_mean)**2 for x,w in zip(values,weights))/sum(weights)
        self.assertAlmostEqual(mean,batch_mean,places=6)
        self.assertAlmostEqual(m2/total,batch_var,places=8)

    def test_footprint_valid_and_invalid_timing(self):
        self.assertTrue(timing(0,300,300,600,900,300))
        self.assertFalse(timing(0,300,300,500,900,300))
        self.assertFalse(timing(0,350,350,650,900,300))
        self.assertFalse(timing(0,300,600,900,900,300))
        self.assertFalse(timing(0,300,300,None,900,300))
        self.assertFalse(timing(0,600,600,900,800,300))

    def test_invalid_ohlc_rejected(self):
        valid=lambda o,h,l,c: h>=max(o,c) and l<=min(o,c)
        self.assertTrue(valid(100,103,99,101))
        self.assertFalse(valid(100,99,98,101))
        self.assertFalse(valid(100,103,102,101))


if __name__ == '__main__':
    unittest.main()
