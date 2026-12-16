import { E, type Example } from './exampleTypes'
const R = String.raw
/* Machine learning, advanced data science, databases and AI engineering. Real scikit-learn / XGBoost / LightGBM / statsmodels / SQLite
   execution where the runtime supports it. Anything else is a labelled stand-in: NO PyTorch, NO LLM, NO network in this runtime. */
export const ML: Example[] = [
E('ml-linreg', 'Linear regression, error and baseline', 'Fit a line, read the coefficients, compare MAE/RMSE with a naive baseline.', 'intermediate', 'ml', ['linear regression', 'MAE', 'RMSE', 'baseline', 'residuals'], R`
import pandas as pd, numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, mean_squared_error
df = pd.read_csv("housing.csv")
X, y = df[["area_sqm", "rooms", "age_years"]], df["price_lakh"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=0)
model = LinearRegression().fit(Xtr, ytr)
pred = model.predict(Xte)
base = np.full(len(yte), ytr.mean())
print("coefficients:", dict(zip(X.columns, model.coef_.round(2))))
print("MAE  model:", round(mean_absolute_error(yte, pred), 1), " baseline:", round(mean_absolute_error(yte, base), 1))
print("RMSE model:", round(mean_squared_error(yte, pred) ** 0.5, 1), " R2:", round(model.score(Xte, yte), 3))`, { datasets: ['housing.csv'], usecase: 'Estimating a property price from its size.' }),
E('ml-logreg', 'Logistic regression: threshold, confusion matrix, precision/recall', 'Predicted probabilities, a decision threshold and the four outcomes.', 'intermediate', 'ml', ['logistic regression', 'confusion matrix', 'precision', 'recall', 'F1', 'threshold'], R`
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix, precision_score, recall_score, f1_score, accuracy_score
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=1, stratify=y)
m = LogisticRegression(max_iter=1000).fit(Xtr, ytr)
proba = m.predict_proba(Xte)[:, 1]
for threshold in (0.5, 0.3):
    pred = (proba >= threshold).astype(int)
    tn, fp, fn, tp = confusion_matrix(yte, pred).ravel()
    print("threshold", threshold, "TP", tp, "FP", fp, "FN", fn, "TN", tn)
    print("  accuracy", round(accuracy_score(yte, pred), 2), "precision", round(precision_score(yte, pred), 2), "recall", round(recall_score(yte, pred), 2), "F1", round(f1_score(yte, pred), 2))
print("always predicting 'no churn' accuracy:", round(1 - yte.mean(), 2))`, { datasets: ['customers.csv'] }),
E('ml-knn-tree', 'K-nearest neighbours and a decision tree', 'Two simple baselines; read the tree as rules.', 'intermediate', 'ml', ['KNN', 'decision tree', 'depth', 'overfitting', 'feature importance'], R`
import pandas as pd
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier, export_text
from sklearn.model_selection import train_test_split
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=1)
print("KNN k=5:", round(KNeighborsClassifier(5).fit(Xtr, ytr).score(Xte, yte), 3))
for depth in (2, 3, None):
    t = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(Xtr, ytr)
    print("tree depth", depth, "train", round(t.score(Xtr, ytr), 2), "test", round(t.score(Xte, yte), 2))
small = DecisionTreeClassifier(max_depth=2, random_state=0).fit(Xtr, ytr)
print(export_text(small, feature_names=list(X.columns)))`, { datasets: ['customers.csv'] }),
E('ml-kmeans', 'K-means clustering and cluster profiles', 'Scale the features, choose k, and describe each cluster.', 'intermediate', 'ml', ['K-means', 'scaling', 'inertia', 'cluster profile'], R`
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
df = pd.read_csv("customers.csv").dropna()
X = df[["tenure_months", "monthly_charge", "support_calls"]]
Xs = StandardScaler().fit_transform(X)
for k in (2, 3, 4, 5):
    print("k =", k, "inertia =", round(KMeans(k, n_init=10, random_state=0).fit(Xs).inertia_, 1))
labels = KMeans(3, n_init=10, random_state=0).fit_predict(Xs)
df["cluster"] = labels
print(df.groupby("cluster")[["tenure_months", "monthly_charge", "support_calls", "churned"]].mean().round(1))`, { datasets: ['customers.csv'] }),
E('ml-workflow', 'The model workflow and data leakage', 'Split first, then preprocess inside a pipeline. Fitting the scaler on all data leaks test information.', 'intermediate', 'ml', ['train/test split', 'pipeline', 'preprocessing', 'data leakage', 'baseline'], R`
import pandas as pd
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.dummy import DummyClassifier
from sklearn.model_selection import train_test_split
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=2)
print("baseline accuracy:", round(DummyClassifier(strategy="most_frequent").fit(Xtr, ytr).score(Xte, yte), 3))
pipe = make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000)).fit(Xtr, ytr)
print("pipeline accuracy:", round(pipe.score(Xte, yte), 3))
leaky = StandardScaler().fit(X)           # WRONG: statistics from ALL rows, including the test rows
print("leaky scaler saw", len(X), "rows; correct scaler sees only", len(Xtr))`, { datasets: ['customers.csv'] }),
E('ml-cv-fit', 'Cross-validation, overfitting and underfitting', 'Compare model complexity using validation scores.', 'intermediate', 'ml', ['cross-validation', 'overfitting', 'underfitting'], R`
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.model_selection import cross_val_score
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
for depth in (1, 2, 4, 8, 16):
    tree = DecisionTreeClassifier(max_depth=depth, random_state=0)
    train = tree.fit(X, y).score(X, y)
    cv = cross_val_score(tree, X, y, cv=5).mean()
    print("depth", depth, "train", round(train, 2), "cross-val", round(cv, 2))`, { datasets: ['customers.csv'] }),
E('ml-features', 'Feature engineering: imputation, encoding, scaling, PCA', 'Prepare mixed numeric and categorical columns.', 'intermediate', 'ml', ['imputation', 'one-hot encoding', 'scaling', 'PCA', 'feature selection'], R`
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.decomposition import PCA
df = pd.read_csv("customers.csv")
num, cat = ["tenure_months", "monthly_charge", "support_calls"], ["plan"]
prep = ColumnTransformer([("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), num), ("cat", OneHotEncoder(), cat)])
Z = prep.fit_transform(df)
print("input shape:", df[num + cat].shape, "-> features:", Z.shape)
pca = PCA(n_components=2).fit(Z)
print("variance explained by 2 components:", pca.explained_variance_ratio_.round(2))`, { datasets: ['customers.csv'] }),
E('ml-ensembles', 'Bagging and boosting', 'Random forest and gradient boosting against one tree.', 'intermediate', 'ml', ['random forest', 'bagging', 'gradient boosting'], R`
import pandas as pd
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.model_selection import cross_val_score
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
models = {"one tree": DecisionTreeClassifier(random_state=0), "random forest": RandomForestClassifier(100, random_state=0), "gradient boosting": GradientBoostingClassifier(random_state=0)}
for name, m in models.items():
    print(name.ljust(18), round(cross_val_score(m, X, y, cv=5).mean(), 3))`, { datasets: ['customers.csv'] }),
E('ml-xgb-lgbm', 'XGBoost and LightGBM', 'Both libraries run for real in this browser runtime.', 'advanced', 'ml', ['XGBoost', 'LightGBM', 'model comparison'], R`
import pandas as pd
from xgboost import XGBClassifier
from lightgbm import LGBMClassifier
from sklearn.model_selection import train_test_split
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=0)
xgb = XGBClassifier(n_estimators=60, max_depth=3, learning_rate=0.1).fit(Xtr, ytr)
lgb = LGBMClassifier(n_estimators=60, max_depth=3, learning_rate=0.1, verbose=-1).fit(Xtr, ytr)
print("XGBoost  accuracy:", round(xgb.score(Xte, yte), 3))
print("LightGBM accuracy:", round(lgb.score(Xte, yte), 3))
print("CatBoost is not available in this runtime.")`, { datasets: ['customers.csv'], note: 'CatBoost and SHAP are not available in the browser runtime.' }),
E('ml-tuning', 'Hyperparameter tuning: random search', 'Try random settings and keep the best by cross-validation.', 'advanced', 'ml', ['random search', 'hyperparameters', 'cross-validation'], R`
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import RandomizedSearchCV
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
space = {"n_estimators": [20, 50, 100], "max_depth": [2, 3, 5, None], "min_samples_leaf": [1, 3, 5]}
search = RandomizedSearchCV(RandomForestClassifier(random_state=0), space, n_iter=6, cv=3, random_state=0).fit(X, y)
print("best:", search.best_params_, round(search.best_score_, 3))`, { datasets: ['customers.csv'], note: 'Bayesian optimisation libraries are not included; random search is shown.' }),
E('ml-imbalance', 'Imbalance, class weights and thresholds', 'Accuracy hides errors on the rare class.', 'advanced', 'ml', ['class imbalance', 'class weights', 'threshold', 'precision', 'recall'], R`
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import recall_score, precision_score
rng = np.random.default_rng(0)
X = np.r_[rng.normal(0, 1, (950, 2)), rng.normal(2, 1, (50, 2))]
y = np.r_[np.zeros(950), np.ones(50)]
for weight in (None, "balanced"):
    m = LogisticRegression(class_weight=weight).fit(X, y)
    p = m.predict(X)
    print("class_weight", weight, "accuracy", round((p == y).mean(), 3), "recall", round(recall_score(y, p), 2), "precision", round(precision_score(y, p), 2))`),
E('ml-importance', 'Feature importance and subgroup checks', 'Permutation importance and per-group error. (SHAP is not available here.)', 'advanced', 'ml', ['feature importance', 'error analysis', 'subgroup performance'], R`
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.model_selection import train_test_split
df = pd.read_csv("customers.csv").dropna()
X, y = df[["tenure_months", "monthly_charge", "support_calls"]], df["churned"]
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.3, random_state=0)
rf = RandomForestClassifier(100, random_state=0).fit(Xtr, ytr)
imp = permutation_importance(rf, Xte, yte, n_repeats=5, random_state=0)
print(dict(zip(X.columns, imp.importances_mean.round(3))))
plan = df.loc[Xte.index, "plan"]
print("accuracy by plan:", (rf.predict(Xte) == yte).groupby(plan).mean().round(2).to_dict())
print("Importance describes the model, not causes in the real world.")`, { datasets: ['customers.csv'] }),
E('ts-forecast', 'Trend, seasonality and honest forecast validation', 'Seasonal-naive baseline and walk-forward validation (never shuffle time).', 'intermediate', 'ml', ['trend', 'seasonality', 'seasonal-naive', 'walk-forward validation', 'forecast error'], R`
import pandas as pd, numpy as np
s = pd.read_csv("monthly_sales.csv")["sales"]
trend = s.rolling(12).mean()
print("last 12-month average:", round(trend.iloc[-1], 1))
errors = []
for cut in range(36, 48):                       # walk forward: train on the past, predict the next month
    forecast = s.iloc[cut - 12]                 # seasonal naive: same month last year
    errors.append(abs(s.iloc[cut] - forecast))
print("seasonal-naive MAE:", round(np.mean(errors), 1))
print("naive (last value) MAE:", round(np.mean([abs(s.iloc[c] - s.iloc[c - 1]) for c in range(36, 48)]), 1))`, { datasets: ['monthly_sales.csv'] }),
E('ts-sarima', 'ARIMA/SARIMA forecast with intervals', 'A statistical forecast with a prediction interval.', 'advanced', 'ml', ['SARIMA', 'prediction interval', 'forecasting'], R`
import pandas as pd
from statsmodels.tsa.statespace.sarimax import SARIMAX
s = pd.read_csv("monthly_sales.csv")["sales"]
train, test = s[:42], s[42:]
fit = SARIMAX(train, order=(1, 1, 0), seasonal_order=(0, 1, 0, 12)).fit(disp=False)
fc = fit.get_forecast(6)
ci = fc.conf_int(alpha=0.2)
print(pd.DataFrame({"actual": test.values, "forecast": fc.predicted_mean.values.round(1), "low80": ci.iloc[:, 0].values.round(1), "high80": ci.iloc[:, 1].values.round(1)}))`, { datasets: ['monthly_sales.csv'] }),
E('anomaly', 'Anomaly detection', 'Flag unusual values with a z-score and with IsolationForest.', 'intermediate', 'ml', ['anomaly detection', 'z-score', 'IsolationForest'], R`
import numpy as np
from sklearn.ensemble import IsolationForest
rng = np.random.default_rng(1)
x = np.r_[rng.normal(100, 5, 200), [160, 40]]
z = (x - x.mean()) / x.std()
print("z-score flags:", x[np.abs(z) > 3].round(1))
flags = IsolationForest(contamination=0.01, random_state=0).fit_predict(x.reshape(-1, 1))
print("IsolationForest flags:", x[flags == -1].round(1))`),
E('recsys', 'Recommendation: item similarity', 'Recommend items using cosine similarity of rating vectors.', 'intermediate', 'ml', ['recommendation', 'cosine similarity'], R`
import numpy as np
items = ["A", "B", "C", "D"]
ratings = np.array([[5, 4, 0, 1], [4, 5, 1, 0], [1, 0, 5, 4], [0, 1, 4, 5]])   # users x items
norm = ratings / np.linalg.norm(ratings, axis=0)
sim = norm.T @ norm
np.fill_diagonal(sim, 0)
for i, name in enumerate(items):
    print("people who liked", name, "may like", items[sim[i].argmax()], round(sim[i].max(), 2))`),
E('deploy', 'Delivering a model: save, validate, handle failure', 'Save a pipeline, validate input like an API would, and return clear error responses. FastAPI itself is not available in this runtime.', 'advanced', 'ml', ['pickle/joblib', 'input validation', 'pydantic', 'failure responses'], R`
import pickle, pandas as pd
from pydantic import BaseModel, ValidationError
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
df = pd.read_csv("customers.csv").dropna()
cols = ["tenure_months", "monthly_charge", "support_calls"]
model = make_pipeline(StandardScaler(), LogisticRegression(max_iter=500)).fit(df[cols], df["churned"])
blob = pickle.dumps(model)
loaded = pickle.loads(blob)
class Request(BaseModel):
    tenure_months: int
    monthly_charge: float
    support_calls: int
def predict(payload):
    try:
        r = Request(**payload)
    except ValidationError as e:
        return {"status": 422, "error": e.errors()[0]["msg"]}
    p = loaded.predict_proba(pd.DataFrame([r.model_dump()]))[0, 1]
    return {"status": 200, "churn_probability": round(float(p), 3)}
print(predict({"tenure_months": 3, "monthly_charge": 90.0, "support_calls": 5}))
print(predict({"tenure_months": "abc", "monthly_charge": 90.0, "support_calls": 5}))`, { datasets: ['customers.csv'], note: 'Stand-in for a FastAPI endpoint: validation and responses are real, the web server is not.' }),
E('sql-basics', 'SQL: SELECT, GROUP BY, HAVING', 'Real SQL on SQLite. (The curriculum teaches PostgreSQL; the core syntax shown here is the same.)', 'beginner', 'data', ['SELECT', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY'], R`
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE sales (region TEXT, product TEXT, units INT, price REAL)")
db.executemany("INSERT INTO sales VALUES (?,?,?,?)", [("N", "Pen", 10, 2.5), ("S", "Pen", 4, 2.5), ("N", "Bag", 2, 24.0), ("S", "Bag", 5, 24.0), ("N", "Lamp", 1, 18.0)])
q = "SELECT region, SUM(units * price) AS revenue FROM sales GROUP BY region HAVING SUM(units * price) > 50 ORDER BY revenue DESC"
for row in db.execute(q): print(row)`, { note: 'SQLite stands in for PostgreSQL.' }),
E('sql-analytic', 'Analytical SQL: joins, CTEs, window functions', 'Rank within groups and compute running totals; parameterised queries.', 'intermediate', 'data', ['JOIN', 'CTE', 'window function', 'parameterised query'], R`
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE emp (name TEXT, dept TEXT, salary INT);
INSERT INTO emp VALUES ('Asha','IT',60000),('Ravi','IT',50000),('Meera','Sales',40000),('John','Sales',30000);
CREATE TABLE dept (dept TEXT, city TEXT);
INSERT INTO dept VALUES ('IT','Bengaluru'),('Sales','Mumbai');""")
q = """WITH ranked AS (
  SELECT e.name, e.dept, d.city, e.salary,
         RANK() OVER (PARTITION BY e.dept ORDER BY e.salary DESC) AS rnk,
         SUM(e.salary) OVER (ORDER BY e.salary) AS running
  FROM emp e JOIN dept d ON e.dept = d.dept)
SELECT * FROM ranked WHERE salary >= ?"""
for row in db.execute(q, (40000,)): print(row)`, { note: 'SQLite stands in for PostgreSQL.' }),
E('json-docs', 'Document data (MongoDB-style, simulated)', 'JSON documents with different shapes, filtered and aggregated in Python. MongoDB itself is not available here.', 'intermediate', 'data', ['documents', 'JSON', 'filtering', 'aggregation'], R`
docs = [
  {"name": "Asha", "tags": ["ml", "sql"], "meta": {"city": "Pune", "exp": 3}},
  {"name": "Ravi", "tags": ["bi"], "meta": {"city": "Delhi", "exp": 5}},
  {"name": "Meera", "tags": ["ml"], "meta": {"city": "Pune", "exp": 7}},
]
found = [d["name"] for d in docs if d["meta"]["city"] == "Pune" and "ml" in d["tags"]]
avg = sum(d["meta"]["exp"] for d in docs) / len(docs)
print(found, avg)`, { note: 'Simulated with Python dicts: no MongoDB server.' }),
E('dl-nn-numpy', 'A neural network from scratch (NumPy)', 'Layers, activations, loss, forward and backward pass. PyTorch is not available in this runtime, so NumPy shows the same ideas.', 'advanced', 'ai', ['neuron', 'activation', 'loss', 'forward propagation', 'backpropagation', 'learning rate'], R`
import numpy as np
rng = np.random.default_rng(0)
X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], float)
y = np.array([[0], [1], [1], [0]], float)                  # XOR
W1, b1 = rng.normal(0, 1, (2, 4)), np.zeros(4)
W2, b2 = rng.normal(0, 1, (4, 1)), np.zeros(1)
sig = lambda z: 1 / (1 + np.exp(-z))
lr = 2.0
for epoch in range(151):
    h = np.tanh(X @ W1 + b1)                               # forward
    out = sig(h @ W2 + b2)
    loss = np.mean((out - y) ** 2)
    d_out = 2 * (out - y) / len(X) * out * (1 - out)       # backward
    dW2, db2 = h.T @ d_out, d_out.sum(0)
    d_h = d_out @ W2.T * (1 - h ** 2)
    dW1, db1 = X.T @ d_h, d_h.sum(0)
    W1 -= lr * dW1; b1 -= lr * db1; W2 -= lr * dW2; b2 -= lr * db2
    if epoch % 50 == 0: print("epoch", epoch, "loss", round(loss, 4))
print(out.round(2).ravel())`, { note: 'Not PyTorch: PyTorch cannot run in this browser runtime.' }),
E('cv-numpy', 'Images as arrays, convolution and IoU', 'An image is a grid of numbers; a kernel finds edges; IoU scores a box. (No CNN or YOLO model runs here.)', 'intermediate', 'ai', ['image representation', 'preprocessing', 'convolution', 'augmentation', 'IoU'], R`
import numpy as np
img = np.zeros((6, 6)); img[:, 3:] = 1          # dark left half, bright right half
kernel = np.array([[-1, 0, 1]] * 3)               # vertical-edge detector
out = np.array([[(img[r:r + 3, c:c + 3] * kernel).sum() for c in range(4)] for r in range(4)])
print(out)
flipped = img[:, ::-1]                             # augmentation: horizontal flip
print("flip changes the picture:", not np.array_equal(img, flipped))
def iou(a, b):
    x1, y1, x2, y2 = max(a[0], b[0]), max(a[1], b[1]), min(a[2], b[2]), min(a[3], b[3])
    inter = max(0, x2 - x1) * max(0, y2 - y1)
    area = lambda r: (r[2] - r[0]) * (r[3] - r[1])
    return inter / (area(a) + area(b) - inter)
print("IoU:", round(iou((0, 0, 4, 4), (2, 2, 6, 6)), 3))`, { note: 'Concept demonstration with real array maths, not a trained vision model.' }),
E('nlp-text', 'Text cleaning, tokens and TF-IDF', 'Regex cleaning, tokenisation and similarity between documents.', 'intermediate', 'ai', ['regex', 'tokenisation', 'TF-IDF', 'cosine similarity'], R`
import re, json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
docs = json.load(open("docs.json"))
clean = lambda t: re.sub(r"[^a-z0-9 ]", " ", t.lower())
texts = [clean(d["text"]) for d in docs]
print(texts[0].split()[:8])
vec = TfidfVectorizer(stop_words="english").fit(texts)
M = vec.transform(texts)
q = vec.transform([clean("how do I get my money back")])
print(dict(zip([d["id"] for d in docs], cosine_similarity(q, M)[0].round(2))))`, { datasets: ['docs.json'] }),
E('nlp-attn', 'Self-attention (toy numbers)', 'Scores, softmax weights and a weighted mix, computed with NumPy on hand-made vectors. Not a trained transformer.', 'advanced', 'ai', ['attention', 'softmax', 'query/key/value'], R`
import numpy as np
words = ["the", "cat", "sat"]
E = np.array([[1.0, 0.0], [0.2, 1.0], [0.4, 0.8]])      # toy embeddings (made up)
Q = K = V = E
scores = Q @ K.T / np.sqrt(E.shape[1])
weights = np.exp(scores) / np.exp(scores).sum(axis=1, keepdims=True)
print(np.round(weights, 2))
print("new vector for 'sat':", np.round(weights[2] @ V, 2))`, { note: 'Toy embeddings, not learned from data.' }),
E('llm-structured', 'Structured output, schema validation and retries', 'Validate a model’s JSON against a schema and retry. A scripted function stands in for the LLM (no model runs here).', 'intermediate', 'ai', ['structured outputs', 'schema validation', 'retries'], R`
import json
from pydantic import BaseModel, ValidationError
class Ticket(BaseModel):
    category: str
    priority: int

replies = iter(['{"category": "billing", "priority": "high"}', '{"category": "billing", "priority": 2}'])
def fake_model(prompt):          # STAND-IN for an LLM call
    return next(replies)

for attempt in range(1, 4):
    raw = fake_model("Classify this ticket as JSON")
    try:
        print("attempt", attempt, "->", Ticket(**json.loads(raw)))
        break
    except ValidationError as e:
        print("attempt", attempt, "invalid:", e.errors()[0]["loc"][0], "-", e.errors()[0]["msg"])`, { note: 'Simulated model: no LLM is called.' }),
E('rag-mini', 'Retrieval-augmented generation, end to end (mini)', 'Chunk → score → retrieve → grounded answer with citation, or abstain. Retrieval is real TF-IDF; the “answer” is extracted text, not LLM-generated.', 'advanced', 'ai', ['chunking', 'retrieval', 'citations', 'abstention'], R`
import json
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
docs = json.load(open("docs.json"))
chunks = [(d["id"], s.strip()) for d in docs for s in d["text"].split(".") if s.strip()]
vec = TfidfVectorizer(stop_words="english").fit([c[1] for c in chunks])
M = vec.transform([c[1] for c in chunks])
def ask(question, min_score=0.15):
    scores = cosine_similarity(vec.transform([question]), M)[0]
    best = scores.argmax()
    if scores[best] < min_score:
        return "I don't know: no source is relevant enough."
    return chunks[best][1] + " [source: " + chunks[best][0] + "]"
print(ask("how long does a refund take"))
print(ask("what is the airspeed of a swallow"))`, { datasets: ['docs.json'], note: 'No LLM: the answer is the best retrieved sentence.' }),
E('agent-mini', 'An agent loop with tools, state and approval', 'A scripted policy picks tools; the loop tracks state, asks approval for risky actions, retries failures and stops. No LLM is involved.', 'advanced', 'ai', ['tools', 'state', 'routing', 'approvals', 'retries', 'stopping conditions'], R`
state = {"goal": "refund order 7", "steps": 0, "log": []}
attempts = {"lookup": 0}
def lookup(order):
    attempts["lookup"] += 1
    if attempts["lookup"] < 2: raise TimeoutError("service busy")
    return {"order": order, "paid": 40}
def refund(order, amount): return "refunded " + str(amount)
def policy(s):                       # STAND-IN for an LLM deciding the next action
    if not any(l[0] == "lookup" for l in s["log"]): return ("lookup", (7,))
    if not any(l[0] == "refund" for l in s["log"]): return ("refund", (7, 40))
    return ("stop", ())
tools, risky = {"lookup": lookup, "refund": refund}, {"refund"}
while state["steps"] < 6:
    name, args = policy(state)
    state["steps"] += 1
    if name == "stop": print("done:", state["log"]); break
    if name in risky: print("approval required for", name, args, "-> granted")
    try:
        state["log"].append((name, tools[name](*args)))
    except TimeoutError as e:
        print("retrying after:", e)`, { note: 'Simulated agent: scripted policy, no LLM.' }),
]
