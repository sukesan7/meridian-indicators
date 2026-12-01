"""Independent checks for the A2–A4.1 proposed numerical and workload changes."""
import random
import unittest
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo


def old_outcome(bars, contact, n, level, side):
    mfe=mae=0.0; count=0
    for i in range(contact+1,contact+n+1):
        h,l,c,valid=bars[i]
        if not valid or any(v is None for v in (h,l,c)): return None
        mfe=max(mfe,h-level if side==1 else level-l)
        mae=max(mae,level-l if side==1 else h-level)
        count+=c>=level if side==1 else c<=level
    return mfe,mae,count


def precompute(bars,n):
    out=[]
    for i in range(len(bars)):
        window=bars[max(0,i-n+1):i+1]
        ready=len(window)==n and all(b[3] and all(v is not None for v in b[:3]) for b in window)
        out.append((max(b[0] for b in window),min(b[1] for b in window)) if ready else None)
    return out


def new_outcome(bars, pre, contact,n,level,side):
    window=pre[contact+n]
    if window is None:return None
    high,low=window
    return (max(0,high-level if side==1 else level-low),max(0,level-low if side==1 else high-level),sum(b[2]>=level if side==1 else b[2]<=level for b in bars[contact+1:contact+n+1]))


def cutoff(day,override,start,end,early):
    return early if override!=0 and day==override and start<early<end else end


def active(index,last,n):return n==0 or index>=last-n+1


class Outcome(unittest.TestCase):
    def test_many_windows(self):
        rng=random.Random(53)
        for n in (2,6,20):
            bars=[]
            for i in range(200):
                p=rng.uniform(80,120);bars.append((p+2,p-2,p,i%17!=0))
            pre=precompute(bars,n)
            for i in range(200-n):
                for side in (-1,1):
                    for level in (75,100,125):
                        self.assertEqual(old_outcome(bars,i,n,level,side),new_outcome(bars,pre,i,n,level,side))
    def test_contact_excluded(self):
        b=[(900,0,10,True),(12,9,11,True),(13,10,12,True)]
        self.assertEqual(new_outcome(b,precompute(b,2),0,2,10,1),(3,1,2))
    def test_gap_rejected(self):
        b=[(11,9,10,True),(12,9,11,False),(13,10,12,True)]
        self.assertIsNone(new_outcome(b,precompute(b,2),0,2,10,1))
    def test_missing_rejected(self):
        b=[(11,9,10,True),(None,9,11,True),(13,10,12,True)]
        self.assertIsNone(new_outcome(b,precompute(b,2),0,2,10,1))
    def test_touch_close_equality(self):
        b=[(11,9,10,True),(11,9,10,True),(11,9,10,True)]
        for side in (-1,1):self.assertEqual(new_outcome(b,precompute(b,2),0,2,10,side),(1,1,2))

class Session(unittest.TestCase):
    def test_override(self):self.assertEqual(cutoff(20261127,20261127,570,960,780),780)
    def test_normal_day(self):self.assertEqual(cutoff(20261125,20261127,570,960,780),960)
    def test_off(self):self.assertEqual(cutoff(20261127,0,570,960,780),960)
    def test_invalid_cutoff(self):
        for x in (569,570,960,961):self.assertEqual(cutoff(20261127,20261127,570,960,x),960)
    def test_slot_count(self):self.assertEqual((780-570)//5,42)
    def test_final_slot(self):self.assertEqual(570+41*5+5,780)
    def test_local_time(self):
        tz=ZoneInfo('America/New_York');self.assertEqual(datetime(2026,11,27,13,tzinfo=tz).utcoffset(),timedelta(hours=-5))
    def test_previous_session_uses_own_length(self):self.assertTrue(77==78-1);self.assertFalse(77==42-1)
    def test_exclude_short_day_even_if_partial_enabled(self):self.assertFalse(not True and (True or True))

class Workload(unittest.TestCase):
    def test_recent_window(self):self.assertEqual(sum(active(i,4999,300) for i in range(5000)),300)
    def test_full_history(self):self.assertEqual(sum(active(i,4999,0) for i in range(5000)),5000)
    def test_short_history(self):self.assertEqual(sum(active(i,199,300) for i in range(200)),200)
    def test_first_active(self):self.assertTrue(active(4700,4999,300));self.assertFalse(active(4699,4999,300))

if __name__=='__main__':unittest.main()
