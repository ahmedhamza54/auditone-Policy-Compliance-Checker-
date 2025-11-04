import sqlite3

from fastapi import FastAPI,Request
from starlette.middleware.cors import CORSMiddleware

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
allow_credentials=True,
    allow_methods=["*"],
)

def init_db():

    connection = sqlite3.connect('auditone.db')
    connection.row_factory = sqlite3.Row

    cursor = connection.cursor()

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS policies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        attribute TEXT,
        condition TEXT,
        value TEXT
    )
    ''')

    cursor.execute('''
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT,
        age INTEGER,
        department TEXT,
        access_level TEXT
    )
    ''')
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        policy_id INTEGER,
        user_value TEXT,
        passed TEXT,
        FOREIGN KEY(user_id) REFERENCES users(id),
        FOREIGN KEY(policy_id) REFERENCES policies(id)
    )
    ''')
    return connection

def map_policies_and_users(policies,users,cursor):
    #with open('policies.json', 'r') as f:
    #   policies = json.load(f)
    for p in policies:
        cursor.execute(
            'INSERT INTO policies (name, attribute, condition, value) VALUES (?, ?, ?, ?)',
            (p['name'], p['attribute'], p['condition'], str(p['value']))
        )

    #with open('users.json', 'r') as f:
    #   users = json.load(f)
    for user in users:
        cursor.execute(
            'INSERT INTO users (username, age, department, access_level) VALUES (?, ?, ?, ?)',
            (user['username'], user['age'], user['department'], user['access_level'])
        )

def get_policies(cursor):
    cursor.execute('SELECT * FROM policies')
    print("Policies:")
    rows = cursor.fetchall()
    for row in rows:
        print(dict(row))

def get_users(cursor):
    cursor.execute('SELECT * FROM users')
    print("Users:")
    rows = cursor.fetchall()
    for row in rows:
        print(dict(row))

def startswith(value, target):
    return str(value).startswith(str(target))

def endswith(value, target):
    return str(value).endswith(str(target))

def contains(value, target):
    return str(target) in str(value)

def greater_than(value, target):
    try:
        return float(value) > float(target)
    except (ValueError, TypeError):
        return False

def greater_than_equals(value, target):
    try:
        return float(value) >= float(target)
    except (ValueError, TypeError):
        return False

def less_than(value, target):
    try:
        return float(value) < float(target)
    except (ValueError, TypeError):
        return False

def less_than_equals(value, target):
    try:
        return float(value) <= float(target)
    except (ValueError, TypeError):
        return False

def equals(value, target):
    return value == target

def not_equals(value, target):
    return value != target

def length_equals(value, target_len):
    return len(str(value)) == int(target_len)

def length_less_than_equals(value, target_len):
    return len(str(value)) <= int(target_len)

condition_functions = {
    "startswith": startswith,
    "endswith": endswith,
    "contains": contains,
    "greater_than": greater_than,
    "greater_than_equals": greater_than_equals,
    "less_than": less_than,
    "less_than_equals": less_than_equals,
    "equals": equals,
    "not_equals": not_equals,
    "length_less_than_equals": length_less_than_equals,
}
#retults

def evaluate_results(cursor):

    users = cursor.execute('SELECT * FROM users').fetchall()
    policies = cursor.execute('SELECT * FROM policies').fetchall()

    for u in users:
        for p in policies:
            # incase the attribute didnt exist in the user's fields
            if p['attribute'] in u.keys():
                val = u[p['attribute']]
            else:
                val = None
            func = condition_functions[p['condition']]
            passed = func(val, p['value'])
            cursor.execute(
                '''INSERT INTO results (user_id, policy_id, user_value, passed) VALUES (?, ?, ?, ?)''',
                (u['id'], p['id'], str(val), "yes" if passed else "no")
            )

@app.post("/evaluate")
async def evaluate_policies(request: Request):
    payload = await request.json()
    policies = payload.get("policies", [])
    users = payload.get("users", [])

    connection = init_db()
    cursor = connection.cursor()

    map_policies_and_users(policies, users, cursor)
    evaluate_results(cursor)
    get_users(cursor)
    get_policies(cursor)
    print("Results:")
    cursor.execute('SELECT * FROM results')
    rows = cursor.fetchall()
    for r in rows:
        print(dict(r))

    return {"results": rows}

    connection.close()
