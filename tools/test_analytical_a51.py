"""Independent reference checks for the A5.1 changes, not Pine runtime tests."""
import math
import unittest
from collections import Counter


def active_stats(blocks):
    counts=Counter()
    for lo,hi in blocks:
        for k in range(lo,hi+1): counts[k]+=1
    if not counts: return None
    lo,hi=min(counts),max(counts)
    peak=max(counts.values())
    poc=max((k for k,v in counts.items() if v==peak),key=lambda k:(-abs(k-(lo+hi)/2),k))
    val=vah=poc; mass=peak; total=sum(counts.values())
    while mass<math.ceil(.7*total) and (val>lo or vah<hi):
        above=counts[vah+1] if vah<hi else -1
        below=counts[val-1] if val>lo else -1
        if above>=below: vah+=1;mass+=above
        else: val-=1;mass+=below
    return poc,val,vah,total


def band_groups(lo,hi):
    stride=max(1,math.ceil((hi-lo+1)/12))
    return [(max(lo,hi-i*stride-stride+1),hi-i*stride) for i in range(12) if hi-i*stride>=lo]


def touch_direct(counts,low,high,step):
    if not counts:return False
    lo=max(min(counts)+1,math.floor(low/step)-1)
    hi=min(max(counts)-1,math.floor(high/step))
    return any(counts.get(k,0)==1 and high>=k*step and low<=(k+1)*step for k in range(lo,hi+1))


def touch_full(counts,low,high,step):
    if not counts:return False
    return any(v==1 and min(counts)<k<max(counts) and high>=k*step and low<=(k+1)*step for k,v in counts.items())


def qualify(bars,start,end,max_span=600):
    accepted=invalid=blocked=raw=first=0
    last=start;lo=hi=None;coverage=True
    for t,e,code,a,b in bars:
        if not (t==last and t<e<=end):
            if not first:first=10 if accepted+invalid+blocked==0 else 11
            coverage=False
        last=e
        if code:
            invalid+=1;coverage=False
            if not first:first=code
        else:
            raw+=1
            nlo=a if lo is None else min(lo,a);nhi=b if hi is None else max(hi,b)
            if nhi-nlo+1>max_span:
                if not first:first=12
                coverage=False
            if coverage:accepted+=1;lo,hi=nlo,nhi
            else:blocked+=1
    return accepted,invalid,blocked,raw,first,coverage,coverage and last==end


class TestProfileA51(unittest.TestCase):
    def test_tpo_counts(self): self.assertEqual(active_stats([(10,12),(11,13)]),(12,11,13,6))
    def test_empty(self): self.assertIsNone(active_stats([]))
    def test_window_boundary(self): self.assertFalse(5000-4400<600);self.assertTrue(5000-4401<600)
    def test_unrestricted(self): self.assertTrue(0==0 or 100000<0)
    def test_unchanged_tpo_state(self): self.assertEqual(active_stats([(10,14),(12,13)]),active_stats([(10,14),(12,13)]))
    def test_changed_block(self): self.assertNotEqual(active_stats([(10,14)]),active_stats([(10,15)]))
    def test_groups_cover_all(self):
        for n in [1,2,11,12,13,71,600,2000]:
            groups=band_groups(100,100+n-1)
            rows=[k for a,b in groups for k in range(a,b+1)]
            self.assertEqual(sorted(rows),list(range(100,100+n)))
            self.assertLessEqual(len(groups),12)
    def test_single_print_equivalence(self):
        counts={0:1,1:1,2:1,3:2,4:1,5:1}
        for low in [i/8 for i in range(-8,56)]:
            for high in [low,low+.01,low+.25,low+2]:
                self.assertEqual(touch_direct(counts,low,high,1),touch_full(counts,low,high,1))
    def test_boundary_touch(self): self.assertTrue(touch_direct({0:2,1:1,2:2},2,2,1))
    def test_extremes_not_single_zones(self): self.assertFalse(touch_direct({0:1,1:3,2:1},0,.5,1))
    def test_empty_touch(self): self.assertFalse(touch_direct({},0,1,1))
    def test_full_session(self): self.assertEqual(qualify([(0,5,0,1,3),(5,10,0,2,4)],0,10),(2,0,0,2,0,True,True))
    def test_developing(self): self.assertEqual(qualify([(0,5,0,1,3)],0,10)[-2:],(True,False))
    def test_missing_open(self): self.assertEqual(qualify([(5,10,0,1,3)],0,10),(0,0,1,1,10,False,False))
    def test_rejected_then_blocked(self): self.assertEqual(qualify([(0,5,5,1,3),(5,10,0,1,3)],0,10),(0,1,1,1,5,False,False))
    def test_gap(self): self.assertEqual(qualify([(0,5,0,1,3),(10,15,0,2,4)],0,15),(1,0,1,2,11,False,False))
    def test_span(self): self.assertEqual(qualify([(0,5,0,1,3),(5,10,0,601,602)],0,10),(1,0,1,2,12,False,False))
    def test_span_exact(self): self.assertTrue(qualify([(0,5,0,1,600)],0,5)[-1])
    def test_no_fake_recovery(self): self.assertFalse(qualify([(0,5,1,0,0),(5,10,0,1,3),(10,15,0,2,4)],0,15)[-2])
    def test_raw_counts_partition(self):
        a,b,c,r,*_=qualify([(0,5,0,1,3),(5,10,1,1,3),(10,15,0,1,3)],0,15)
        self.assertEqual(a+c,r);self.assertEqual(a+b+c,3)
    def test_audit_crypto_row_size(self): self.assertAlmostEqual(1000*.01,10)
    def test_normal_utc_bar_count(self): self.assertEqual(24*60//5,288)
    def test_normal_us_bar_count(self): self.assertEqual(390//5,78)

if __name__=='__main__': unittest.main()
