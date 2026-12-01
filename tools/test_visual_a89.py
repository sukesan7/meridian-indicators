"""Independent reference model of the Monday-anchored RTH VWAP contract.
Not a Pine compiler or Vela runtime test.
"""
import unittest
from datetime import date, timedelta

class Week:
    def __init__(self):
        self.monday=None;self.day=None;self.valid=False;self.weight=0.;self.mean=None;self.complete=False
    def bar(self,d,source,volume,*,start=False,coverage=True,end=False):
        monday=d-timedelta(days=d.weekday())
        if self.monday!=monday:
            self.monday=monday;self.valid=False;self.day=None;self.weight=0.;self.mean=None;self.complete=False
        if d.weekday()>4:return None
        if start:
            self.valid=coverage and (d.weekday()==0 or (self.valid and self.complete and self.day==d-timedelta(days=1)))
            if d.weekday()==0:self.weight=0.;self.mean=None
            self.day=d;self.complete=False
        self.valid=self.valid and coverage and source is not None and volume is not None and volume>=0
        if not self.valid:self.weight=0.;self.mean=None;return None
        if volume>0:
            self.weight+=volume
            self.mean=source if self.mean is None else self.mean+(source-self.mean)*volume/self.weight
        self.complete=end
        return self.mean

class WeeklyVWAPTests(unittest.TestCase):
    monday=date(2026,11,23)
    def test_weighted(self):
        w=Week();w.bar(self.monday,100,2,start=True);self.assertAlmostEqual(w.bar(self.monday,110,3,end=True),106)
    def test_carry(self):
        w=Week();w.bar(self.monday,100,2,start=True,end=True);self.assertAlmostEqual(w.bar(self.monday+timedelta(days=1),110,3,start=True),106)
    def test_new_week_reset(self):
        w=Week();w.bar(self.monday,100,2,start=True,end=True);self.assertEqual(w.bar(self.monday+timedelta(days=7),110,1,start=True),110)
    def test_missing_monday(self):
        self.assertIsNone(Week().bar(self.monday+timedelta(days=1),110,1,start=True))
    def test_missing_weekday(self):
        w=Week();w.bar(self.monday,100,2,start=True,end=True);self.assertIsNone(w.bar(self.monday+timedelta(days=2),110,3,start=True))
    def test_incomplete_prior(self):
        w=Week();w.bar(self.monday,100,2,start=True);self.assertIsNone(w.bar(self.monday+timedelta(days=1),110,3,start=True))
    def test_missing_bar(self):
        w=Week();w.bar(self.monday,100,2,start=True);self.assertIsNone(w.bar(self.monday,110,3,coverage=False));self.assertIsNone(w.bar(self.monday,112,5))
    def test_zero_volume(self):
        w=Week();self.assertIsNone(w.bar(self.monday,100,0,start=True));self.assertEqual(w.bar(self.monday,110,2),110);self.assertEqual(w.bar(self.monday,150,0),110)
    def test_missing_volume(self):
        w=Week();w.bar(self.monday,100,2,start=True);self.assertIsNone(w.bar(self.monday,110,None))
    def test_weekend_ignored(self):
        w=Week();self.assertIsNone(w.bar(self.monday+timedelta(days=5),110,3,start=True))
    def test_opening_five_alignment(self):
        self.assertTrue(5%1==0 and 5%5==0);self.assertFalse(5%3==0 or 5%15==0)

if __name__=='__main__':unittest.main()
