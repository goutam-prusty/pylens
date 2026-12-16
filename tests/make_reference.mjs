// Dev-time: computes reference values with REAL NumPy/SciPy/scikit-learn (Pyodide) -> tests/reference.json
// usage (needs `npm i pyodide@0.26.4` somewhere and a local Pyodide dist): node tests/make_reference.mjs <pyodide-dist-dir>
import { loadPyodide } from 'pyodide'
import fs from 'fs'
const py = await loadPyodide({ indexURL: process.argv[2] })
await py.loadPackage(['numpy', 'scipy', 'scikit-learn', 'statsmodels'])
const out = py.runPython(`
import json, numpy as np
from scipy import stats
from sklearn.linear_model import LinearRegression
from sklearn.tree import DecisionTreeClassifier
a=[4,8,6,5,3,7,8,40]; b=[27,30,31,33,29,32,28,34]; c=[23,25,28,30,26,27,24,29]
x=[1,2,3,4,5,6]; y=[2.1,3.9,6.2,7.8,10.1,12.2]
t=stats.ttest_ind(c,b,equal_var=False)
from statsmodels.stats.proportion import proportions_ztest
z,p=proportions_ztest([120,150],[2000,2000])
d=dict(
 mean=float(np.mean(a)), median=float(np.median(a)), sd=float(np.std(a,ddof=1)), var=float(np.var(a,ddof=1)),
 q1=float(np.percentile(a,25)), q3=float(np.percentile(a,75)),
 corr=float(np.corrcoef(x,y)[0,1]), cov=float(np.cov(x,y)[0,1]), slope=float(np.polyfit(x,y,1)[0]), icpt=float(np.polyfit(x,y,1)[1]),
 cdf=[float(stats.norm.cdf(v)) for v in (-1.96,0,1,2.5)], inv=[float(stats.norm.ppf(v)) for v in (0.025,0.5,0.975,0.999)],
 tcdf=[float(stats.t.cdf(v,9)) for v in (-2,0.5,2.262)], tinv=float(stats.t.ppf(0.975,9)), binom=float(stats.binom.pmf(5,10,0.5)),
 welch=dict(t=float(t.statistic),p=float(t.pvalue),df=float(t.df)), ci=[float(v) for v in stats.t.interval(0.95,len(c)-1,loc=np.mean(c),scale=stats.sem(c))],
 poly3=[float(v) for v in np.polyfit(x,y,2)[::-1]], prop=dict(z=float(z),p=float(p)),
)
json.dumps(d)
`)
fs.writeFileSync(new URL('./reference.json', import.meta.url), JSON.stringify(JSON.parse(out), null, 1)); console.log('written')
