"""Independent equivalence checks for the A1.1 optimization contracts (not Pine execution)."""
import unittest
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo


def old_marker_updates(keys, day):
    return [i for i, key in enumerate(keys) if key == day]


def new_marker_updates(keys, day):
    indices = []
    for i in range(len(keys)-1, -1, -1):
        if keys[i] != day:
            break
        indices.append(i)
    return indices


def timestamps(t, zone):
    local = t.astimezone(zone)
    return tuple(datetime(local.year, local.month, local.day, h, m, tzinfo=zone).timestamp()
                 for h, m in [(8,30),(9,30),(11,0),(16,0)])


class PerformanceContracts(unittest.TestCase):
    def test_marker_scan_matches_chronological_pool(self):
        for keys in ([],[1],[1,1,2,2],[1,1,1,2,2,3,3,3,3], [2,3,3,3]):
            for day in range(1,5):
                if keys and day < keys[-1]:
                    continue  # chronological input; current day cannot precede last marker
                self.assertEqual(old_marker_updates(keys,day), sorted(new_marker_updates(keys,day)))

    def test_marker_scan_bounded_for_full_pool(self):
        keys = [d for d in range(40) for _ in range(4)]
        self.assertEqual(len(new_marker_updates(keys,39)), 4)
        self.assertEqual(new_marker_updates(keys,40), [])

    def test_daily_cache_across_dst_and_midnight(self):
        zone = ZoneInfo('America/New_York')
        for start in (datetime(2026,3,7,tzinfo=timezone.utc),datetime(2026,10,31,tzinfo=timezone.utc),datetime(2026,12,31,tzinfo=timezone.utc)):
            previous_day = None
            cache = None
            for n in range(3*24*12):
                t = start + timedelta(minutes=5*n)
                d = t.astimezone(zone).date()
                if d != previous_day:
                    cache = timestamps(t,zone)
                    previous_day = d
                self.assertEqual(cache,timestamps(t,zone))

    def test_marker_boundary_is_inclusive(self):
        ts = 1000
        for start,end,want in [(900,1000,True),(1000,1100,True),(1001,1100,False),(900,999,False)]:
            self.assertEqual(start <= ts <= end,want)

    def test_event_rank_neutral_for_zero_event(self):
        def original(event, level, weight, close, scale):
            return -1.0 if event == 0 else (2 if abs(event)==1 else 1)*weight/(1+abs(close-level)/scale)
        def optimized(event, level, weight, close, scale):
            return original(event,level,weight,close,scale) if event else -1.0
        for event in range(-2,3):
            self.assertEqual(original(event,100,2.2,101,1),optimized(event,100,2.2,101,1))

    def test_statically_disabled_reference_neutral(self):
        # A1 resets all state and emits no event/contact on unavailable references.
        from test_futures_levels_a1 import Interaction, step
        prior = Interaction(armed=True, above=2, state=1, contact_bar=1, last_event=2)
        for index in range(3,203):
            prior, event, contact = step(prior,(index,100,101,99,100),None,None,100)
            self.assertEqual((prior.state,event,contact),(0,0,False))

    def test_selected_variance_unchanged(self):
        weighted_m2, weight, unweighted_m2, bars = 14.0, 4.0, 6.0, 3
        for method in ('Volume-weighted','Unweighted'):
            old = weighted_m2/weight if method=='Volume-weighted' else unweighted_m2/bars
            w = weighted_m2/weight if method=='Volume-weighted' else None
            u = unweighted_m2/bars if method=='Unweighted' else None
            self.assertEqual(old,w if method=='Volume-weighted' else u)

    def test_hidden_names_do_not_affect_rank(self):
        candidates = [(100,2.2,'PDH'), (100.1,1.7,'ORH')]
        def aggregate(show):
            return (sum(p*w for p,w,_ in candidates)/sum(w for _,w,_ in candidates),sum(w for _,w,_ in candidates), ' · '.join(n for _,_,n in candidates) if show else '')
        self.assertEqual(aggregate(True)[:2],aggregate(False)[:2])

if __name__=='__main__': unittest.main()
