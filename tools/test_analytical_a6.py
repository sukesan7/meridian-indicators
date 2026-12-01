"""Independent A6 reference checks, not a Pine runtime or a profitability backtest."""
import unittest
from dataclasses import dataclass

@dataclass
class Bar:
    t: int
    end: int
    o: float
    h: float
    l: float
    c: float

@dataclass
class Model:
    direction: int=1
    entry: float=100
    stop: float=99
    target: float=102
    previous_end: int=0
    deadline: int=3
    mfe: float=0
    mae: float=0
    state: str='active'
    net: float|None=None
    ambiguous: bool=False
    def update(self,b,cost=0):
        if self.state!='active': return
        r=abs(self.entry-self.stop)
        if b.t!=self.previous_end or b.end>self.deadline or r<=0:
            self.state='censored'; return
        long=self.direction==1
        open_stop=b.o<=self.stop if long else b.o>=self.stop
        open_target=b.o>=self.target if long else b.o<=self.target
        stop=b.l<=self.stop if long else b.h>=self.stop
        target=b.h>=self.target if long else b.l<=self.target
        exit=None
        if open_stop or (stop and not open_target):
            self.state='stop';exit=b.o if open_stop else self.stop
            self.ambiguous=stop and target and not open_stop
        elif target or open_target:
            self.state='target';exit=self.target
        else:
            self.mfe=max(self.mfe,(b.h-self.entry if long else self.entry-b.l)/r)
            self.mae=max(self.mae,(self.entry-b.l if long else b.h-self.entry)/r)
            if b.end==self.deadline: self.state='expiry';exit=b.c
        if exit is not None:
            gross=self.direction*(exit-self.entry)/r
            self.net=gross-cost/r
            self.mfe=max(self.mfe,gross);self.mae=max(self.mae,-gross)
        self.previous_end=b.end

def hold(old,raw,stamp,now,minutes):
    if raw is not None and stamp is not None and stamp<=now and (old is None or stamp>old[1]): old=(raw,stamp)
    return old, old[0] if old and 0<=now-old[1]<=2*minutes else None

def source_event(last,stamp,now,tf):
    return stamp is not None and 0<=now-stamp<=tf and (last is None or stamp>last)

def strict_chain(sweep,structure,displacement): return sweep<structure<displacement

def bucket(score): return 4 if score>=90 else 3 if score>=80 else 2 if score>=70 else 1 if score>=60 else 0

def qualify_or(bars,start,end):
    cursor=start
    for t,c in bars:
        if t!=cursor or c>end: return False
        cursor=c
    return cursor==end

class TestOutcomes(unittest.TestCase):
    def test_long_target(self):
        m=Model();m.update(Bar(0,1,100,103,99.5,102));self.assertEqual((m.state,m.net),('target',2))
    def test_short_target(self):
        m=Model(-1,100,101,98);m.update(Bar(0,1,100,100.5,97,98));self.assertEqual((m.state,m.net),('target',2))
    def test_dual_hit_stop_first(self):
        m=Model();m.update(Bar(0,1,100,103,98,101));self.assertEqual(m.net,-1);self.assertTrue(m.ambiguous)
    def test_short_dual_hit(self):
        m=Model(-1,100,101,98);m.update(Bar(0,1,100,102,97,99));self.assertEqual(m.net,-1);self.assertTrue(m.ambiguous)
    def test_open_stop_gap(self):
        m=Model();m.update(Bar(0,1,98,103,97,100));self.assertEqual(m.net,-2);self.assertFalse(m.ambiguous)
    def test_short_gap_stop(self):
        m=Model(-1,100,101,98);m.update(Bar(0,1,103,104,97,100));self.assertEqual(m.net,-3)
    def test_open_target_precedes_stop(self):
        m=Model();m.update(Bar(0,1,103,104,98,100));self.assertEqual(m.net,2)
    def test_missing_bar_censored(self):
        m=Model();m.update(Bar(1,2,100,103,98,100));self.assertEqual(m.state,'censored');self.assertIsNone(m.net)
    def test_after_deadline_censored(self):
        m=Model(deadline=1);m.update(Bar(0,2,100,103,98,100));self.assertEqual(m.state,'censored')
    def test_expiry_mark_not_milestone(self):
        m=Model(deadline=1);m.update(Bar(0,1,100,101.5,99.5,99.8));self.assertEqual(m.state,'expiry');self.assertAlmostEqual(m.net,-0.2)
    def test_cost(self):
        m=Model();m.update(Bar(0,1,100,103,99.5,102),.25);self.assertEqual(m.net,1.75)
    def test_excursion_terminal_not_full_bar(self):
        m=Model();m.update(Bar(0,1,100,101.25,99.5,100.5));m.update(Bar(1,2,100.5,103,98,101));self.assertEqual(m.mfe,1.25);self.assertEqual(m.mae,1)
    def test_no_double_resolution(self):
        m=Model();m.update(Bar(0,1,100,103,99.5,102));m.update(Bar(1,2,98,100,97,99));self.assertEqual(m.net,2)
    def test_deadline_alignment(self):
        self.assertEqual((31//5)*5,30)

class TestEvidence(unittest.TestCase):
    def test_valid_hold(self): self.assertEqual(hold(None,30,10,11,5),((30,10),30))
    def test_old_payload_rejected(self): self.assertEqual(hold((30,10),99,9,12,5),((30,10),30))
    def test_future_payload_rejected(self): self.assertEqual(hold(None,30,12,11,5),(None,None))
    def test_same_timestamp_cannot_refresh(self): self.assertEqual(hold((30,10),99,10,21,5),((30,10),None))
    def test_retained_across_gap(self): self.assertEqual(hold((30,10),None,None,20,5),((30,10),30))
    def test_expired(self): self.assertIsNone(hold((30,10),None,None,21,5)[1])
    def test_source_event_fresh(self): self.assertTrue(source_event(None,10,11,5))
    def test_source_event_duplicate(self): self.assertFalse(source_event(10,10,11,5))
    def test_source_event_old(self): self.assertFalse(source_event(None,10,16,5))
    def test_source_event_future(self): self.assertFalse(source_event(None,12,11,5))
    def test_ordered_chain(self): self.assertTrue(strict_chain(1,2,3));self.assertFalse(strict_chain(1,1,3));self.assertFalse(strict_chain(1,3,2))
    def test_score_bucket_boundaries(self): self.assertEqual([bucket(x) for x in (0,59,60,69,70,79,80,89,90,100)],[0,0,1,1,2,2,3,3,4,4])
    def test_or_complete(self): self.assertTrue(qualify_or([(0,5),(5,10),(10,15)],0,15))
    def test_or_missing_open(self): self.assertFalse(qualify_or([(5,10),(10,15)],0,15))
    def test_or_missing_middle(self): self.assertFalse(qualify_or([(0,5),(10,15)],0,15))
    def test_or_partial_last(self): self.assertFalse(qualify_or([(0,5),(5,10),(10,16)],0,15))
    def test_weight_coverage(self): self.assertAlmostEqual(35/90,.3888888888888889)
    def test_request_tuple_budget(self): self.assertLessEqual(5*22+4+3,127)

if __name__=='__main__': unittest.main()
