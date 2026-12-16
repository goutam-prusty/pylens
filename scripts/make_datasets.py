"""Generates the SYNTHETIC teaching datasets in public/datasets (deterministic, seeded; no real people or companies)."""
import csv, json, math, random, pathlib
out = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'datasets'; out.mkdir(parents=True, exist_ok=True)
r = random.Random(7)
def w(name, header, rows):
    with open(out / name, 'w', newline='') as f:
        c = csv.writer(f); c.writerow(header); c.writerows(rows)
# orders: deliberately messy (2 missing units, 1 exact duplicate, 1 outlier, units as text elsewhere is avoided)
regions, products = ['North', 'South', 'East', 'West'], {'Pen': 2.5, 'Notebook': 6.0, 'Bag': 24.0, 'Lamp': 18.0}
rows = []
for i in range(1, 37):
    p = r.choice(list(products)); m = (i - 1) // 3 + 1
    rows.append([1000 + i, f'2025-{(m - 1) % 12 + 1:02d}-{r.randint(1, 28):02d}', r.choice(regions), p, r.randint(1, 20), products[p], r.randint(1, 12)])
rows[4][4] = ''; rows[11][4] = ''; rows[20][4] = 400; rows.append(list(rows[7]))
w('orders.csv', ['order_id', 'date', 'region', 'product', 'units', 'unit_price', 'customer_id'], rows)
# employees
names = ['Asha', 'Ravi', 'Meera', 'John', 'Lina', 'Omar', 'Priya', 'Zoe', 'Ken', 'Sara', 'Tom', 'Uma']
deps = ['Sales', 'IT', 'HR', 'Finance']
emp = []
for i, n in enumerate(names):
    d = deps[i % 4]; base = {'Sales': 32000, 'IT': 52000, 'HR': 36000, 'Finance': 46000}[d]
    emp.append([n, d, base + r.randint(-4000, 9000) + i * 500, r.randint(1, 15), '' if i == 5 else r.randint(23, 55)])
w('employees.csv', ['name', 'department', 'salary', 'years', 'age'], emp)
dept = [['Sales', 'Mumbai'], ['IT', 'Bengaluru'], ['HR', 'Delhi'], ['Finance', 'Pune']]
w('departments.csv', ['department', 'city'], dept)
# customers (churn): logistic relation + noise
cust = []
for i in range(1, 161):
    tenure = r.randint(1, 60); charge = round(r.uniform(20, 110), 1); calls = r.choices(range(0, 8), weights=[30, 25, 18, 12, 7, 4, 3, 1])[0]
    plan = r.choice(['basic', 'plus', 'pro']); z = -0.9 - 0.05 * tenure + 0.025 * charge + 0.45 * calls + (0.4 if plan == 'basic' else 0)
    cust.append([i, tenure, charge, calls, plan, 1 if r.random() < 1 / (1 + math.exp(-z)) else 0])
cust[9][2] = ''; cust[40][1] = ''
w('customers.csv', ['customer_id', 'tenure_months', 'monthly_charge', 'support_calls', 'plan', 'churned'], cust)
# housing: linear + noise
h = []
for i in range(80):
    a = r.randint(35, 160); rooms = max(1, round(a / 35 + r.uniform(-0.6, 0.6))); age = r.randint(0, 40)
    h.append([a, rooms, age, round(1.2 * a * 10 + 5 * rooms * 10 - 1.5 * age * 10 + r.gauss(0, 60) + 40)])
w('housing.csv', ['area_sqm', 'rooms', 'age_years', 'price_lakh'], h)
# monthly series: trend + yearly season + noise
m = []
for t in range(48):
    m.append([f'{2022 + t // 12}-{t % 12 + 1:02d}', round(200 + 3.2 * t + 40 * math.sin(2 * math.pi * (t % 12) / 12) + r.gauss(0, 8), 1)])
w('monthly_sales.csv', ['month', 'sales'], m)
json.dump([{'id': 'd1', 'title': 'Refund policy', 'text': 'Customers can request a refund within 30 days of purchase. Refunds are paid to the original payment method within 5 business days.'},
           {'id': 'd2', 'title': 'Shipping times', 'text': 'Standard shipping takes 3 to 5 business days. Express shipping takes 1 to 2 business days and costs extra.'},
           {'id': 'd3', 'title': 'Password reset', 'text': 'To reset a password, open Settings, choose Security, and select Reset password. A reset link is sent by email and expires after 1 hour.'},
           {'id': 'd4', 'title': 'Data privacy', 'text': 'We store personal data only to provide the service. Customers can ask for their data to be deleted at any time.'}],
          open(out / 'docs.json', 'w'), indent=1)
json.dump({'city': 'Pune', 'temp_c': 31.5, 'readings': [{'hour': 9, 'temp_c': 28.0}, {'hour': 12, 'temp_c': 33.0}], 'source': 'prepared sample'}, open(out / 'api_response.json', 'w'), indent=1)
print('ok', sorted(p.name for p in out.iterdir()))
