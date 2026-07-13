from django.shortcuts import render
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from datetime import datetime
from rest_framework import serializers
from .db import User, Income, Expense, Category, Budget

# =====================================================================
# Serializers
# =====================================================================
class UserSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(required=False)
    class Meta:
        model = User
        fields = '__all__'

class IncomeSerializer(serializers.ModelSerializer):
    income_id = serializers.IntegerField(required=False)
    class Meta:
        model = Income
        fields = '__all__'

class ExpenseSerializer(serializers.ModelSerializer):
    expense_id = serializers.IntegerField(required=False)
    class Meta:
        model = Expense
        fields = '__all__'

class CategorySerializer(serializers.ModelSerializer):
    category_id = serializers.IntegerField(required=False)
    class Meta:
        model = Category
        fields = '__all__'

class BudgetSerializer(serializers.ModelSerializer):
    budget_id = serializers.IntegerField(required=False)
    class Meta:
        model = Budget
        fields = '__all__'

# =====================================================================
# Budget Recalculation Helpers
# =====================================================================
def recalculate_user_budget_for_month(user_name, date_val):
    if not user_name:
        return
    
    if isinstance(date_val, str):
        try:
            date_obj = datetime.strptime(date_val.split('T')[0], "%Y-%m-%d").date()
        except ValueError:
            return
    else:
        date_obj = date_val

    month_str = date_obj.strftime("%B %Y")
    year = date_obj.year
    month = date_obj.month

    # Total income for user in this month
    incomes = Income.objects.filter(user_name=user_name, received_date__year=year, received_date__month=month)
    total_income = sum(inc.amount for inc in incomes)

    # Total expenses for user in this month
    expenses = Expense.objects.filter(user_name=user_name, expense_date__year=year, expense_date__month=month)
    total_expense = sum(exp.amount for exp in expenses)

    savings = total_income - total_expense
    budget_status = "Over Budget" if total_expense > total_income else "Under Budget"

    # Also check if any individual category's monthly limit is breached
    # by calculating sum of expenses in that category for this month
    # and comparing it to category's limit.
    for exp in expenses:
        cat_name = exp.category
        cat = Category.objects.filter(category_name__iexact=cat_name).first()
        if cat:
            cat_expenses = sum(e.amount for e in expenses if e.category.lower() == cat_name.lower())
            if cat_expenses > cat.monthly_limit:
                budget_status = "Over Budget"
                break

    # Get or create Budget record
    budget, created = Budget.objects.get_or_create(
        user_name=user_name,
        month=month_str,
        defaults={
            'total_income': total_income,
            'total_expense': total_expense,
            'savings': savings,
            'budget_status': budget_status
        }
    )
    if not created:
        budget.total_income = total_income
        budget.total_expense = total_expense
        budget.savings = savings
        budget.budget_status = budget_status
        budget.save()

# =====================================================================
# Module 1 – User Management APIs
# =====================================================================
@api_view(['POST'])
def add_user(request):
    serializer = UserSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_users(request):
    email = request.query_params.get('email')
    if email:
        users = User.objects.filter(email=email)
    else:
        users = User.objects.all()
    serializer = UserSerializer(users, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def update_user(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Cache user name for recalculation if name changes
    old_full_name = user.full_name

    serializer = UserSerializer(user, data=request.data, partial=True)
    if serializer.is_valid():
        updated_user = serializer.save()
        
        # If user's name is updated, sync income, expense, and budget user names
        new_full_name = updated_user.full_name
        if old_full_name != new_full_name:
            Income.objects.filter(user_name=old_full_name).update(user_name=new_full_name)
            Expense.objects.filter(user_name=old_full_name).update(user_name=new_full_name)
            
            # Recalculate budgets for old and new names
            old_budgets = Budget.objects.filter(user_name=old_full_name)
            for b in old_budgets:
                recalculate_user_budget_for_month(new_full_name, datetime.strptime(b.month, "%B %Y").date())
            old_budgets.delete()

        return Response(serializer.data, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def delete_user(request, pk):
    try:
        user = User.objects.get(pk=pk)
    except User.DoesNotExist:
        return Response({'error': 'User not found'}, status=status.HTTP_404_NOT_FOUND)
    
    user.delete()
    return Response({'message': 'User deleted successfully'}, status=status.HTTP_200_OK)


# =====================================================================
# Module 2 – Income Management APIs
# =====================================================================
@api_view(['POST'])
def add_income(request):
    serializer = IncomeSerializer(data=request.data)
    if serializer.is_valid():
        income = serializer.save()
        recalculate_user_budget_for_month(income.user_name, income.received_date)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_income(request):
    user_name = request.query_params.get('user_name')
    if user_name:
        incomes = Income.objects.filter(user_name=user_name)
    else:
        incomes = Income.objects.all()
    serializer = IncomeSerializer(incomes, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def update_income(request, pk):
    try:
        income = Income.objects.get(pk=pk)
    except Income.DoesNotExist:
        return Response({'error': 'Income record not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Store old variables for recalculation
    old_user_name = income.user_name
    old_date = income.received_date

    serializer = IncomeSerializer(income, data=request.data, partial=True)
    if serializer.is_valid():
        updated_income = serializer.save()
        
        # Recalculate for original and new months/users
        recalculate_user_budget_for_month(old_user_name, old_date)
        if old_user_name != updated_income.user_name or old_date != updated_income.received_date:
            recalculate_user_budget_for_month(updated_income.user_name, updated_income.received_date)
            
        return Response(serializer.data, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def delete_income(request, pk):
    try:
        income = Income.objects.get(pk=pk)
    except Income.DoesNotExist:
        return Response({'error': 'Income record not found'}, status=status.HTTP_404_NOT_FOUND)
    
    user_name = income.user_name
    received_date = income.received_date
    income.delete()
    
    # Recalculate budget
    recalculate_user_budget_for_month(user_name, received_date)
    return Response({'message': 'Income record deleted successfully'}, status=status.HTTP_200_OK)


# =====================================================================
# Module 3 – Expense Management APIs
# =====================================================================
@api_view(['POST'])
def add_expense(request):
    serializer = ExpenseSerializer(data=request.data)
    if serializer.is_valid():
        expense = serializer.save()
        recalculate_user_budget_for_month(expense.user_name, expense.expense_date)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_expenses(request):
    user_name = request.query_params.get('user_name')
    category = request.query_params.get('category')
    
    expenses = Expense.objects.all()
    if user_name:
        expenses = expenses.filter(user_name=user_name)
    if category:
        expenses = expenses.filter(category__iexact=category)
        
    serializer = ExpenseSerializer(expenses, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def update_expense(request, pk):
    try:
        expense = Expense.objects.get(pk=pk)
    except Expense.DoesNotExist:
        return Response({'error': 'Expense record not found'}, status=status.HTTP_404_NOT_FOUND)
    
    # Store old variables for recalculation
    old_user_name = expense.user_name
    old_date = expense.expense_date

    serializer = ExpenseSerializer(expense, data=request.data, partial=True)
    if serializer.is_valid():
        updated_expense = serializer.save()
        
        # Recalculate for original and new months/users
        recalculate_user_budget_for_month(old_user_name, old_date)
        if old_user_name != updated_expense.user_name or old_date != updated_expense.expense_date:
            recalculate_user_budget_for_month(updated_expense.user_name, updated_expense.expense_date)
            
        return Response(serializer.data, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def delete_expense(request, pk):
    try:
        expense = Expense.objects.get(pk=pk)
    except Expense.DoesNotExist:
        return Response({'error': 'Expense record not found'}, status=status.HTTP_404_NOT_FOUND)
    
    user_name = expense.user_name
    expense_date = expense.expense_date
    expense.delete()
    
    # Recalculate budget
    recalculate_user_budget_for_month(user_name, expense_date)
    return Response({'message': 'Expense record deleted successfully'}, status=status.HTTP_200_OK)


# =====================================================================
# Module 4 – Category Management APIs
# =====================================================================
@api_view(['POST'])
def add_category(request):
    serializer = CategorySerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        # Trigger recalculation for all budgets to see if any now breach the limit
        for u in User.objects.all():
            for b in Budget.objects.filter(user_name=u.full_name):
                try:
                    dt = datetime.strptime(b.month, "%B %Y").date()
                    recalculate_user_budget_for_month(u.full_name, dt)
                except Exception:
                    pass
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_categories(request):
    categories = Category.objects.all()
    serializer = CategorySerializer(categories, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def update_category(request, pk):
    try:
        category = Category.objects.get(pk=pk)
    except Category.DoesNotExist:
        return Response({'error': 'Category not found'}, status=status.HTTP_404_NOT_FOUND)
    
    old_name = category.category_name

    serializer = CategorySerializer(category, data=request.data, partial=True)
    if serializer.is_valid():
        updated_category = serializer.save()
        new_name = updated_category.category_name

        # If category name changes, update all expenses linked to this category
        if old_name.lower() != new_name.lower():
            Expense.objects.filter(category__iexact=old_name).update(category=new_name)

        # Trigger budget recalculations
        for u in User.objects.all():
            for b in Budget.objects.filter(user_name=u.full_name):
                try:
                    dt = datetime.strptime(b.month, "%B %Y").date()
                    recalculate_user_budget_for_month(u.full_name, dt)
                except Exception:
                    pass

        return Response(serializer.data, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def delete_category(request, pk):
    try:
        category = Category.objects.get(pk=pk)
    except Category.DoesNotExist:
        return Response({'error': 'Category not found'}, status=status.HTTP_404_NOT_FOUND)
    
    category.delete()
    return Response({'message': 'Category deleted successfully'}, status=status.HTTP_200_OK)


# =====================================================================
# Module 5 – Budget Management APIs
# =====================================================================
@api_view(['POST'])
def add_budget(request):
    serializer = BudgetSerializer(data=request.data)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['GET'])
def get_budgets(request):
    user_name = request.query_params.get('user_name')
    if user_name:
        budgets = Budget.objects.filter(user_name=user_name)
    else:
        budgets = Budget.objects.all()
    serializer = BudgetSerializer(budgets, many=True)
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(['PUT'])
def update_budget(request, pk):
    try:
        budget = Budget.objects.get(pk=pk)
    except Budget.DoesNotExist:
        return Response({'error': 'Budget not found'}, status=status.HTTP_404_NOT_FOUND)
    
    serializer = BudgetSerializer(budget, data=request.data, partial=True)
    if serializer.is_valid():
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

@api_view(['DELETE'])
def delete_budget(request, pk):
    try:
        budget = Budget.objects.get(pk=pk)
    except Budget.DoesNotExist:
        return Response({'error': 'Budget not found'}, status=status.HTTP_404_NOT_FOUND)
    
    budget.delete()
    return Response({'message': 'Budget deleted successfully'}, status=status.HTTP_200_OK)
