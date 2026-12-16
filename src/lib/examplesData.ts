import { E, type Example } from './exampleTypes'
const R = String.raw
/* Statistics Essentials, NumPy, pandas and visualisation. Executed by real CPython/NumPy/pandas/SciPy/Matplotlib in the browser. */
export const DATA: Example[] = [
E('st-desc', 'Descriptive statistics, step by step', 'Mean, median, mode, spread, quartiles, IQR and outliers with every intermediate value.', 'beginner', 'stats', ['mean', 'median', 'mode', 'variance', 'standard deviation', 'quartiles', 'IQR', 'outliers'], R`
import statistics as st
data = [4, 8, 6, 5, 3, 7, 8, 40]
n = len(data)
mean = sum(data) / n
print("n =", n, "mean =", mean, "median =", st.median(data), "mode =", st.mode(data))
squared_gaps = [(x - mean) ** 2 for x in data]
variance = sum(squared_gaps) / (n - 1)
print("sample variance =", round(variance, 2), "std dev =", round(variance ** 0.5, 2))
q1, q2, q3 = st.quantiles(data, n=4)
iqr = q3 - q1
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
print("Q1, Q2, Q3 =", q1, q2, q3, "IQR =", iqr, "range =", max(data) - min(data))
print("outliers:", [x for x in data if x < low or x > high])`, { usecase: 'Summarising a column of sales figures before a meeting.' }),
E('st-freq', 'Frequency tables and missing values', 'Count categories and spot missing values.', 'beginner', 'stats', ['frequency table', 'missing values', 'value_counts'], R`
import pandas as pd
colors = ["red", "blue", "red", None, "green", "red", None, "blue"]
s = pd.Series(colors)
print(s.value_counts())
print("missing:", s.isna().sum(), "of", len(s))
print((s.value_counts(normalize=True) * 100).round(1))`),
E('st-corr', 'Covariance and correlation', 'How two variables move together. Correlation is not causation.', 'intermediate', 'stats', ['covariance', 'correlation', 'scatterplot', 'confounding'], R`
import numpy as np
import matplotlib.pyplot as plt
temp = np.array([20, 24, 27, 30, 33, 36])
ice_cream = np.array([110, 150, 190, 240, 290, 330])
cov = np.cov(temp, ice_cream)[0, 1]
r = cov / (temp.std(ddof=1) * ice_cream.std(ddof=1))
print("covariance =", round(cov, 1), " r =", round(r, 3), " numpy r =", round(np.corrcoef(temp, ice_cream)[0, 1], 3))
plt.scatter(temp, ice_cream)
plt.title(f"Temperature vs ice-cream sales (r = {r:.2f})")
plt.xlabel("temperature (C)"); plt.ylabel("sales")
plt.show()
print("Hot weather drives both ice-cream sales and swimming accidents; neither causes the other.")`),
E('st-prob', 'Probability by simulation', 'Estimate probabilities by repeating an experiment; conditional probability from counts.', 'beginner', 'stats', ['probability', 'simulation', 'conditional probability', 'law of large numbers'], R`
import random
random.seed(1)
rolls = [random.randint(1, 6) for _ in range(600)]
print("P(6) estimate:", round(rolls.count(6) / len(rolls), 3), "theory:", round(1 / 6, 3))
pairs = [(random.randint(1, 6), random.randint(1, 6)) for _ in range(6000)]
both_even = sum(1 for a, b in pairs if a % 2 == 0 and b % 2 == 0)
first_even = sum(1 for a, b in pairs if a % 2 == 0)
print("P(second even | first even) =", round(both_even / first_even, 3))`),
E('st-bayes', "Bayes' theorem", 'Update the probability of a condition after a positive test, with natural frequencies.', 'intermediate', 'stats', ['Bayes theorem', 'prior', 'likelihood', 'posterior'], R`
prior = 0.01          # 1% have the condition
sensitivity = 0.95    # P(positive | condition)
false_positive = 0.05 # P(positive | no condition)
p_positive = sensitivity * prior + false_positive * (1 - prior)
posterior = sensitivity * prior / p_positive
print("P(positive) =", round(p_positive, 4))
print("P(condition | positive) =", round(posterior, 3))
people = 10000
sick = int(people * prior)
print(sick, "sick;", round(sick * sensitivity), "of them test positive;", round((people - sick) * false_positive), "healthy people also test positive")`),
E('st-dist', 'Random variables and common distributions', 'Binomial and normal distributions: simulate and compare with theory.', 'intermediate', 'stats', ['random variable', 'binomial', 'normal', 'histogram'], R`
import numpy as np
from scipy import stats
import matplotlib.pyplot as plt
rng = np.random.default_rng(0)
heads = rng.binomial(n=10, p=0.5, size=2000)
print("mean heads:", heads.mean().round(2), "theory:", 10 * 0.5)
print("P(exactly 5 heads) =", round(stats.binom.pmf(5, 10, 0.5), 4))
x = rng.normal(loc=170, scale=8, size=2000)
print("share within 1 sd:", round(((x > 162) & (x < 178)).mean(), 3), "(theory 0.683)")
plt.hist(x, bins=30); plt.title("Heights ~ Normal(170, 8)"); plt.show()`),
E('st-sampling', 'Sampling, bias and uncertainty', 'Different samples give different means; a biased sample is wrong in a predictable way.', 'intermediate', 'stats', ['sampling', 'sampling bias', 'sampling distribution'], R`
import numpy as np
rng = np.random.default_rng(3)
population = rng.normal(50, 10, 10000)
print("true mean:", population.mean().round(2))
means = [rng.choice(population, 30).mean() for _ in range(5)]
print("five random samples of 30:", np.round(means, 1))
biased = np.sort(population)[-3000:]          # only surveys the top 30%
print("biased sample mean:", rng.choice(biased, 30).mean().round(1), "(too high)")
many = [rng.choice(population, 30).mean() for _ in range(1000)]
print("spread of sample means (std error):", np.std(many).round(2), "theory:", round(10 / 30 ** 0.5, 2))`),
E('st-ci', 'Confidence intervals', 'An interval estimate for a mean, and what “95%” means.', 'intermediate', 'stats', ['confidence interval', 'standard error', 't distribution'], R`
import numpy as np
from scipy import stats
sample = np.array([52, 48, 55, 51, 49, 53, 50, 56, 47, 54])
mean, se = sample.mean(), stats.sem(sample)
low, high = stats.t.interval(0.95, df=len(sample) - 1, loc=mean, scale=se)
print("mean =", mean, " standard error =", round(se, 3))
print(f"95% CI = ({low:.2f}, {high:.2f})")
print("If we repeated the study many times, about 95% of such intervals would contain the true mean.")`),
E('st-ttest', 'Hypothesis test and effect size', 'Null and alternative hypotheses, t statistic, p-value, decision and Cohen’s d.', 'intermediate', 'stats', ['hypothesis testing', 'p-value', 't-test', 'effect size', 'Type I error'], R`
import numpy as np
from scipy import stats
a = np.array([23, 25, 28, 30, 26, 27, 24, 29])
b = np.array([27, 30, 31, 33, 29, 32, 28, 34])
t, p = stats.ttest_ind(a, b)
pooled = np.sqrt((a.var(ddof=1) + b.var(ddof=1)) / 2)
d = (b.mean() - a.mean()) / pooled
print("H0: equal means; H1: means differ")
print("t =", round(t, 3), " p =", round(p, 4), " effect size d =", round(d, 2))
alpha = 0.05
print("Reject H0" if p < alpha else "Fail to reject H0", "at alpha =", alpha, "(5% chance of a false alarm if H0 is true)")`),
E('st-ab', 'A/B test', 'Compare conversion rates; a difference is not proof without uncertainty.', 'intermediate', 'stats', ['A/B testing', 'proportions', 'z-test', 'confidence interval', 'common mistakes'], R`
from statsmodels.stats.proportion import proportions_ztest
import math
conv, n = [120, 150], [2000, 2000]
pa, pb = conv[0] / n[0], conv[1] / n[1]
z, p = proportions_ztest(conv, n)
se = math.sqrt(pa * (1 - pa) / n[0] + pb * (1 - pb) / n[1])
diff = pb - pa
print("A =", pa, "B =", pb, "difference =", round(diff, 4))
print(f"95% CI for difference: ({diff - 1.96 * se:.4f}, {diff + 1.96 * se:.4f})")
print("z =", round(z, 2), " p =", round(p, 4))
print("Mistakes to avoid: stopping early when p dips below 0.05, testing many variants, ignoring effect size.")`),
E('st-gd', 'Gradient descent', 'Walk downhill on f(x) = (x - 3)^2 using its derivative. Step through and watch x approach 3.', 'beginner', 'stats', ['derivative', 'gradient descent', 'learning rate'], R`
def f(x):
    return (x - 3) ** 2

def slope(x):          # derivative of f
    return 2 * (x - 3)

x = 10.0
rate = 0.2
for step in range(8):
    x = x - rate * slope(x)
    print(step, round(x, 4), round(f(x), 4))`),
E('st-linalg', 'Vectors, matrices, distance and similarity', 'Dot product, norm, Euclidean distance, cosine similarity and a matrix product.', 'intermediate', 'stats', ['vector', 'matrix', 'dot product', 'distance', 'cosine similarity'], R`
import numpy as np
a = np.array([3, 4])
b = np.array([4, 3])
print("dot:", a @ b, " length of a:", np.linalg.norm(a))
print("distance:", round(np.linalg.norm(a - b), 3))
print("cosine similarity:", round(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)), 3))
M = np.array([[1, 2], [3, 4]])
print(M @ a, M.T, sep="\n")`),
E('np-arrays', 'NumPy arrays', 'Creation, shape, dtype, indexing and slicing.', 'beginner', 'data', ['ndarray', 'shape', 'indexing', 'slicing'], R`
import numpy as np
a = np.arange(12).reshape(3, 4)
print(a.shape, a.dtype, a.ndim)
print(a[1, 2], a[0], a[:, 1], a[1:, 2:])
z = np.zeros((2, 3))
r = np.linspace(0, 1, 5)
print(z.shape, r)`),
E('np-vector', 'Vectorised operations and broadcasting', 'One expression processes a whole array; shapes stretch to match.', 'beginner', 'data', ['vectorisation', 'broadcasting', 'aggregation'], R`
import numpy as np
prices = np.array([10.0, 20.0, 30.0])
qty = np.array([[1, 2, 3], [4, 5, 6]])
print(prices * 2, prices + prices)
print(qty * prices)          # broadcasting: (2,3) * (3,)
print(qty.sum(axis=0), qty.sum(axis=1), qty.mean())
loop = [p * 2 for p in prices]
print(loop == list(prices * 2))`),
E('pd-groupby', 'pandas: group and aggregate', 'Split rows by department, then average each group.', 'beginner', 'data', ['DataFrame', 'groupby', 'aggregation'], R`
import pandas as pd

data = pd.DataFrame({
    "Department": ["Sales", "IT", "Sales", "IT"],
    "Salary": [30000, 50000, 40000, 60000]
})

result = data.groupby("Department")["Salary"].mean()

print(result)`),
E('pd-basics', 'pandas: select, filter, sort', 'Series, DataFrames, column selection, row filters and sorting.', 'beginner', 'data', ['Series', 'DataFrame', 'filtering', 'sorting'], R`
import pandas as pd
df = pd.read_csv("employees.csv")
print(df.shape, list(df.columns))
names = df["name"]
high = df[df["salary"] > 45000]
ranked = high.sort_values("salary", ascending=False)
print(ranked[["name", "department", "salary"]])`, { datasets: ['employees.csv'] }),
E('pd-merge', 'pandas: join two tables', 'Merge employees with their department city.', 'intermediate', 'data', ['merge', 'join', 'keys'], R`
import pandas as pd
emp = pd.read_csv("employees.csv")
dept = pd.read_csv("departments.csv")
joined = emp.merge(dept, on="department", how="left")
print(emp.shape, dept.shape, "->", joined.shape)
print(joined[["name", "department", "city"]].head())`, { datasets: ['employees.csv', 'departments.csv'] }),
E('pd-clean', 'Cleaning data: before and after', 'Missing values, duplicates, types and outliers in an order file.', 'intermediate', 'data', ['missing values', 'imputation', 'duplicates', 'types', 'outliers'], R`
import pandas as pd
raw = pd.read_csv("orders.csv")
print("rows:", len(raw), "missing units:", raw["units"].isna().sum(), "duplicates:", raw.duplicated().sum())
df = raw.drop_duplicates()
df["date"] = pd.to_datetime(df["date"])
df["units"] = df["units"].fillna(df["units"].median())
q1, q3 = df["units"].quantile([0.25, 0.75])
fence = q3 + 1.5 * (q3 - q1)
print("outliers above", fence, ":", (df["units"] > fence).sum())
clean = df[df["units"] <= fence].copy()
clean["revenue"] = clean["units"] * clean["unit_price"]
print("after:", clean.shape, clean["revenue"].sum().round(2))`, { datasets: ['orders.csv'] }),
E('pd-eda', 'Exploratory data analysis', 'describe, dtypes, grouped summaries and correlation.', 'intermediate', 'data', ['EDA', 'describe', 'correlation', 'groupby'], R`
import pandas as pd
df = pd.read_csv("housing.csv")
print(df.shape); print(df.dtypes.to_dict())
print(df.describe().round(1))
print(df.corr().round(2)["price_lakh"])
print(df.groupby("rooms")["price_lakh"].mean().round(0))`, { datasets: ['housing.csv'] }),
E('kpi-business', 'Business KPIs, ranking and Pareto', 'Revenue, share of total, ranking and cumulative contribution.', 'intermediate', 'data', ['KPI', 'ranking', 'Pareto', 'percentage change'], R`
import pandas as pd
df = pd.read_csv("orders.csv").drop_duplicates()
df["units"] = df["units"].fillna(0)
df["revenue"] = df["units"] * df["unit_price"]
by_product = df.groupby("product")["revenue"].sum().sort_values(ascending=False)
share = (by_product / by_product.sum() * 100).round(1)
print(pd.DataFrame({"revenue": by_product, "share_%": share, "cumulative_%": share.cumsum()}))
df["month"] = pd.to_datetime(df["date"]).dt.month
monthly = df.groupby("month")["revenue"].sum()
print((monthly.pct_change() * 100).round(1).dropna().head(4))`, { datasets: ['orders.csv'] }),
E('break-even', 'Break-even and unit economics', 'Fixed and variable costs, contribution margin and break-even quantity.', 'beginner', 'data', ['break-even', 'contribution margin', 'scenarios'], R`
fixed_costs = 50000
price = 250
variable_cost = 150
margin = price - variable_cost
break_even_units = fixed_costs / margin
print("contribution per unit:", margin)
print("break-even units:", break_even_units, "revenue:", break_even_units * price)
for p in (230, 250, 270):
    print("price", p, "->", round(fixed_costs / (p - variable_cost)), "units")`),
E('vz-charts', 'Charts: bar, line, histogram, box, scatter', 'Pick the chart that fits the question. Figures are drawn by real Matplotlib.', 'beginner', 'data', ['bar chart', 'line chart', 'histogram', 'box plot', 'scatterplot'], R`
import pandas as pd
import matplotlib.pyplot as plt
df = pd.read_csv("housing.csv")
fig, ax = plt.subplots(2, 2, figsize=(8, 6))
df.groupby("rooms")["price_lakh"].mean().plot.bar(ax=ax[0, 0], title="Bar: average price by rooms")
df["price_lakh"].plot.hist(bins=12, ax=ax[0, 1], title="Histogram: price")
df.boxplot(column="price_lakh", by="rooms", ax=ax[1, 0])
ax[1, 1].scatter(df["area_sqm"], df["price_lakh"]); ax[1, 1].set_title("Scatter: area vs price")
plt.tight_layout(); plt.show()`, { datasets: ['housing.csv'], note: 'Seaborn is not available in this runtime; Matplotlib/pandas plotting is used instead.' }),
E('vz-heatmap', 'Correlation heatmap', 'Read a correlation matrix as colours.', 'intermediate', 'data', ['heatmap', 'correlation matrix'], R`
import pandas as pd
import matplotlib.pyplot as plt
c = pd.read_csv("housing.csv").corr()
plt.imshow(c, cmap="coolwarm", vmin=-1, vmax=1)
plt.xticks(range(len(c)), c.columns, rotation=45); plt.yticks(range(len(c)), c.columns)
plt.colorbar(); plt.title("Correlation heatmap"); plt.tight_layout(); plt.show()`, { datasets: ['housing.csv'] }),
]
