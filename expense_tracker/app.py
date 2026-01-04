from flask import Flask, render_template, request, redirect, url_for
import json
import os
from datetime import datetime

app = Flask(__name__)
DB_FILE = 'database.json'

# --- File Handling (Database) ---
def load_db():
    if not os.path.exists(DB_FILE):
        return {"users": [], "transactions": [], "budget": 50000}
    with open(DB_FILE, 'r') as f:
        return json.load(f)

def save_db(data):
    with open(DB_FILE, 'w') as f:
        json.dump(data, f, indent=4)

# --- Routes ---

@app.route('/')
def home():
    return render_template('home.html')

@app.route('/login')
def login():
    return render_template('login.html')

@app.route('/signup')
def signup():
    return render_template('signup.html')

@app.route('/dashboard')
def dashboard():
    data = load_db()
    transactions = data.get('transactions', [])
    budget = data.get('budget', 50000)
    
    # Calculate Totals
    total_spent = sum(t['amount'] for t in transactions if t['type'] == 'expense')
    total_income = sum(t['amount'] for t in transactions if t['type'] == 'income')
    remaining = budget - total_spent
    
    return render_template('dashboard.html', 
                           budget=budget, 
                           spent=total_spent, 
                           remaining=remaining, 
                           income=total_income,
                           recent=transactions[-5:]) # Show last 5

@app.route('/transactions', methods=['GET', 'POST'])
def transactions():
    data = load_db()
    
    if request.method == 'POST':
        # Handle the Add Expense Form
        new_transaction = {
            "id": len(data['transactions']) + 1,
            "date": request.form.get('date'),
            "desc": request.form.get('desc'),
            "category": request.form.get('category'),
            "amount": float(request.form.get('amount')),
            "type": request.form.get('type')
        }
        data['transactions'].append(new_transaction)
        save_db(data)
        return redirect(url_for('transactions'))

    return render_template('transactions.html', transactions=data['transactions'])

@app.route('/reports')
def reports():
    data = load_db()
    txns = data['transactions']
    
    # Prepare Data for Charts (Group by Category)
    category_totals = {}
    for t in txns:
        if t['type'] == 'expense':
            cat = t['category']
            category_totals[cat] = category_totals.get(cat, 0) + t['amount']
            
    return render_template('reports.html', 
                           labels=list(category_totals.keys()), 
                           values=list(category_totals.values()))

if __name__ == '__main__':
    app.run(debug=True)