"""Independent mathematical reference checks; not Pine execution tests."""
import unittest, math
from collections import Counter
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

def covered(bars,start,end,block=30):
    last=start
    for a,b in bars:
        boundary=min(start+((a-start)//block+1)*block,end)
        if a!=last or not a<b<=boundary:return False
        last=b
    return last==end

def tpo(blocks,cap=600):
    if not blocks:return None
    if max(b for a,b in blocks)-min(a for a,b in blocks)+1>cap:return None
    out=Counter()
    for a,b in blocks:
        if b<a:return None
        out.update(range(a,b+1))
    return out

def volume(bars):
    out=Counter()
    for a,b,v in bars:
        if v is None or v<0 or b<a:return None
        for k in range(a,b+1):out[k]+=v/(b-a+1)
    return out

def stats(m,percent=70,upper_poc_tie=True):
    total=sum(m.values())
    if total<=0:return None
    lo,hi=min(m),max(m);mid=(lo+hi)/2
    poc=max(m,key=lambda k:(m[k],-abs(k-mid),k if upper_poc_tie else -k));l=h=poc;mass=m[poc]
    while mass<total*percent/100 and (l>lo or h<hi):
        above=m.get(h+1,0) if h<hi else -1;below=m.get(l-1,0) if l>lo else -1
        if above>=below:h+=1;mass+=above
        else:l-=1;mass+=below
    return poc,l,h,mass,total

def footprint(rows,buy,sell,cap=600):
    if not rows:return None
    keys=[k for k,_,_ in rows]
    if keys!=sorted(set(keys)) or keys[-1]-keys[0]+1>cap:return None
    if any(b is None or s is None or b<0 or s<0 for _,b,s in rows):return None
    if not math.isclose(sum(b for _,b,_ in rows),buy,rel_tol=1e-7,abs_tol=1e-6):return None
    if not math.isclose(sum(s for _,_,s in rows),sell,rel_tol=1e-7,abs_tol=1e-6):return None
    return {k:b+s for k,b,s in rows}

def longest(flags):
    best=run=0;last=None
    for k,f in flags:
        run=(run+1 if last==k-1 else 1) if f else 0;best=max(best,run);last=k
    return best

class TestA5(unittest.TestCase):
    def test_normal_session(self):self.assertTrue(covered([(x,x+5) for x in range(0,390,5)],0,390))
    def test_early_close(self):self.assertTrue(covered([(x,x+5) for x in range(0,210,5)],0,210))
    def test_missing_open(self):self.assertFalse(covered([(x,x+5) for x in range(5,60,5)],0,60))
    def test_missing_middle(self):self.assertFalse(covered([(0,5),(10,15)],0,15))
    def test_missing_end(self):self.assertFalse(covered([(0,5)],0,10))
    def test_cross_block(self):self.assertFalse(covered([(0,20),(20,40)],0,40))
    def test_exact_ib(self):self.assertTrue(covered([(x,x+5) for x in range(0,60,5)],0,60))
    def test_incomplete_ib(self):self.assertFalse(covered([(x,x+5) for x in range(0,40,5)],0,60))
    def test_dst(self):
        tz=ZoneInfo('America/New_York')
        self.assertNotEqual(datetime(2026,3,6,9,30,tzinfo=tz).utcoffset(),datetime(2026,3,9,9,30,tzinfo=tz).utcoffset())
    def test_tpo_one_per_block_row(self):self.assertEqual(tpo([(1,3),(2,4)]),{1:1,2:2,3:2,4:1})
    def test_tpo_conservation(self):self.assertEqual(sum(tpo([(1,3),(2,4),(3,3)]).values()),7)
    def test_span_cap(self):self.assertIsNone(tpo([(1,2),(700,701)]))
    def test_poc_tie(self):self.assertEqual(stats({1:1,2:4,3:4,4:1})[0],3)
    def test_footprint_poc_tie(self):self.assertEqual(stats({1:1,2:4,3:4,4:1},upper_poc_tie=False)[0],2)
    def test_value_area_contiguous(self):self.assertEqual(stats({0:1,1:4,2:3,3:1})[:3],(1,1,2))
    def test_value_area_gap(self):self.assertEqual(stats({0:5,3:4})[:3],(0,0,3))
    def test_value_area_minimum(self):
        _,_,_,m,t=stats({0:3,1:6,2:5,3:2});self.assertGreaterEqual(m/t,.7)
    def test_zero_volume(self):self.assertIsNone(stats({0:0,1:0}))
    def test_volume_mass(self):self.assertAlmostEqual(sum(volume([(0,2,100),(1,1,17)]).values()),117)
    def test_missing_volume(self):self.assertIsNone(volume([(1,2,None)]))
    def test_negative_volume(self):self.assertIsNone(volume([(1,2,-1)]))
    def test_native_aggregation(self):self.assertEqual(footprint([(0,3,2),(1,5,1)],8,3),{0:5,1:6})
    def test_missing_native(self):self.assertIsNone(footprint([],0,0))
    def test_duplicate_rows(self):self.assertIsNone(footprint([(0,1,1),(0,1,1)],2,2))
    def test_native_mass_mismatch(self):self.assertIsNone(footprint([(0,1,1)],2,1))
    def test_native_negative(self):self.assertIsNone(footprint([(0,-1,1)],-1,1))
    def test_native_gap_cap(self):self.assertIsNone(footprint([(0,1,0),(700,0,1)],1,1))
    def test_stacked_imbalance(self):self.assertEqual(longest([(0,True),(1,True),(2,True),(3,False),(4,True)]),3)
    def test_stacked_gap(self):self.assertEqual(longest([(0,True),(2,True),(3,True)]),2)

if __name__=='__main__':unittest.main()
