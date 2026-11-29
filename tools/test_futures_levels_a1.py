"""Independent specification tests for A1 formulas; not a Pine runtime test."""
import math
import unittest
from collections import defaultdict
from dataclasses import dataclass


def observed_range(bars, start, end):
    """Rows: (start, end, high, low); only wholly contained, contiguous bars."""
    rows = [b for b in bars if b[0] >= start and b[1] <= end]
    if not rows or rows[0][0] != start or rows[-1][1] != end:
        return None
    if any(b[0] >= b[1] or b[2] < b[3] for b in rows):
        return None
    if any(a[1] != b[0] for a,b in zip(rows, rows[1:])):
        return None
    return max(b[2] for b in rows), min(b[3] for b in rows)


def weighted_step(state, price, volume):
    if state is None or price is None or volume is None or volume < 0:
        return None
    w, mean, m2 = state
    if volume == 0:
        return state
    total = w + volume
    delta = price-mean if w else 0.0
    new = mean + volume * delta / total if w else price
    return total, new, m2 + volume*delta*(price-new)


def clusters(rows, tolerance, min_count=2, min_families=2):
    groups=[]
    for price,weight,family in sorted(rows):
        if not groups or price-groups[-1][0][0] > tolerance:
            groups.append([])
        groups[-1].append((price,weight,family))
    result=[]
    for group in groups:
        families=defaultdict(list)
        for p,w,f in group: families[f].append((p,w))
        if len(group)<min_count or len(families)<min_families: continue
        caps=[max(w for p,w in items) for items in families.values()]
        centers=[sum(p*w for p,w in items)/sum(w for p,w in items) for items in families.values()]
        center=sum(c*w for c,w in zip(centers,caps))/sum(caps)
        result.append((group[0][0],group[-1][0],center,sum(caps)+len(caps)*.25,len(group)))
    return sorted(result,key=lambda r:-r[3])


@dataclass(frozen=True)
class Interaction:
    armed: bool=False
    above: int=0
    below: int=0
    contact_bar: int=-1
    state: int=0
    last_event: int=-1000000


def step(prev, bar, level, prior_level, prior_close, *, reset=False, confirmed=True, n=2, expiry=12, tol=.25, buffer=.25, wick=.2, cooldown=3):
    """Reference logic for a single fixed/identity-stable level."""
    idx,o,h,l,c=bar
    if reset or level is None or prior_level is None: return Interaction(),0,False
    if not confirmed: return prev,0,False
    armed=prev.armed and idx-prev.contact_bar<=expiry
    above=prev.above if armed else 0
    below=prev.below if armed else 0
    touched=l<=level+tol and h>=level-tol
    contact=touched and not armed
    contact_bar=idx if contact else prev.contact_bar
    armed=armed or contact
    event=0
    if armed:
        above=above+1 if c>level+buffer else 0
        below=below+1 if c<level-buffer else 0
        bull=touched and prior_close>prior_level and c>level+buffer and min(o,c)-l>=wick
        bear=touched and prior_close<prior_level and c<level-buffer and h-max(o,c)>=wick
        event=1 if above>=n else -1 if below>=n else 2 if bull else -2 if bear else 0
        if abs(event)==2 and idx-prev.last_event<=cooldown: event=0
        if event: armed=False;above=below=0
    return Interaction(armed,above,below,contact_bar,event or prev.state,idx if event else prev.last_event),event,contact


class Ranges(unittest.TestCase):
    def test_complete(self):
        self.assertEqual(observed_range([(0,5,101,99),(5,10,104,100),(10,15,102,98)],0,15),(104,98))
    def test_missing_first(self):
        self.assertIsNone(observed_range([(5,10,101,99),(10,15,102,99)],0,15))
    def test_missing_middle(self):
        self.assertIsNone(observed_range([(0,5,101,99),(10,15,102,99)],0,15))
    def test_straddling(self):
        self.assertIsNone(observed_range([(0,10,101,99),(10,20,110,95)],0,15))
    def test_partial_early_close(self):
        self.assertIsNone(observed_range([(0,5,101,99),(5,10,102,98)],0,15))
    def test_duplicate(self):
        self.assertIsNone(observed_range([(0,5,101,99),(0,5,101,99),(5,10,102,98)],0,10))


class Vwap(unittest.TestCase):
    def test_weighted_mean_variance(self):
        s=(0,0,0)
        for x,w in [(100,1),(102,3),(104,2)]: s=weighted_step(s,x,w)
        exact= sum(x*w for x,w in [(100,1),(102,3),(104,2)])/6
        self.assertAlmostEqual(s[1],exact)
        self.assertAlmostEqual(s[2]/s[0],sum(w*(x-exact)**2 for x,w in [(100,1),(102,3),(104,2)])/6)
    def test_high_price_small_variance(self):
        s=weighted_step(weighted_step((0,0,0),1e9,1),1e9+.25,1)
        self.assertAlmostEqual(s[2]/s[0],.015625)
    def test_missing_volume_invalidates(self):
        self.assertIsNone(weighted_step((1,100,0),102,None))
        self.assertIsNone(weighted_step(None,102,3))
    def test_zero_weight(self):
        self.assertEqual(weighted_step((2,100,0),999,0),(2,100,0))
    def test_negative_volume(self):
        self.assertIsNone(weighted_step((1,100,0),102,-1))
    def test_revised_current_bar(self):
        prior=weighted_step((0,0,0),100,2)
        _=weighted_step(prior,102,1)
        revised=weighted_step(prior,104,3)
        self.assertEqual(revised,weighted_step(weighted_step((0,0,0),100,2),104,3))


class Clusters(unittest.TestCase):
    def test_cap_and_center(self):
        r=clusters([(100,2.2,0),(100,2.4,0),(101,1.9,1)],2)[0]
        self.assertAlmostEqual(r[3],2.4+1.9+.5)
        self.assertAlmostEqual(r[2],(100*2.4+101*1.9)/4.3)
    def test_same_family_not_qualified(self):
        self.assertEqual(clusters([(100,1.7,1),(100.1,1.9,1),(100.2,.75,1)],1),[])
    def test_duplicates_do_not_increase_score(self):
        self.assertEqual(clusters([(100,2.4,0),(101,1.9,1)],2)[0][3],clusters([(100,2.4,0),(100,2.4,0),(101,1.9,1)],2)[0][3])
    def test_no_chain(self):
        self.assertTrue(all(r[1]-r[0]<=1 for r in clusters([(100,1,0),(100.9,1,1),(101.8,1,2)],1)))
    def test_single_family_option(self):
        self.assertEqual(len(clusters([(100,1,0),(101,1,0)],1,min_families=1)),1)


class Interactions(unittest.TestCase):
    def test_distant_does_not_accept(self):
        s=Interaction()
        for i in range(1,5):
            s,e,c=step(s,(i,104,105,103,104),100,100,104)
            self.assertEqual(e,0); self.assertFalse(c)
    def test_touch_then_acceptance(self):
        s,e,c=step(Interaction(),(1,99.8,101,99.7,100.8),100,100,99)
        self.assertTrue(c); self.assertEqual(e,0)
        s,e,c=step(s,(2,100.8,102,100.7,101.5),100,100,100.8)
        self.assertEqual(e,1); self.assertFalse(s.armed)
    def test_bearish_rejection(self):
        s,e,c=step(Interaction(),(1,99,100.1,98.5,99),100,100,99)
        self.assertEqual(e,-2); self.assertTrue(c)
    def test_source_reset(self):
        s,e,c=step(Interaction(True,1,0,0,0),(1,100,102,99,101),100,100,99,reset=True)
        self.assertEqual(s,Interaction());self.assertEqual(e,0)
    def test_unconfirmed_not_committed(self):
        prior=Interaction(True,1,0,0,0)
        s,e,c=step(prior,(1,100,102,99,101),100,100,99,confirmed=False)
        self.assertEqual(s,prior); self.assertEqual(e,0)
    def test_expired_contact(self):
        s,e,c=step(Interaction(True,1,0,0,0),(20,104,105,103,104),100,100,104)
        self.assertFalse(s.armed);self.assertEqual(e,0)
    def test_gap_is_not_touch(self):
        _,e,c=step(Interaction(),(1,104,105,103,104),100,100,99)
        self.assertFalse(c);self.assertEqual(e,0)
    def test_moving_reference_uses_prior_price(self):
        _,e,c=step(Interaction(),(1,99,100,98,99),100,98,99)
        self.assertNotEqual(e,-2)


if __name__=='__main__': unittest.main()
