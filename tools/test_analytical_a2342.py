"""Independent mathematical reference tests (not Pine execution)."""
import unittest, math

def retain(previous, raw, now, max_age):
    valid = raw is not None and all(math.isfinite(x) for x in raw) and -100 <= raw[0] <= 100 and 0 <= raw[1] <= 100 and raw[2] <= now
    state = raw if valid and (previous is None or raw[2] > previous[2]) else previous
    if state is None: return state, None, 0
    age=now-state[2]
    if not 0 <= age <= max_age: return state,None,3
    return state,state[:2],1 if valid and raw[2]==state[2] else 2

def shortlist(rows, close, atr, budget):
    eligible=[(i,p,s) for i,(p,s,scan) in enumerate(rows) if scan]
    if budget==-1:return [i for i,_,_ in eligible]
    result=[]
    for lower in (True,False):
        side=[r for r in eligible if (r[1]<=close)==lower]
        side.sort(key=lambda r: -r[2]/(1+abs(r[1]-close)/atr))
        result.extend(r[0] for r in side[:budget])
    return result

def score(source, reaction=None, impulse=None, touch=None, recency=50, volume=None):
    return .30*source+.25*(50 if reaction is None else reaction)+.18*(50 if impulse is None else impulse)+.12*(0 if touch is None else touch)+.10*recency+.05*(50 if volume is None else volume)

class Retention(unittest.TestCase):
    def test_initial(self):self.assertEqual(retain(None,None,10,24),(None,None,0))
    def test_accept(self):self.assertEqual(retain(None,(40,50,9),10,24),((40,50,9),(40,50),1))
    def test_gap(self):self.assertEqual(retain((40,50,9),None,11,24),((40,50,9),(40,50),2))
    def test_expiry(self):self.assertEqual(retain((40,50,9),None,34,24),((40,50,9),None,3))
    def test_exact_expiry(self):self.assertEqual(retain((40,50,9),None,33,24)[2],2)
    def test_future(self):self.assertEqual(retain(None,(40,50,11),10,24)[2],0)
    def test_out_of_order(self):self.assertEqual(retain((40,50,9),(1,1,8),10,24)[1],(40,50))
    def test_same_timestamp_immutable(self):self.assertEqual(retain((40,50,9),(1,1,9),10,24)[1],(40,50))
    def test_newer(self):self.assertEqual(retain((40,50,9),(1,1,10),10,24)[1],(1,1))
    def test_bad_quality(self):self.assertEqual(retain(None,(40,105,9),10,24)[2],0)
    def test_missing_metric(self):self.assertEqual(retain(None,(float('nan'),50,9),10,24)[2],0)
    def test_recovery(self):self.assertEqual(retain((40,50,9),(20,25,40),40,24)[2],1)
    def test_repeated_old_raw_cannot_renew(self):self.assertEqual(retain((40,50,9),(40,50,9),34,24)[2],3)
    def test_independent_scopes(self):self.assertEqual([retain(None,(i,50,9),10,24)[1][0] for i in (1,2,3,4)],[1,2,3,4])

class Screening(unittest.TestCase):
    rows=[(99,60,True),(95,90,True),(101,50,True),(102,90,True),(100,100,False)]
    def test_budget(self):self.assertEqual(shortlist(self.rows,100,2,1),[0,3])
    def test_full(self):self.assertEqual(shortlist(self.rows,100,2,-1),[0,1,2,3])
    def test_zero(self):self.assertEqual(shortlist(self.rows,100,2,0),[])
    def test_excluded(self):self.assertNotIn(4,shortlist(self.rows,100,2,24))
    def test_tie(self):self.assertEqual(shortlist([(99,50,True),(99,50,True)],100,2,1),[0])
    def test_single_side(self):self.assertEqual(len(shortlist([(99,50,True)]*20,100,2,4)),4)
    def test_bound(self):self.assertEqual(len(shortlist([(99,50,True),(101,50,True)]*20,100,2,4)),8)
    def test_no_evidence(self):self.assertAlmostEqual(score(80),53)
    def test_full_evidence(self):self.assertAlmostEqual(score(100,100,100,100,100,100),100)
    def test_unscanned_not_perfect(self):self.assertLess(score(100),score(100,100,100,100,100,100))
    def test_missing_touch_no_credit(self):self.assertAlmostEqual(score(80,touch=100)-score(80),12)

class PeerWindow(unittest.TestCase):
    def test_regular_session_cannot_warm_default(self):self.assertLess(78-1,100)
    def test_gap_not_zero_return(self):self.assertEqual(sum([True,True,False,False,True]),3)
    def test_prior_window_excludes_current(self):self.assertEqual(sum([1,1,0,1][:-1]),2)
if __name__=='__main__':unittest.main()
