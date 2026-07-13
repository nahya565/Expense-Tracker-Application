import os
import sys
import django
from pathlib import Path
from datetime import datetime

# Setup Django Environment
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'Backend.settings')
django.setup()

from Backend.db import User, Income, Expense, Category, Budget

def populate():
    print("Populating testing database with sample data...")

    # Clear existing data to prevent duplicates during testing
    User.objects.all().delete()
    Income.objects.all().delete()
    Expense.objects.all().delete()
    Category.objects.all().delete()
    Budget.objects.all().delete()

    # 1. Create User
    user = User(
        user_id=101,
        full_name="Rahul Sharma",
        email="rahul@gmail.com",
        phone="9876543210",
        password="rahul123",
        city="Hyderabad"
    )
    user.save()
    print(f"Created User: {user.full_name} (ID: {user.user_id})")

    # 2. Create Category
    category = Category(
        category_id=401,
        category_name="Food",
        monthly_limit=8000.0,
        description="Daily meals and dining"
    )
    category.save()
    print(f"Created Category: {category.category_name} (ID: {category.category_id})")

    # 3. Create Income
    income = Income(
        income_id=201,
        user_name="Rahul Sharma",
        source="Salary",
        amount=60000.0,
        received_date=datetime.strptime("2026-07-01", "%Y-%m-%d").date(),
        description="Monthly Salary"
    )
    income.save()
    print(f"Created Income: {income.source} (ID: {income.income_id})")

    # 4. Create Expense
    expense = Expense(
        expense_id=301,
        user_name="Rahul Sharma",
        category="Food",
        amount=450.0,
        expense_date=datetime.strptime("2026-07-05", "%Y-%m-%d").date(),
        payment_method="UPI",
        description="Lunch at Restaurant"
    )
    expense.save()
    print(f"Created Expense: {expense.category} (ID: {expense.expense_id})")

    # 5. Create Budget (using exact figures from the prompt: total_expense=35000, savings=25000, status=Under Budget)
    budget = Budget(
        budget_id=501,
        user_name="Rahul Sharma",
        month="July 2026",
        total_income=60000.0,
        total_expense=35000.0,
        savings=25000.0,
        budget_status="Under Budget"
    )
    # Save using standard super().save() bypass if our custom save overrides, 
    # but let's make sure it doesn't get overwritten immediately.
    # Actually, in db.py, Budget.save() computes self.savings = self.total_income - self.total_expense
    # which is 60000 - 35000 = 25000 (matches perfectly!)
    # and total_expense (35000) <= total_income (60000), which sets budget_status = "Under Budget" (matches perfectly!)
    budget.save()
    print(f"Created Budget: {budget.month} (ID: {budget.budget_id})")

    print("Database population completed successfully!")

if __name__ == '__main__':
    populate()
