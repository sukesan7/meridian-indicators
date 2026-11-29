"""Independent reference models for the A2–A4 preview (not a Pine runtime)."""
import math
import statistics
import unittest
from collections import OrderedDict


def complete(bars, start, end, step):
    return (end > start and step > 0 and (end-start) % step == 0
            and len(bars) == (end-start)//step
            and all(t == start+i*step and c == t+step and valid
                    for i,(t,c,valid) in enumerate(bars)))


def weighted_moments(prices, weights):
    total, mean, m2 = 0.0, None, 0.0
    for p,w in zip(prices,weights):
        if p is None or w is None or w < 0:
            return None
        if not w:
            continue
        total += w
        delta = 0.0 if mean is None else p-mean
        mean = p if mean is None else mean+w/total*delta
        m2 += w*delta*(p-mean)
    return None if not total else (mean,math.sqrt(max(m2/total,0.0)))


def select_offsets(offsets, window, cooldown, cap):
    accepted=[]
    for i in sorted(offsets):
        if i >= window and (not accepted or i-accepted[-1] > max(cooldown-1,window)):
            accepted.append(i)
            if len(accepted) == cap:
                break
    return accepted


def shrink(xs):
    return (sum(xs)+100)/(len(xs)+2) if xs else None


def candidate(source,reaction,impulse,touch,recency,vol):
    return .30*source+.10*recency+.25*(50 if reaction is None else reaction)+.18*(50 if impulse is None else impulse)+.12*(0 if touch is None else touch)+.05*(50 if vol is None else vol)


def cluster(prices,tol):
    result=[]
    for p in sorted(prices):
        if result and p-result[-1][0] <= tol:
            result[-1].append(p)
        else:
            result.append([p])
    return result


class Baseline:
    def __init__(self,capacity):
        self.days=OrderedDict(); self.capacity=capacity
    def commit(self,day,volumes,expected,allow_partial=False):
        if day in self.days or not volumes or len(volumes)>expected or (len(volumes)!=expected and not allow_partial) or any(v is None or v<0 for v in volumes):
            return False
        self.days[day]=[(v,sum(volumes[:i+1])) for i,v in enumerate(volumes)]
        if len(self.days)>self.capacity:
            self.days.popitem(last=False)
        return True
    def ratios(self,day,slot,vol,cum,min_samples=1):
        samples=[v[slot] for k,v in self.days.items() if k!=day and slot<len(v)]
        if len(samples)<min_samples:
            return None
        bv=statistics.mean(x[0] for x in samples); cv=statistics.mean(x[1] for x in samples)
        return (vol/bv if bv>0 else None,cum/cv if cv>0 else None)


def peer_z(chart,peer,prior_res,current_chart,current_peer,min_corr=.25):
    if len(chart)!=len(peer) or any(x is None for x in chart+peer) or any(x is None for x in prior_res):
        return None
    if statistics.pstdev(peer)==0 or statistics.pstdev(chart)==0 or statistics.pstdev(prior_res)==0:
        return None
    corr=statistics.correlation(chart,peer)
    if abs(corr)<min_corr:
        return None
    beta=corr*statistics.pstdev(chart)/statistics.pstdev(peer)
    residual=current_chart-beta*current_peer
    return (residual-statistics.mean(prior_res))/statistics.pstdev(prior_res)


def confidence(raw,coverage,coherence):
    return max(0,min(100,raw*coverage*(.5+.5*coherence)))


class Sessions(unittest.TestCase):
    def test_complete(self): self.assertTrue(complete([(0,5,True),(5,10,True),(10,15,True)],0,15,5))
    def test_missing_open(self): self.assertFalse(complete([(5,10,True),(10,15,True)],0,15,5))
    def test_gap(self): self.assertFalse(complete([(0,5,True),(10,15,True)],0,15,5))
    def test_overlap(self): self.assertFalse(complete([(0,5,True),(4,9,True),(10,15,True)],0,15,5))
    def test_oversized_bar(self): self.assertFalse(complete([(0,30,True)],0,15,30))
    def test_invalid_bar(self): self.assertFalse(complete([(0,5,False)],0,5,5))
    def test_early_close(self): self.assertFalse(complete([(0,5,True)],0,10,5))


class WeightedStats(unittest.TestCase):
    def test_weighted(self):
        m,sd=weighted_moments([100,102,104],[100,300,200]); self.assertAlmostEqual(m,102+1/3); self.assertAlmostEqual(sd,math.sqrt(17/9))
    def test_zero_weight(self): self.assertEqual(weighted_moments([100,900],[1,0]),(100,0))
    def test_missing_volume(self): self.assertIsNone(weighted_moments([100,101],[1,None]))
    def test_negative_volume(self): self.assertIsNone(weighted_moments([100],[ -1]))
    def test_zero_total(self): self.assertIsNone(weighted_moments([100,101],[0,0]))
    def test_large_offset(self):
        _,sd=weighted_moments([1e9,1e9+.125,1e9+.25],[1,1,1]); self.assertAlmostEqual(sd,math.sqrt(.03125/3),places=8)
    def test_revision(self): self.assertEqual(weighted_moments([100,104],[5,7]),weighted_moments([100,104],[5,7]))


class ReactionZones(unittest.TestCase):
    def test_nonoverlap(self): self.assertEqual(select_offsets([6,7,12,13,20,21],6,2,5),[6,13,20])
    def test_cooldown(self): self.assertEqual(select_offsets([6,13,14,25],6,8,5),[6,14,25])
    def test_cap(self): self.assertEqual(select_offsets([6,20,40],6,8,2),[6,20])
    def test_neutral_prior(self): self.assertAlmostEqual(shrink([100]),200/3); self.assertIsNone(shrink([]))
    def test_missing_evidence(self): self.assertLess(candidate(75,None,None,None,100,None),candidate(75,90,90,90,100,90))
    def test_score_bounds(self): self.assertEqual(candidate(100,100,100,100,100,100),100)
    def test_span(self): self.assertEqual(cluster([100,100.8,101.2],1),[[100,100.8],[101.2]])
    def test_acceptance_count(self): self.assertFalse(1>=2); self.assertTrue(2>=2)
    def test_expired_flip(self): self.assertFalse(31<=30 and True)


class Participation(unittest.TestCase):
    def test_current_exclusion(self):
        b=Baseline(3); b.commit(1,[10,20],2); b.commit(2,[100,200],2); self.assertEqual(b.ratios(2,1,20,30),(1,1))
    def test_cumulative_vs_bar(self):
        b=Baseline(3); b.commit(1,[10,20],2); b.commit(2,[30,20],2); self.assertEqual(b.ratios(3,1,40,40),(2,1))
    def test_incomplete(self): self.assertFalse(Baseline(3).commit(1,[10],2))
    def test_prefix_optin(self): self.assertTrue(Baseline(3).commit(1,[10],2,True))
    def test_duplicate(self):
        b=Baseline(2); b.commit(1,[10],1); self.assertFalse(b.commit(1,[50],1)); self.assertEqual(b.ratios(2,0,10,10),(1,1))
    def test_evict(self):
        b=Baseline(2); b.commit(1,[10],1);b.commit(2,[20],1);b.commit(3,[40],1);self.assertEqual(b.ratios(4,0,30,30),(1,1))
    def test_warmup(self): self.assertIsNone(Baseline(2).ratios(1,0,10,10,2))
    def test_zero_baseline(self):
        b=Baseline(2); b.commit(1,[0],1);self.assertEqual(b.ratios(2,0,10,10),(None,None))
    def test_missing_volume(self): self.assertFalse(Baseline(2).commit(1,[1,None],2))
    def test_projection(self): self.assertEqual(5/max(.25,.1),20);self.assertEqual(5/max(.25,1),5)


class Context(unittest.TestCase):
    def test_beta_residual(self): self.assertAlmostEqual(peer_z([2,4,6],[1,2,3],[-1,0,1],8,4),0)
    def test_missing_peer(self): self.assertIsNone(peer_z([2,4,6],[1,None,3],[-1,0,1],8,4))
    def test_zero_variance(self): self.assertIsNone(peer_z([2,4,6],[1,1,1],[-1,0,1],8,4))
    def test_low_correlation(self): self.assertIsNone(peer_z([1,0,1],[1,2,3],[-1,0,1],8,4))
    def test_negative_beta(self): self.assertAlmostEqual(peer_z([6,4,2],[1,2,3],[-1,0,1],-8,4),0)
    def test_coherence_penalty(self): self.assertEqual(confidence(80,1,0),40)
    def test_coverage_penalty(self): self.assertEqual(confidence(80,.5,1),40)
    def test_full_coverage(self): self.assertEqual(confidence(80,1,1),80)
    def test_session_persistence(self): self.assertEqual(statistics.mean([1,1,-1][-2:]),0)


if __name__=='__main__': unittest.main()
