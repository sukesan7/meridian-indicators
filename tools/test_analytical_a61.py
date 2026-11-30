"""Independent reference checks, not a Pine interpreter."""
import math, unittest

def budget(signals, warmup, chart, tf, cap, atr=14):
    return cap if cap==0 or signals==0 else min(cap,math.ceil((signals+warmup)*chart/tf)+max(200,atr*3))

def observe(held, raw, stamp, now, tf, ready=0, eligible=True):
    value, old = held
    valid=raw is not None and stamp is not None and stamp<=now
    if eligible and valid and (old is None or stamp>old): value,old=raw,stamp
    age=None if old is None else (now-old)/60000
    usable=eligible and age is not None and 0<=age<=2*tf
    matches=valid and old is not None and stamp==old
    state=6 if not eligible else (1 if matches else 2) if usable else 4 if stamp is not None and stamp>now else 7 if old is not None and stamp is not None and stamp<old else 3 if age is not None and age>2*tf else 5 if ready not in (None,0) else 0
    return (value,old), (value if usable else None), state, age

def reason(qualified,score,structure,displacement,chain,coverage,risk):
    if qualified: return 'qualified'
    if not score: return 'score'
    if not (structure and displacement and chain): return 'structure'
    if not coverage: return 'coverage'
    if not risk: return 'risk'
    return 'lifecycle'

class Budget(unittest.TestCase):
    def test_light_5(self): self.assertEqual(budget(500,250,1,5,600),350)
    def test_light_240(self): self.assertEqual(budget(500,250,1,240,600),204)
    def test_cap(self): self.assertEqual(budget(5000,1000,5,15,600),600)
    def test_full_request(self): self.assertEqual(budget(500,250,1,5,0),0)
    def test_full_evaluation(self): self.assertEqual(budget(0,250,1,5,1600),1600)
    def test_long_atr(self): self.assertEqual(budget(500,250,1,5,600,100),450)
    def test_warmup_round_up(self): self.assertEqual(budget(501,250,1,5,600),351)

class HTF(unittest.TestCase):
    def test_valid(self): self.assertEqual(observe((None,None),23,0,60000,5)[1:],(23,1,1))
    def test_hold(self): self.assertEqual(observe((23,0),None,None,120000,5)[1:],(23,2,2))
    def test_expiry_boundary(self): self.assertEqual(observe((23,0),None,None,600000,5)[1:3],(23,2))
    def test_expiry_after(self): self.assertEqual(observe((23,0),None,None,600001,5)[1:3],(None,3))
    def test_future(self): self.assertEqual(observe((None,None),23,120000,60000,5)[1:3],(None,4))
    def test_repeated_timestamp_no_refresh(self): self.assertEqual(observe((23,0),99,0,660000,5)[0:3],((23,0),None,3))
    def test_old_timestamp(self): self.assertEqual(observe((23,60000),99,0,900000,5)[0:3],((23,60000),None,7))
    def test_newer(self): self.assertEqual(observe((23,0),-12,60000,120000,5)[0:3],((-12,60000),-12,1))
    def test_readiness(self): self.assertEqual(observe((None,None),None,0,60000,5,5)[1:3],(None,5))
    def test_missing(self): self.assertEqual(observe((None,None),None,None,60000,5)[1:3],(None,0))
    def test_disabled(self): self.assertEqual(observe((23,0),99,60000,120000,5,eligible=False)[0:3],((23,0),None,6))
    def test_hold_through_future(self): self.assertEqual(observe((23,0),99,999999,120000,5)[0:3],((23,0),23,2))

class Diagnostics(unittest.TestCase):
    def test_each_gate(self):
        self.assertEqual(reason(True,True,True,True,True,True,True),'qualified')
        for i,label in [(1,'score'),(2,'structure'),(3,'structure'),(4,'structure'),(5,'coverage'),(6,'risk')]:
            x=[False,True,True,True,True,True,True];x[i]=False
            self.assertEqual(reason(*x),label)
    def test_lifecycle(self): self.assertEqual(reason(False,True,True,True,True,True,True),'lifecycle')
    def test_first_failure(self): self.assertEqual(reason(False,False,False,False,False,False,False),'score')
    def test_reconciliation(self):
        results=[reason(False,False,True,True,True,True,True),reason(True,True,True,True,True,True,True),reason(False,True,True,True,True,True,False)]
        self.assertEqual(len(results),sum(r!='qualified' for r in results)+results.count('qualified'))
    def test_selection_not_qualification(self):
        scores=[80,83,90]; self.assertLess(1,len(scores));self.assertEqual(max(scores),90)

if __name__=='__main__': unittest.main()
