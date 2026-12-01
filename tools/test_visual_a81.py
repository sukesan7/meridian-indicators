"""Independent display-geometry and source regression tests (not a Pine compiler)."""
import math
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]


def grouped(rows, limit):
    stride=max(1, math.ceil(len(rows)/min(limit,64)))
    return [(i,min(i+stride,len(rows))-1,max(rows[i:i+stride])) for i in range(0,len(rows),stride)]


def width(count, peak, cap):
    return max(1, math.floor(count/peak*cap+0.5)) if count>0 else 0


def or_projection(finalized, start, end, high, low):
    return ((start,end,high),(start,end,low)) if finalized and start<end and high is not None and low is not None else ()

class DisplayTests(unittest.TestCase):
    def test_group_bound_and_coverage(self):
        for n in (1,63,64,65,100,600,2000):
            g=grouped([1]*n,140)
            self.assertLessEqual(len(g),64)
            self.assertEqual([k for lo,hi,_ in g for k in range(lo,hi+1)],list(range(n)))
    def test_group_max_not_sum(self):
        self.assertEqual(grouped([1,5,2,3],2),[(0,1,5),(2,3,3)])
    def test_peak_width_and_zero(self):
        self.assertEqual(width(0,8,20),0)
        self.assertEqual(width(8,8,20),20)
        self.assertEqual(width(4,8,20),10)
    def test_opening_range_confirmed(self):
        self.assertEqual(or_projection(False,575,960,101,99),())
        self.assertEqual(or_projection(True,575,960,101,99),((575,960,101),(575,960,99)))
    def test_early_close(self):
        self.assertEqual(or_projection(True,575,780,101,99)[0],(575,780,101))
    def test_invalid_endpoint(self):
        self.assertEqual(or_projection(True,780,780,101,99),())
    def test_missing_range(self):
        self.assertEqual(or_projection(True,575,960,None,99),())

@unittest.skipUnless((ROOT/'src/futures/meridian-futures-profile.pine').exists(),'requires patched repository')
class PatchedSourceTests(unittest.TestCase):
    def test_scalar_pool(self):
        s=(ROOT/'src/futures/meridian-futures-profile.pine').read_text()
        for side in ('Cur','Prev'):
            for i in range(64):
                v=f'a81{side}{i:02d}'
                self.assertEqual(s.count(f'var box {v} = na'),1)
                self.assertEqual(s.count(f'{v} := f_a81_row({v},{i},'),1)
        self.assertIn('a51Display == "Histogram"',s)
    def test_context_guides_and_hud(self):
        s=(ROOT/'src/options/meridian-options-context.pine').read_text()
        self.assertEqual(s.count('aChartSupported and a8Thresholds ?'),6)
        self.assertNotIn('f_tableCell(contextTable,0,5,"Data"',s)
        self.assertIn('"Detailed" ? 8 : 5',s)
    def test_levels_projection_and_hud(self):
        s=(ROOT/'src/options/meridian-options-levels.pine').read_text()
        self.assertIn('a81OrHighLine := f_a81_or_line',s)
        self.assertIn('a81OrLowLine := f_a81_or_line',s)
        self.assertIn('a81Start,aRthEndTs,a81High',s)
        self.assertIn('a81Start,aRthEndTs,a81Low',s)
        self.assertNotIn('table.cell(dashboard, 0, 3, "Data"',s)
        self.assertIn('"VWAP +1 stdev", color.new(resistanceColor, 42)',s)
        self.assertIn('"VWAP -1 stdev", color.new(supportColor, 42)',s)

if __name__=='__main__':unittest.main()
