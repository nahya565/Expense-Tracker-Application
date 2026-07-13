from django.db import models

class User(models.Model):
    user_id = models.IntegerField(primary_key=True)
    full_name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    phone = models.CharField(max_length=20)
    password = models.CharField(max_length=255)
    city = models.CharField(max_length=100)

    def save(self, *args, **kwargs):
        if not self.user_id:
            last = User.objects.all().order_by('user_id').last()
            self.user_id = max(101, (last.user_id + 1) if last else 101)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.full_name

class Income(models.Model):
    income_id = models.IntegerField(primary_key=True)
    user_name = models.CharField(max_length=255)
    source = models.CharField(max_length=255)
    amount = models.FloatField()
    received_date = models.DateField()
    description = models.TextField(blank=True, null=True)

    def save(self, *args, **kwargs):
        if not self.income_id:
            last = Income.objects.all().order_by('income_id').last()
            self.income_id = max(201, (last.income_id + 1) if last else 201)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user_name} - {self.source}: {self.amount}"

class Expense(models.Model):
    expense_id = models.IntegerField(primary_key=True)
    user_name = models.CharField(max_length=255)
    category = models.CharField(max_length=255)
    amount = models.FloatField()
    expense_date = models.DateField()
    payment_method = models.CharField(max_length=50) # Cash, UPI, Debit Card, Credit Card, Net Banking
    description = models.TextField(blank=True, null=True)

    def save(self, *args, **kwargs):
        if not self.expense_id:
            last = Expense.objects.all().order_by('expense_id').last()
            self.expense_id = max(301, (last.expense_id + 1) if last else 301)
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user_name} - {self.category}: {self.amount}"

class Category(models.Model):
    category_id = models.IntegerField(primary_key=True)
    category_name = models.CharField(max_length=255, unique=True)
    monthly_limit = models.FloatField()
    description = models.TextField(blank=True, null=True)

    def save(self, *args, **kwargs):
        if not self.category_id:
            last = Category.objects.all().order_by('category_id').last()
            self.category_id = max(401, (last.category_id + 1) if last else 401)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.category_name

class Budget(models.Model):
    budget_id = models.IntegerField(primary_key=True)
    user_name = models.CharField(max_length=255)
    month = models.CharField(max_length=50) # e.g. "July 2026"
    total_income = models.FloatField(default=0.0)
    total_expense = models.FloatField(default=0.0)
    savings = models.FloatField(default=0.0)
    budget_status = models.CharField(max_length=50, default="Under Budget")

    def save(self, *args, **kwargs):
        if not self.budget_id:
            last = Budget.objects.all().order_by('budget_id').last()
            self.budget_id = max(501, (last.budget_id + 1) if last else 501)
        self.savings = self.total_income - self.total_expense
        # Budget status is determined by expenses relative to total_income or category limits.
        # Standard: Over Budget if total_expense > total_income
        if self.total_expense > self.total_income:
            self.budget_status = "Over Budget"
        else:
            self.budget_status = "Under Budget"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user_name} - {self.month}: {self.budget_status}"
