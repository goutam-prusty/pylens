# PyLens curriculum coverage matrix

Generated from `src/lib/curriculum.ts` (do not edit by hand). Topic wording follows the DataMites 2026 brochures: **Certified Data Analyst (CDM-CDA-BUN-040)**, **Certified Data Scientist (CDM-CDS-BUN-021)** and **AI Engineer (CDM-AIE-BUN-071)**. Rows are brochure bullets; nothing here is invented course content. A topic counts as supported only when a teacher can demonstrate it with a runnable example or an interactive lab; headings and cards alone never count.

## Status meanings

| Status | Meaning |
|---|---|
| Actual Python execution | Real Python/NumPy/pandas/SciPy/scikit-learn/statsmodels/XGBoost/LightGBM/SQLite runs in the browser (Pyodide 0.26.4); the example is also stepped line by line with the PyLens tracer |
| Interactive visualization | A flowchart, data viewer or lab that computes real numbers in the browser (no Python) |
| Guided simulation | A clearly labelled stand-in (scripted agent, SQLite instead of PostgreSQL, toy attention, prepared API response) |
| Concept explanation only | Explained in text, nothing to run |
| Not yet supported | Nothing useful yet |

Headline status is the strongest evidence available (execution > visualization > simulation > concept).

## Totals

| Programme | Topics | Actual Python execution | Interactive visualization | Guided simulation | Concept explanation only | Not yet supported |
|---|---|---|---|---|---|---|
| Certified Data Analyst (CDA) | 246 | 129 (52%) | 15 (6%) | 4 (2%) | 1 (0%) | 97 (39%) |
| Certified Data Scientist (CDS) | 127 | 75 (59%) | 5 (4%) | 6 (5%) | 2 (2%) | 39 (31%) |
| AI Engineer | 187 | 88 (47%) | 12 (6%) | 11 (6%) | 2 (1%) | 74 (40%) |
| All (de-duplicated per course) | 354 | 174 (49%) | 25 (7%) | 11 (3%) | 2 (1%) | 142 (40%) |

> Shared courses (e.g. Statistics Essentials) appear in more than one programme, so programme totals overlap.

## Matrix

Columns: Programme(s) · Course · Module · Topic · Status · How (e execution, t tracing, v visualization, s simulation, c concept) · Example(s) · Lab(s) · Note

### Data Science Foundation (CDM-DSF-112)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDS/AIE | Module 1 | Data science, analytics, machine learning, and their relationship to AI | Not yet supported | – | – | – |  |
| CDS/AIE | Module 1 | Descriptive, diagnostic, predictive, and prescriptive analytics | Not yet supported | – | – | – |  |
| CDS/AIE | Module 1 | Business questions, stakeholders, success metrics, and practical constraints | Not yet supported | – | – | – |  |
| CDS/AIE | Module 2 | Structured, semi-structured, and unstructured data | Concept explanation only | c | json-docs, pd-basics | – | Tables, JSON documents and text appear in examples; no dedicated lesson |
| CDS/AIE | Module 2 | Problem definition, collection, preparation, modelling, evaluation, and delivery | Interactive visualization | v | – | Pipelines: ML workflow, RAG & agents | Interactive workflow diagram |
| CDS/AIE | Module 2 | Data quality, privacy, consent, and leakage awareness | Actual Python execution | e | ml-workflow, pd-clean | – | Quality and leakage are demonstrated; privacy and consent are not covered |
| CDS/AIE | Module 3 | Supervised versus unsupervised learning; regression, classification, and clustering | Interactive visualization | v | ml-linreg, ml-logreg, ml-kmeans | Regression, residuals & over/underfitting, Classification, thresholds & confusion matrix, K-means clustering |  |
| CDS/AIE | Module 3 | Baselines, training and test data, and interpreting model performance | Actual Python execution | etv | ml-workflow, ml-linreg | Regression, residuals & over/underfitting |  |
| CDS/AIE | Module 3 | Recognising when rules, analytics, or ML are appropriate | Not yet supported | – | – | – |  |
| CDS/AIE | Module 4 | A guided data-to-business-decision demonstration | Actual Python execution | e | kpi-business, ml-logreg | – | Partial: KPI and churn examples; not a guided case study |
| CDS/AIE | Module 4 | Data scientist, analyst, data engineer, ML engineer, and AI engineer responsibilities | Not yet supported | – | – | – |  |
| CDS/AIE | Module 4 | Reporting results, limitations, and expected business value | Not yet supported | – | – | – |  |

### Python Foundation (CDM-PYF-110) — optional pathway in CDA

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Module 1 | Python, notebooks, editor setup, and virtual environments | Actual Python execution | et | py-hello, py-env | – | Interpreter facts are real; notebooks and virtual environments are not part of this runtime (concept noted in comments) |
| CDA/CDS/AIE | Module 1 | Variables, basic types, operators, strings, and conversions | Actual Python execution | etv | py-vars, py-convert, py-strings | – |  |
| CDA/CDS/AIE | Module 1 | Conditions, loops, and basic debugging | Actual Python execution | etv | py-if, py-nested, py-for, py-while, py-nested-loops, py-debug | – |  |
| CDA/CDS/AIE | Module 2 | Lists, tuples, sets, dictionaries, and comprehensions | Actual Python execution | etv | py-lists, py-tuple-set, py-dict, py-comp, py-alias, py-mutable | – |  |
| CDA/CDS/AIE | Module 2 | Functions, parameters, return values, and scope | Actual Python execution | etv | py-func, py-scope, py-recursion, py-fib | – |  |
| CDA/CDS/AIE | Module 2 | Writing readable, reusable functions and handling edge cases | Actual Python execution | etv | py-edge | – |  |
| CDA/CDS/AIE | Module 3 | File handling, CSV, JSON, and exception handling | Actual Python execution | etv | py-files, py-csv, py-json, py-exceptions, py-mistake | – |  |
| CDA/CDS/AIE | Module 3 | Modules, packages, dependency management, and introductory classes | Actual Python execution | etv | py-modules, py-class | – | Dependency management is mentioned in a comment only |
| CDA/CDS/AIE | Module 3 | Type hints, assertions, basic tests, and logging | Actual Python execution | etv | py-typehints, py-tests-logging | – |  |
| CDA/CDS/AIE | Module 4 | HTTP requests, REST API consumption, and response parsing | Actual Python execution | es | py-http | – | Parsing is real; the request itself uses prepared data because the browser runtime has no network access for this lesson |
| CDA/CDS/AIE | Module 4 | Environment variables, safe credential handling, and error responses | Actual Python execution | et | py-env-secrets, py-http | – |  |
| CDA/CDS/AIE | Module 4 | AI-assisted coding: task specifications, generated-code review, tests, and debugging | Actual Python execution | et | py-ai-review | – | Reviewing code with tests is real; no AI assistant is called |

### Statistics Essentials (CDM-STA-139)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Module 1 | Data types, central tendency, dispersion, percentiles, and outliers | Actual Python execution | etv | st-desc, st-freq | Descriptive statistics |  |
| CDA/CDS/AIE | Module 1 | Distribution shape, normal distribution, and visual interpretation | Actual Python execution | ev | st-dist | Normal distribution & shape |  |
| CDA/CDS/AIE | Module 1 | Correlation, covariance, and correlation versus causation | Actual Python execution | etv | st-corr | Correlation, covariance & regression line |  |
| CDA/CDS/AIE | Module 2 | Probability, conditional probability, and Bayes' theorem intuitively | Actual Python execution | etv | st-prob, st-bayes | Probability, Bayes & random variables |  |
| CDA/CDS/AIE | Module 2 | Random variables and common distributions | Actual Python execution | ev | st-dist | Probability, Bayes & random variables, Normal distribution & shape | Binomial and normal |
| CDA/CDS/AIE | Module 2 | Representative sampling, sampling bias, and uncertainty | Actual Python execution | etv | st-sampling | Sampling, bias & confidence intervals |  |
| CDA/CDS/AIE | Module 3 | Confidence intervals, effect size, and hypothesis testing | Actual Python execution | etv | st-ci, st-ttest | Sampling, bias & confidence intervals, Hypothesis testing & A/B tests |  |
| CDA/CDS/AIE | Module 3 | P-values, Type I/II errors, and basic test selection | Actual Python execution | etv | st-ttest | Hypothesis testing & A/B tests | Test selection covers t-test vs proportion z-test only |
| CDA/CDS/AIE | Module 3 | A/B test interpretation and common mistakes | Actual Python execution | etv | st-ab | Hypothesis testing & A/B tests |  |
| CDA/CDS/AIE | Module 4 | Vectors, matrices, dot products, distances, and similarity | Actual Python execution | etv | st-linalg | Gradient descent, vectors & similarity |  |
| CDA/CDS/AIE | Module 4 | Derivatives and gradient descent through visual examples | Actual Python execution | etv | st-gd | Gradient descent, vectors & similarity |  |
| CDA/CDS/AIE | Module 4 | Applying statistical interpretation to a small business dataset | Actual Python execution | e | pd-eda, kpi-business | – |  |

### Machine Learning Associate (CDM-MLA-130)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDS/AIE | Module 1 | NumPy arrays, vectorised operations, and broadcasting basics | Actual Python execution | etv | np-arrays, np-vector | – |  |
| CDS/AIE | Module 1 | pandas dataframes: loading, filtering, grouping, and joining data | Actual Python execution | etv | pd-basics, pd-groupby, pd-merge | – |  |
| CDS/AIE | Module 1 | Missing values, duplicates, data types, and introductory EDA | Actual Python execution | etv | pd-clean, pd-eda, st-freq | – |  |
| CDS/AIE | Module 2 | Matplotlib/Seaborn plots for distributions, relationships, and errors | Actual Python execution | ev | vz-charts, vz-heatmap | Regression, residuals & over/underfitting | Matplotlib is real; Seaborn is not available in the browser runtime |
| CDS/AIE | Module 2 | Train/validation/test splits, preprocessing, and leakage prevention | Actual Python execution | etv | ml-workflow | Pipelines: ML workflow, RAG & agents |  |
| CDS/AIE | Module 2 | scikit-learn pipelines and simple baselines | Actual Python execution | etv | ml-workflow, ml-linreg | – |  |
| CDS/AIE | Module 3 | Linear and logistic regression | Actual Python execution | etv | ml-linreg, ml-logreg | Regression, residuals & over/underfitting, Classification, thresholds & confusion matrix |  |
| CDS/AIE | Module 3 | K-nearest neighbours and a decision-tree baseline | Actual Python execution | etv | ml-knn-tree | Decision tree & K-nearest neighbours |  |
| CDS/AIE | Module 3 | MAE/RMSE, precision, recall, F1, and confusion matrices | Actual Python execution | etv | ml-linreg, ml-logreg | Regression, residuals & over/underfitting, Classification, thresholds & confusion matrix |  |
| CDS/AIE | Module 4 | K-means and clustering interpretation | Actual Python execution | etv | ml-kmeans | K-means clustering |  |
| CDS/AIE | Module 4 | Scaling, introductory dimensionality reduction, and clustering evaluation | Actual Python execution | etv | ml-features, ml-kmeans | K-means clustering | Clustering evaluation is limited to inertia |
| CDS/AIE | Module 4 | Cross-validation, overfitting, and selecting models for a business objective | Actual Python execution | etv | ml-cv-fit | Regression, residuals & over/underfitting |  |

### Machine Learning Expert (CDM-MLE-113)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDS/AIE | Module 1 | Imputation, categorical encoding, scaling, and transformations | Actual Python execution | etv | ml-features | – |  |
| CDS/AIE | Module 1 | Feature selection, PCA, and handling high-dimensional data | Actual Python execution | etv | ml-features | – | PCA only; feature-selection methods are not demonstrated |
| CDS/AIE | Module 1 | Preventing leakage during cross-validation and preprocessing | Actual Python execution | et | ml-workflow | – | Leakage in preprocessing is shown; leakage inside cross-validation folds is not |
| CDS/AIE | Module 2 | Bagging and random forests | Actual Python execution | etv | ml-ensembles | – |  |
| CDS/AIE | Module 2 | Gradient boosting and hands-on XGBoost | Actual Python execution | etv | ml-ensembles, ml-xgb-lgbm | – |  |
| CDS/AIE | Module 2 | LightGBM/CatBoost comparison and model-selection tradeoffs | Actual Python execution | et | ml-xgb-lgbm | – | LightGBM is real; CatBoost is not available in the browser runtime |
| CDS/AIE | Module 3 | Random search and introductory Bayesian optimisation | Actual Python execution | et | ml-tuning | – | Random search only; no Bayesian optimisation |
| CDS/AIE | Module 3 | Imbalanced classification, class weights, and resampling within training folds | Actual Python execution | et | ml-imbalance | Classification, thresholds & confusion matrix | Class weights only; resampling is not demonstrated |
| CDS/AIE | Module 3 | Threshold selection, probability calibration, and business error costs | Actual Python execution | etv | ml-logreg | Classification, thresholds & confusion matrix | Thresholds and error costs are interactive; calibration is not demonstrated |
| CDS/AIE | Module 4 | Feature importance, SHAP interpretation, and its limitations | Actual Python execution | et | ml-importance | – | Permutation importance is real; SHAP is not available in the browser runtime |
| CDS/AIE | Module 4 | Error analysis, subgroup performance, and robustness checks | Actual Python execution | et | ml-importance | – | Subgroup accuracy only |
| CDS/AIE | Module 4 | Reproducible experiment comparison and model selection reports | Not yet supported | – | – | – |  |

### Advanced Data Science (CDM-ADS-114)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDS/AIE | Module 1 | Trend, seasonality, seasonal-naive baselines, and ARIMA/SARIMA concepts | Actual Python execution | etv | ts-forecast, ts-sarima | Time-series forecasting & honest validation |  |
| CDS/AIE | Module 1 | Walk-forward validation, forecast errors, and prediction intervals | Actual Python execution | etv | ts-forecast, ts-sarima | Time-series forecasting & honest validation |  |
| CDS/AIE | Module 1 | Guided comparison of baseline and statistical forecasting approaches | Actual Python execution | et | ts-forecast, ts-sarima | – |  |
| CDS/AIE | Module 2 | Anomaly detection with a representative implementation | Actual Python execution | et | anomaly | – |  |
| CDS/AIE | Module 2 | Recommendation-system concepts and evaluation overview | Actual Python execution | et | recsys | – | Similarity only; no evaluation metrics |
| CDS/AIE | Module 2 | Business impact, uncertainty, and communicating model limitations | Not yet supported | – | – | – |  |
| CDS/AIE | Module 3 | Saving a preprocessing/model pipeline and recording dependencies | Actual Python execution | et | deploy | – | Saving is real; dependency recording is not shown |
| CDS/AIE | Module 3 | A guided FastAPI prediction endpoint with input validation | Guided simulation | s | deploy | – | pydantic validation is real; FastAPI is not available, so no web server runs |
| CDS/AIE | Module 3 | API testing, failure responses, and a simple application demonstration | Guided simulation | s | deploy | – | Failure responses are real values; there is no HTTP server |
| CDS/AIE | Module 4 | Deep learning, LLMs, RAG, and agents: capabilities and limitations | Interactive visualization | v | dl-nn-numpy, rag-mini, agent-mini | Neural network, Pipelines: ML workflow, RAG & agents | Concepts via small labelled demonstrations |
| CDS/AIE | Module 4 | When predictive ML, retrieval, or an agent is appropriate | Not yet supported | – | – | – |  |
| CDS/AIE | Module 4 | Experiment tracking, drift awareness, and an operational handover checklist | Not yet supported | – | – | – |  |

### Database: SQL and MongoDB (CDM-DBM-120)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Module 1 | Tables, types, keys, constraints, and relationships | Actual Python execution | e | sql-basics, sql-analytic | – | Tables and types only; keys and constraints are not demonstrated |
| CDA/CDS/AIE | Module 1 | SELECT, filtering, ordering, aggregation, GROUP BY, and HAVING | Actual Python execution | et | sql-basics | – | Real SQL on SQLite |
| CDA/CDS/AIE | Module 1 | PostgreSQL as the primary relational teaching environment | Not yet supported | – | – | – | PostgreSQL is not available in the browser; SQLite is used for the shared SQL syntax |
| CDA/CDS/AIE | Module 2 | Joins, subqueries, and common table expressions | Actual Python execution | et | sql-analytic | – |  |
| CDA/CDS/AIE | Module 2 | Window functions for ranking, running totals, and grouped comparisons | Actual Python execution | et | sql-analytic | – |  |
| CDA/CDS/AIE | Module 2 | Query correctness and introductory index/performance concepts | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 3 | Relational versus document storage and appropriate use cases | Concept explanation only | c | json-docs | – |  |
| CDA/CDS/AIE | Module 3 | MongoDB documents, collections, CRUD, filtering, and aggregation basics | Guided simulation | s | json-docs | – | Simulated with Python dicts; no MongoDB |
| CDA/CDS/AIE | Module 3 | JSON structures and metadata for AI applications | Actual Python execution | et | py-json, json-docs | – |  |
| CDA/CDS/AIE | Module 4 | Reading and writing data using Python and parameterised queries | Actual Python execution | et | sql-analytic | – |  |
| CDA/CDS/AIE | Module 4 | Data validation, credentials, permissions, and access boundaries | Actual Python execution | e | py-env-secrets, deploy | – | Validation and secrets only; permissions are not covered |
| CDA/CDS/AIE | Module 4 | Vector storage and similarity-search concepts | Actual Python execution | e | nlp-text, rag-mini | Tokens, TF-IDF & attention | Similarity search over TF-IDF vectors; no vector database |

### Version Control with Git (CDM-GIT-115)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Module 1 | Git concepts, local/remote repositories, clone, init, and status | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 1 | Staging, commits, history, and useful commit messages | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 1 | .gitignore, dependency files, and keeping secrets/data out of repositories | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 2 | Branches, merges, pull requests, and code review | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 2 | Push, pull, fetch, and resolving conflicts | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 2 | Issues and team task tracking in GitHub | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 3 | Revert versus reset and safe handling of shared history | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 3 | Tags, releases, and documenting experiments | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 3 | Reviewing AI-generated code before committing | Actual Python execution | et | py-ai-review | – | Code review with tests only |
| CDA/CDS/AIE | Module 4 | Basic Python tests and linting | Actual Python execution | e | py-tests-logging | – | Tests only; no linting |
| CDA/CDS/AIE | Module 4 | A small GitHub Actions workflow to run checks | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 4 | README structure, reproducible setup, and release handover | Not yet supported | – | – | – |  |

### Big Data Foundation (CDM-BDF-117)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Module 1 | Data volume, velocity, variety, and quality considerations | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 1 | Batch versus streaming and single-machine versus distributed processing | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 1 | Object storage, partitioning, and columnar formats such as Parquet | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 2 | Ingestion from files, APIs, and databases | Actual Python execution | e | py-csv, py-http, sql-basics | – | Files and databases are real; APIs use prepared data |
| CDA/CDS/AIE | Module 2 | Schema checks, duplicates, missing data, and reproducible transformations | Actual Python execution | etv | pd-clean | – |  |
| CDA/CDS/AIE | Module 2 | Incremental updates and pipeline failure handling | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 3 | Local PySpark setup or a supplied training environment | Not yet supported | – | – | – | PySpark is not available in the browser runtime |
| CDA/CDS/AIE | Module 3 | DataFrames, filtering, joins, aggregation, and Spark SQL | Not yet supported | – | – | – | pandas and SQL equivalents exist but are not Spark |
| CDA/CDS/AIE | Module 3 | Partitioning and execution concepts through a guided example | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 4 | Document ingestion, metadata, and dataset lineage | Actual Python execution | e | rag-mini | – | Chunking with source ids; no lineage tracking |
| CDA/CDS/AIE | Module 4 | Data access controls and sensitive-information handling | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 4 | Preparing governed datasets for ML and retrieval applications | Not yet supported | – | – | – |  |

### Certified Business Intelligence (BI) Analyst (CDM-BIA-119)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Module 1 | Business questions, KPI definitions, and consistent metric calculation | Actual Python execution | et | kpi-business | – | Python equivalent; Power BI itself is not replaced |
| CDA/CDS/AIE | Module 1 | Power Query transformations and combining sources | Actual Python execution | e | pd-merge, pd-clean | – | pandas equivalent of the transformations; not Power Query |
| CDA/CDS/AIE | Module 1 | Data quality and misleading comparisons | Actual Python execution | e | pd-clean | – |  |
| CDA/CDS/AIE | Module 2 | Relationships, star-schema intuition, and date dimensions | Actual Python execution | e | pd-merge | – | Joins only |
| CDA/CDS/AIE | Module 2 | Measures versus calculated columns and essential DAX | Not yet supported | – | – | – | DAX is not supported |
| CDA/CDS/AIE | Module 2 | Connecting to prepared SQL/CSV data | Actual Python execution | et | py-csv, sql-basics | – |  |
| CDA/CDS/AIE | Module 3 | Appropriate charts, filters, drill-down, and accessible presentation | Actual Python execution | e | vz-charts | – | Static Matplotlib charts only |
| CDA/CDS/AIE | Module 3 | Dashboard storytelling and interpreting uncertainty | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 3 | Power BI as the primary hands-on tool; Tableau comparison only | Not yet supported | – | – | – | Power BI and Tableau are not replaced |
| CDA/CDS/AIE | Module 4 | Model/AI-service quality, adoption, latency, and cost metrics | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Module 4 | Relating technical metrics to business outcomes | Interactive visualization | v | – | Classification, thresholds & confusion matrix | Error-cost trade-off in the classification lab |
| CDA/CDS/AIE | Module 4 | A guided dashboard, access considerations, and stakeholder presentation | Not yet supported | – | – | – |  |

### Data Analysis Foundation (CDM-DAF-131)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA | Module 1 | Role and responsibilities of a data analyst | Not yet supported | – | – | – |  |
| CDA | Module 1 | Translating business questions into analytical questions | Not yet supported | – | – | – |  |
| CDA | Module 1 | Understanding rows, columns, data types, and dataset grain | Actual Python execution | etv | pd-basics, pd-eda | – |  |
| CDA | Module 1 | Dimensions, measures, and units of analysis | Not yet supported | – | – | – |  |
| CDA | Module 1 | Identifying missing values, duplicates, inconsistent formats, and invalid records | Actual Python execution | etv | pd-clean | – |  |
| CDA | Module 1 | Overview of Excel, SQL, BI tools, and optional Python in an analyst workflow | Not yet supported | – | – | – |  |
| CDA | Module 2 | Descriptive analytics: understanding what happened | Actual Python execution | e | pd-eda | – | Descriptive summaries only |
| CDA | Module 2 | Diagnostic analytics: investigating why it happened | Not yet supported | – | – | – |  |
| CDA | Module 2 | Predictive analytics: estimating likely outcomes | Actual Python execution | e | ml-linreg | – |  |
| CDA | Module 2 | Prescriptive analytics: comparing actions and decisions | Not yet supported | – | – | – |  |
| CDA | Module 2 | Matching analytical methods to business questions | Not yet supported | – | – | – |  |
| CDA | Module 2 | Defining KPIs, baselines, targets, and success criteria | Actual Python execution | e | kpi-business | – | KPI calculation only |
| CDA | Module 3 | Business understanding and stakeholder requirements | Not yet supported | – | – | – |  |
| CDA | Module 3 | Data understanding and source assessment | Actual Python execution | e | pd-eda | – |  |
| CDA | Module 3 | Data preparation and validation checkpoints | Actual Python execution | etv | pd-clean | – |  |
| CDA | Module 3 | Analysis, modeling, and evaluation | Interactive visualization | v | – | Pipelines: ML workflow, RAG & agents | Generic ML workflow diagram, not CRISP-DM by name |
| CDA | Module 3 | Communicating findings and handing over analytical outputs | Not yet supported | – | – | – |  |
| CDA | Module 3 | Documenting assumptions, metric definitions, and limitations | Not yet supported | – | – | – |  |
| CDA | Module 4 | Mean, median, mode, and appropriate use cases | Actual Python execution | etv | st-desc | Descriptive statistics |  |
| CDA | Module 4 | Minimum, maximum, range, quartiles, and percentiles | Actual Python execution | etv | st-desc | Descriptive statistics |  |
| CDA | Module 4 | Variance, standard deviation, and interquartile range | Actual Python execution | etv | st-desc | Descriptive statistics |  |
| CDA | Module 4 | Frequency tables and distribution interpretation | Actual Python execution | etv | st-freq | Normal distribution & shape |  |
| CDA | Module 4 | Missing-value and outlier assessment | Actual Python execution | etv | pd-clean | Descriptive statistics |  |
| CDA | Module 4 | Distinguishing data errors from valid unusual observations | Interactive visualization | v | – | Descriptive statistics | Discussed in the lab text; not a worked example |
| CDA | Module 5 | Bar and column charts for comparisons | Actual Python execution | e | vz-charts | – |  |
| CDA | Module 5 | Line charts for trends | Interactive visualization | v | – | Time-series forecasting & honest validation |  |
| CDA | Module 5 | Histograms and box plots for distributions | Actual Python execution | ev | vz-charts | Descriptive statistics |  |
| CDA | Module 5 | Waterfall charts for explaining changes | Not yet supported | – | – | – |  |
| CDA | Module 5 | Treemaps for part-to-whole exploration | Not yet supported | – | – | – |  |
| CDA | Module 5 | Chart selection, clear labels, useful annotations, and avoiding misleading scales | Actual Python execution | e | vz-charts | – | Charts are shown; chart-selection guidance is limited |
| CDA | Module 6 | Scatterplots and relationships between variables | Actual Python execution | etv | st-corr | Correlation, covariance & regression line |  |
| CDA | Module 6 | Positive, negative, and weak correlation | Interactive visualization | v | – | Correlation, covariance & regression line |  |
| CDA | Module 6 | Correlation coefficients and their limitations | Actual Python execution | etv | st-corr | Correlation, covariance & regression line |  |
| CDA | Module 6 | Comparing relationships across business segments | Not yet supported | – | – | – |  |
| CDA | Module 6 | Confounding and correlation versus causation | Actual Python execution | etv | st-corr | Correlation, covariance & regression line |  |
| CDA | Module 6 | Introductory interpretation of a fitted regression line | Actual Python execution | etv | ml-linreg | Correlation, covariance & regression line, Regression, residuals & over/underfitting |  |

### Data Analysis Associate (CDM-DAA-137)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA | Module 1 | Comparing products, regions, channels, and customer segments | Actual Python execution | e | pd-groupby, kpi-business | – | Python equivalent of Excel exercises |
| CDA | Module 1 | Absolute changes, percentage changes, and percentage-point differences | Actual Python execution | e | kpi-business | – | Percentage change only |
| CDA | Module 1 | Weighted versus unweighted averages | Not yet supported | – | – | – |  |
| CDA | Module 1 | Normalizing comparisons using rates and per-unit measures | Not yet supported | – | – | – |  |
| CDA | Module 1 | Applying correlation to a business question | Actual Python execution | e | pd-eda, st-corr | – |  |
| CDA | Module 1 | Identifying misleading comparisons and alternative explanations | Not yet supported | – | – | – |  |
| CDA | Module 2 | Actual versus budget, target, and prior-period performance | Not yet supported | – | – | – |  |
| CDA | Module 2 | Absolute and percentage variance | Not yet supported | – | – | – |  |
| CDA | Module 2 | Segment contribution to overall variance | Not yet supported | – | – | – |  |
| CDA | Module 2 | Frequency distributions and exception patterns | Actual Python execution | e | st-freq | – |  |
| CDA | Module 2 | Root-cause investigation through segment breakdowns | Not yet supported | – | – | – |  |
| CDA | Module 2 | Defining practical exception thresholds | Not yet supported | – | – | – |  |
| CDA | Module 3 | Ranking products, branches, customers, and teams | Actual Python execution | e | kpi-business | – |  |
| CDA | Module 3 | Top-N and bottom-N analysis | Actual Python execution | e | pd-basics, kpi-business | – |  |
| CDA | Module 3 | Ranking within categories and handling ties | Actual Python execution | et | sql-analytic | – | RANK() window function |
| CDA | Module 3 | Contribution percentages and cumulative contribution | Actual Python execution | e | kpi-business | – |  |
| CDA | Module 3 | Percentile interpretation | Actual Python execution | etv | st-desc | Descriptive statistics |  |
| CDA | Module 3 | Communicating ranking limitations and small-sample effects | Not yet supported | – | – | – |  |
| CDA | Module 4 | Fixed costs, variable costs, revenue, and contribution margin | Actual Python execution | et | break-even | – |  |
| CDA | Module 4 | Break-even quantity and break-even revenue | Actual Python execution | et | break-even | – |  |
| CDA | Module 4 | Make-or-buy decision analysis | Not yet supported | – | – | – |  |
| CDA | Module 4 | Pricing and cost sensitivity | Actual Python execution | et | break-even | – |  |
| CDA | Module 4 | Comparing business scenarios | Actual Python execution | e | break-even | – | Price scenarios only |
| CDA | Module 4 | Hands-on profitability and break-even case study | Actual Python execution | e | break-even | – | Short example, not a full case study |
| CDA | Module 5 | Pareto principle and observed concentration | Actual Python execution | e | kpi-business | – |  |
| CDA | Module 5 | Preparing and sorting contribution data | Actual Python execution | e | kpi-business | – |  |
| CDA | Module 5 | Cumulative contribution calculations | Actual Python execution | e | kpi-business | – |  |
| CDA | Module 5 | Creating and interpreting a Pareto chart | Not yet supported | – | – | – | Table only; no Pareto chart |
| CDA | Module 5 | Prioritizing defects, delays, products, or customers | Not yet supported | – | – | – |  |
| CDA | Module 5 | Turning findings into operational actions without assuming every dataset follows 80/20 | Not yet supported | – | – | – |  |
| CDA | Module 6 | Preparing dates and selecting a consistent reporting frequency | Actual Python execution | e | pd-clean | – | Date conversion only |
| CDA | Module 6 | Month-on-month and year-on-year growth | Actual Python execution | e | kpi-business | – | Month-on-month only |
| CDA | Module 6 | Rolling averages and trend smoothing | Actual Python execution | etv | ts-forecast | Time-series forecasting & honest validation |  |
| CDA | Module 6 | Trend, seasonality, and unusual fluctuations | Actual Python execution | etv | ts-forecast | Time-series forecasting & honest validation |  |
| CDA | Module 6 | Comparing complete and incomplete reporting periods | Not yet supported | – | – | – |  |
| CDA | Module 6 | Communicating trend-based insights and limitations | Not yet supported | – | – | – |  |
| CDA | Module 7 | Gathering reporting requirements and identifying the audience | Not yet supported | – | – | – |  |
| CDA | Module 7 | KPI definitions, calculation rules, and metric ownership | Not yet supported | – | – | – |  |
| CDA | Module 7 | Designing recurring management reports and scorecards | Not yet supported | – | – | – |  |
| CDA | Module 7 | Writing a clear executive summary | Not yet supported | – | – | – |  |
| CDA | Module 7 | Connecting evidence to recommendations and next actions | Not yet supported | – | – | – |  |
| CDA | Module 7 | Presenting assumptions, caveats, and unanswered questions | Not yet supported | – | – | – |  |

### Advanced Data Analytics (CDM-ADA-134)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA | Module 1 | Structuring an analysis around a business decision | Not yet supported | – | – | – |  |
| CDA | Module 1 | KPI trees and drivers of performance | Not yet supported | – | – | – |  |
| CDA | Module 1 | Defining dataset grain and consistent calculation rules | Not yet supported | – | – | – |  |
| CDA | Module 1 | Assessing source reliability, validity, and coverage | Not yet supported | – | – | – |  |
| CDA | Module 1 | Checking completeness, uniqueness, and consistency | Actual Python execution | etv | pd-clean | – |  |
| CDA | Module 1 | Reconciling totals across source data and reports | Not yet supported | – | – | – |  |
| CDA | Module 1 | Maintaining a concise data dictionary and issue log | Not yet supported | – | – | – |  |
| CDA | Module 2 | Objectives, decision variables, and constraints | Not yet supported | – | – | – |  |
| CDA | Module 2 | Building a practical spreadsheet optimization model | Not yet supported | – | – | – | Excel is not replaced |
| CDA | Module 2 | Introduction to Excel Solver | Not yet supported | – | – | – |  |
| CDA | Module 2 | Resource allocation and production planning | Not yet supported | – | – | – |  |
| CDA | Module 2 | Pricing and contribution-based decisions | Not yet supported | – | – | – |  |
| CDA | Module 2 | Sensitivity to assumptions and constraints | Not yet supported | – | – | – |  |
| CDA | Module 2 | Interpreting and communicating an optimization recommendation | Not yet supported | – | – | – |  |
| CDA | Module 3 | Business use cases for regression | Actual Python execution | e | ml-linreg | – |  |
| CDA | Module 3 | Preparing data for Excel regression analysis | Not yet supported | – | – | – | Excel is not replaced |
| CDA | Module 3 | Interpreting coefficients and model fit | Actual Python execution | etv | ml-linreg | Correlation, covariance & regression line, Regression, residuals & over/underfitting |  |
| CDA | Module 3 | Residuals and introductory assumption checks | Interactive visualization | v | – | Regression, residuals & over/underfitting | Residuals are visualized; assumption checks are not |
| CDA | Module 3 | Identifying unreliable predictions and extrapolation | Interactive visualization | v | – | Regression, residuals & over/underfitting |  |
| CDA | Module 3 | Distinguishing prediction from causal explanation | Interactive visualization | v | – | Correlation, covariance & regression line |  |
| CDA | Module 3 | Sales promotion or demand-related case study | Not yet supported | – | – | – |  |
| CDA | Module 4 | Comparing decisions under uncertainty | Not yet supported | – | – | – |  |
| CDA | Module 4 | Best-case, base-case, and worst-case scenarios | Actual Python execution | e | break-even | – |  |
| CDA | Module 4 | One-variable and two-variable sensitivity tables | Actual Python execution | e | break-even | – | One-variable only |
| CDA | Module 4 | Expected value and simple decision trees | Not yet supported | – | – | – |  |
| CDA | Module 4 | Introductory Monte Carlo simulation through one guided example | Actual Python execution | etv | st-prob, st-sampling | Probability, Bayes & random variables |  |
| CDA | Module 4 | Documenting assumptions and uncertainty | Not yet supported | – | – | – |  |
| CDA | Module 4 | Presenting a decision recommendation and its limitations | Not yet supported | – | – | – |  |
| CDA | Module 5 | Structured tables and reliable formula references | Not yet supported | – | – | – | Excel is not replaced |
| CDA | Module 5 | XLOOKUP and practical INDEX-MATCH compatibility awareness | Actual Python execution | e | pd-merge | – | pandas lookup equivalent, not Excel |
| CDA | Module 5 | SUMIFS, COUNTIFS, IF, and IFERROR | Actual Python execution | e | pd-groupby, pd-basics | – | pandas equivalents, not Excel |
| CDA | Module 5 | Date and text functions for analytical preparation | Actual Python execution | e | py-strings, pd-clean | – | Python equivalents |
| CDA | Module 5 | FILTER, SORT, and UNIQUE in supported Excel versions | Actual Python execution | e | pd-basics | – | pandas equivalents |
| CDA | Module 5 | PivotTables, grouping, slicers, and calculated summaries | Actual Python execution | e | pd-groupby | – | groupby equivalent; no slicers |
| CDA | Module 5 | Power Query profiling, data types, missing values, and duplicates | Actual Python execution | etv | pd-clean | – | pandas equivalent |
| CDA | Module 5 | Merging, appending, pivoting, and unpivoting data | Actual Python execution | e | pd-merge | – | Merge only |
| CDA | Module 5 | Combining recurring files and refreshing analytical outputs | Not yet supported | – | – | – |  |
| CDA | Module 5 | Reconciling results after transformation | Not yet supported | – | – | – |  |

### Predictive Analytics with Machine Learning (CDM-PAM-140)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA | Module 1 | ML, AI, and the analyst’s role | Not yet supported | – | – | – |  |
| CDA | Module 1 | Regression, classification, and clustering | Interactive visualization | v | – | Regression, residuals & over/underfitting, Classification, thresholds & confusion matrix, K-means clustering |  |
| CDA | Module 1 | Supervised versus unsupervised learning | Interactive visualization | v | – | Regression, residuals & over/underfitting, K-means clustering |  |
| CDA | Module 1 | Defining the business problem, target, and unit of prediction | Interactive visualization | v | – | Pipelines: ML workflow, RAG & agents |  |
| CDA | Module 1 | Establishing a simple baseline | Actual Python execution | et | ml-workflow, ml-linreg | Regression, residuals & over/underfitting |  |
| CDA | Module 1 | Recognizing when rules or descriptive analysis are sufficient | Not yet supported | – | – | – |  |
| CDA | Module 2 | Features, target variables, and regression predictions | Actual Python execution | etv | ml-linreg | Regression, residuals & over/underfitting |  |
| CDA | Module 2 | Building and interpreting a regression model | Actual Python execution | etv | ml-linreg | Regression, residuals & over/underfitting |  |
| CDA | Module 2 | Comparing predictions against a baseline | Actual Python execution | et | ml-linreg | Regression, residuals & over/underfitting |  |
| CDA | Module 2 | MAE, RMSE, and model fit at an applied level | Actual Python execution | etv | ml-linreg | Regression, residuals & over/underfitting |  |
| CDA | Module 2 | Inspecting prediction errors | Interactive visualization | v | – | Regression, residuals & over/underfitting |  |
| CDA | Module 2 | Communicating forecast limitations and uncertainty | Not yet supported | – | – | – |  |
| CDA | Module 3 | Classification and predicted probabilities | Actual Python execution | etv | ml-logreg | Classification, thresholds & confusion matrix |  |
| CDA | Module 3 | Building a logistic regression model | Actual Python execution | et | ml-logreg | – |  |
| CDA | Module 3 | Probability thresholds and business trade-offs | Actual Python execution | etv | ml-logreg | Classification, thresholds & confusion matrix |  |
| CDA | Module 3 | Confusion matrix, precision, and recall | Actual Python execution | etv | ml-logreg | Classification, thresholds & confusion matrix |  |
| CDA | Module 3 | Accuracy limitations with imbalanced classes | Actual Python execution | etv | ml-logreg, ml-imbalance | Classification, thresholds & confusion matrix |  |
| CDA | Module 3 | Lead conversion or churn-related case study | Actual Python execution | e | ml-logreg | – | Churn example on synthetic data |
| CDA | Module 4 | Separating training and test data | Actual Python execution | et | ml-workflow | Pipelines: ML workflow, RAG & agents |  |
| CDA | Module 4 | Time-aware splitting for time-dependent data | Actual Python execution | etv | ts-forecast | Time-series forecasting & honest validation |  |
| CDA | Module 4 | Handling missing values and categorical features | Actual Python execution | et | ml-features | – |  |
| CDA | Module 4 | Feature scaling where required | Actual Python execution | etv | ml-features | K-means clustering |  |
| CDA | Module 4 | Overfitting, underfitting, and cross-validation concepts | Actual Python execution | etv | ml-cv-fit | Regression, residuals & over/underfitting |  |
| CDA | Module 4 | Target leakage and inappropriate future information | Actual Python execution | e | ml-workflow | Time-series forecasting & honest validation |  |
| CDA | Module 4 | Applying preprocessing without contaminating the test set | Actual Python execution | et | ml-workflow | – |  |
| CDA | Module 5 | Business segmentation and unsupervised learning | Actual Python execution | etv | ml-kmeans | K-means clustering |  |
| CDA | Module 5 | Selecting suitable features and scaling inputs | Actual Python execution | etv | ml-kmeans | K-means clustering |  |
| CDA | Module 5 | Building a K-means clustering model | Actual Python execution | et | ml-kmeans | – |  |
| CDA | Module 5 | Introductory selection of cluster count | Actual Python execution | etv | ml-kmeans | K-means clustering |  |
| CDA | Module 5 | Profiling clusters using business characteristics | Actual Python execution | e | ml-kmeans | – |  |
| CDA | Module 5 | Evaluating usefulness and stability of segments | Not yet supported | – | – | – |  |
| CDA | Module 6 | How decision trees split data | Interactive visualization | v | – | Decision tree & K-nearest neighbours |  |
| CDA | Module 6 | Building a classification or regression tree | Actual Python execution | et | ml-knn-tree | – | Classification only |
| CDA | Module 6 | Tree depth, complexity, and overfitting | Actual Python execution | etv | ml-knn-tree | Decision tree & K-nearest neighbours |  |
| CDA | Module 6 | Interpreting rules and feature importance | Actual Python execution | e | ml-knn-tree | – | Rules via export_text |
| CDA | Module 6 | Brief demonstration of a tree ensemble | Actual Python execution | e | ml-ensembles | – |  |
| CDA | Module 6 | Comparing a tree-based result with a simple baseline | Actual Python execution | e | ml-ensembles, ml-knn-tree | – |  |
| CDA | Module 7 | Selecting metrics that match business costs | Interactive visualization | v | – | Classification, thresholds & confusion matrix |  |
| CDA | Module 7 | Comparing models on the same evaluation data | Actual Python execution | e | ml-ensembles | – |  |
| CDA | Module 7 | Class imbalance and false-positive/false-negative trade-offs | Actual Python execution | etv | ml-imbalance | Classification, thresholds & confusion matrix |  |
| CDA | Module 7 | Explaining model drivers at an introductory level | Actual Python execution | e | ml-importance | – |  |
| CDA | Module 7 | Recognizing that importance does not establish causality | Actual Python execution | e | ml-importance | – | Stated in the example output |
| CDA | Module 7 | Checking performance across relevant segments | Actual Python execution | e | ml-importance | – |  |
| CDA | Module 7 | Documenting evaluation findings and limitations | Not yet supported | – | – | – |  |
| CDA | Module 8 | Turning model output into an actionable report | Not yet supported | – | – | – |  |
| CDA | Module 8 | Combining predictions with business rules and human review | Not yet supported | – | – | – |  |
| CDA | Module 8 | Cost-benefit interpretation of a proposed action | Not yet supported | – | – | – |  |
| CDA | Module 8 | Documenting inputs, assumptions, and intended use | Not yet supported | – | – | – |  |
| CDA | Module 8 | Monitoring input quality and predictive performance | Not yet supported | – | – | – |  |
| CDA | Module 8 | Preparing a concise model summary and handover | Not yet supported | – | – | – |  |
| CDA | Module 8 | Presenting a recommendation to a non-technical audience | Not yet supported | – | – | – |  |

### AI Foundation (CDM-AIF-128)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| AIE | Module 1 | Predictive ML, deep learning, foundation models, and agents | Not yet supported | – | – | – |  |
| AIE | Module 1 | Rules versus ML versus LLM applications: practical tradeoffs | Not yet supported | – | – | – |  |
| AIE | Module 1 | Build, adapt, or integrate; quality, latency, cost, and privacy constraints | Not yet supported | – | – | – |  |
| AIE | Module 2 | Models, data sources, APIs, retrieval, tools, and application interfaces | Interactive visualization | v | – | Pipelines: ML workflow, RAG & agents | RAG and agent architecture diagrams |
| AIE | Module 2 | Hosted versus open-weight models and deployment choices | Not yet supported | – | – | – |  |
| AIE | Module 2 | Scope, acceptance criteria, and measurable business outcomes | Not yet supported | – | – | – |  |
| AIE | Module 3 | Baselines, held-out evaluation, uncertainty, bias, and failure analysis | Actual Python execution | e | ml-workflow, ml-importance | – | Baselines and held-out evaluation; bias analysis is limited to subgroup accuracy |
| AIE | Module 3 | Prompt injection, data leakage, permission boundaries, and human approvals | Guided simulation | s | agent-mini | – | Approval gate in a scripted agent only |
| AIE | Module 3 | Model/data licensing, sensitive data, and governance principles | Not yet supported | – | – | – |  |
| AIE | Module 4 | Python project environment, SDKs, API keys, and dependency checks | Actual Python execution | e | py-env, py-env-secrets | – |  |
| AIE | Module 4 | Requirements discovery and a simple AI architecture exercise | Not yet supported | – | – | – |  |
| AIE | Module 4 | Model selection, test cases, risk controls, and an implementation plan | Not yet supported | – | – | – |  |

### Artificial Intelligence Associate (CDM-AIA-129)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| AIE | Module 1 | Layers, activations, losses, forward propagation, and backpropagation intuition | Actual Python execution | etv | dl-nn-numpy | Neural network | NumPy network; PyTorch is not available |
| AIE | Module 1 | Optimisers, learning rates, and gradient-based learning | Actual Python execution | etv | st-gd, dl-nn-numpy | Gradient descent, vectors & similarity, Neural network |  |
| AIE | Module 1 | Underfitting, overfitting, and regularisation | Actual Python execution | etv | ml-cv-fit | Regression, residuals & over/underfitting | Regularisation techniques are not demonstrated |
| AIE | Module 2 | Tensors, automatic differentiation, datasets, and data loaders | Not yet supported | – | – | – | PyTorch is not available in the browser runtime; NumPy arrays are the nearest equivalent |
| AIE | Module 2 | A compact training and validation loop | Actual Python execution | et | dl-nn-numpy | – | Training loop in NumPy; no validation split |
| AIE | Module 2 | CPU/GPU use, reproducibility, and checkpoints | Not yet supported | – | – | – |  |
| AIE | Module 3 | Training diagnostics, validation curves, and error analysis | Interactive visualization | v | ml-cv-fit | Neural network | Loss curve in the neural-network lab |
| AIE | Module 3 | Dropout, normalisation, and introductory mixed-precision concepts | Not yet supported | – | – | – |  |
| AIE | Module 3 | Transfer learning and adapting pretrained models | Not yet supported | – | – | – |  |
| AIE | Module 4 | Train or adapt a small model using a supplied scaffold | Not yet supported | – | – | – |  |
| AIE | Module 4 | Compare with a simple baseline and inspect failure cases | Not yet supported | – | – | – |  |
| AIE | Module 4 | Save, reload, and run inference with recorded dependencies | Not yet supported | – | – | – |  |

### Computer Vision Engineer (CDM-CVE-146)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| AIE | Module 1 | Image representation, preprocessing, augmentation, and dataset splits | Actual Python execution | etv | cv-numpy | Images, convolution & IoU |  |
| AIE | Module 1 | CNN and vision-transformer concepts | Interactive visualization | v | – | Images, convolution & IoU | Convolution only; no trained CNN or vision transformer |
| AIE | Module 1 | Pretrained image classification with a guided transfer-learning example | Not yet supported | – | – | – |  |
| AIE | Module 2 | Bounding boxes, annotations, IoU, and precision/recall/mAP | Actual Python execution | etv | cv-numpy | Images, convolution & IoU, Classification, thresholds & confusion matrix | IoU is interactive; mAP is not covered |
| AIE | Module 2 | Guided object detection using a pretrained YOLO model | Not yet supported | – | – | – |  |
| AIE | Module 2 | Segmentation concepts, model selection, and annotation quality | Not yet supported | – | – | – |  |
| AIE | Module 3 | OCR, page layout, tables, and structured extraction | Not yet supported | – | – | – |  |
| AIE | Module 3 | Vision-language models for document/image questions | Not yet supported | – | – | – |  |
| AIE | Module 3 | Extraction validation, provenance, and sensitive-document handling | Not yet supported | – | – | – |  |
| AIE | Module 4 | Guided inference pipeline using a pretrained model | Not yet supported | – | – | – |  |
| AIE | Module 4 | Error analysis, domain shift, and robustness checks | Not yet supported | – | – | – |  |
| AIE | Module 4 | Latency, batching, compute constraints, and API integration concepts | Not yet supported | – | – | – |  |

### Natural Language Processing (CDM-NLP-147)

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| AIE | Module 1 | Text cleaning, regex, tokenisation, and TF-IDF as a baseline | Actual Python execution | etv | nlp-text | Tokens, TF-IDF & attention |  |
| AIE | Module 1 | Contextual embeddings, semantic similarity, and pretrained text models | Actual Python execution | e | nlp-text | Tokens, TF-IDF & attention | TF-IDF similarity only; no contextual embeddings or pretrained models |
| AIE | Module 1 | Attention, encoder/decoder architectures, and transformer intuition | Interactive visualization | sv | nlp-attn | Tokens, TF-IDF & attention | Toy hand-made vectors, not a trained transformer |
| AIE | Module 1 | Classification/extraction evaluation, including multilingual considerations | Not yet supported | – | – | – |  |
| AIE | Module 2 | Hosted model APIs and open-weight inference options | Not yet supported | – | – | – | No LLM or network call is available in this runtime |
| AIE | Module 2 | Prompt specifications, few-shot examples, context limits, and model selection | Not yet supported | – | – | – |  |
| AIE | Module 2 | Structured outputs, schema validation, streaming, and tool/function calling | Guided simulation | s | llm-structured, agent-mini | – | Schema validation is real; the model is a scripted stand-in |
| AIE | Module 2 | Rate limits, retries, token usage, and basic cost controls | Guided simulation | s | llm-structured, agent-mini | – | Retry logic only; no token counting |
| AIE | Module 3 | Parsing, chunking, metadata, embeddings, and vector storage with PostgreSQL and pgvector | Actual Python execution | es | rag-mini | Pipelines: ML workflow, RAG & agents, Tokens, TF-IDF & attention | Chunking and TF-IDF vectors are real; no neural embeddings or pgvector |
| AIE | Module 3 | Semantic versus keyword/hybrid search and reranking concepts | Interactive visualization | v | – | Pipelines: ML workflow, RAG & agents | Reranking step shown in the pipeline lab |
| AIE | Module 3 | Grounded responses, citations, abstention, and document updates | Actual Python execution | es | rag-mini | Pipelines: ML workflow, RAG & agents | Citations and abstention are real; the answer is an extracted sentence, not an LLM response; document updates are not shown |
| AIE | Module 3 | Retrieval/answer evaluation and access-aware retrieval principles | Not yet supported | – | – | – |  |
| AIE | Module 4 | Fixed workflows versus agents; start with the simplest effective design | Interactive visualization | v | – | Pipelines: ML workflow, RAG & agents |  |
| AIE | Module 4 | Tools, state, context, memory, routing, and stopping conditions | Interactive visualization | sv | agent-mini | Pipelines: ML workflow, RAG & agents | Scripted policy, no LLM |
| AIE | Module 4 | Agentic workflow orchestration using LangGraph, alongside direct SDK concepts | Not yet supported | – | – | – | LangGraph is not available |
| AIE | Module 4 | MCP fundamentals, permissions, approvals, retries, and safe repeated-action handling | Guided simulation | s | agent-mini | – | Approvals and retries only; MCP is not covered |
| AIE | Module 5 | Held-out evaluation sets, regression tests, and task-success measures | Not yet supported | – | – | – |  |
| AIE | Module 5 | Retrieval failures, hallucinations, tool errors, and human review | Not yet supported | – | – | – |  |
| AIE | Module 5 | Prompt injection, data leakage, tracing, and feedback | Not yet supported | – | – | – |  |
| AIE | Module 5 | Prompting versus RAG versus fine-tuning; LoRA/QLoRA and quantisation overview | Not yet supported | – | – | – |  |
| AIE | Module 6 | Integrate a prepared RAG/agent application with a FastAPI endpoint | Guided simulation | s | deploy | – | Validation only; no FastAPI |
| AIE | Module 6 | Guided containerisation/deployment demonstration and environment/secrets handling | Actual Python execution | e | py-env-secrets | – | Secrets handling only |
| AIE | Module 6 | Basic quality, latency, cost, and reliability checks | Not yet supported | – | – | – |  |
| AIE | Module 6 | Customer acceptance criteria, demonstration, documentation, and handover | Not yet supported | – | – | – |  |

### Bonus courses: Applied AI Tools, Prompt Engineering, Agentic AI Associate (CDM-AAT-601 · CDM-PEN-602 · CDM-AAI-603) — bonus course

| Programme | Module | Topic | Status | How | Examples | Labs | Note |
|---|---|---|---|---|---|---|---|
| CDA/CDS/AIE | Applied AI Tools (ChatGPT, Claude, Perplexity, Gemini, Midjourney, Canva AI, HeyGen, Pictory, GitHub Copilot, Notion AI) | Third-party AI product tools and their assignments | Not yet supported | – | – | – | Product tutorials are outside PyLens |
| CDA/CDS/AIE | Prompt Engineering | Zero-shot vs few-shot, role prompting, chain-of-thought, templates, output format | Not yet supported | – | – | – | Prompting is taught with real models; none is called here |
| CDA/CDS/AIE | Prompt Engineering | Controlling tone, style and output format | Guided simulation | s | llm-structured | – | Schema-checked output with a stand-in model |
| CDA/CDS/AIE | Certified Agentic AI Associate | Core components: Goals, Planning, Memory, Actions | Interactive visualization | sv | agent-mini | Pipelines: ML workflow, RAG & agents | Scripted agent |
| CDA/CDS/AIE | Certified Agentic AI Associate | Workflow design: chaining, iteration, refinement | Guided simulation | s | agent-mini | – | Scripted loop with tools and retries; no LLM |
| CDA/CDS/AIE | Certified Agentic AI Associate | Multi-agent systems and orchestration concepts | Not yet supported | – | – | – |  |
| CDA/CDS/AIE | Certified Agentic AI Associate | Risk, validation and responsible AI usage | Guided simulation | s | agent-mini | – | Approval gates only |

