# Re-export models from db.py so Django registers them correctly
from .db import User, Income, Expense, Category, Budget
