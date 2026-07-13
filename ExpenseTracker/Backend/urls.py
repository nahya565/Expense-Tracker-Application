from django.urls import path
from . import views

urlpatterns = [
    # User URLs
    path('users/add/', views.add_user, name='add_user'),
    path('users/', views.get_users, name='get_users'),
    path('users/update/<int:pk>/', views.update_user, name='update_user'),
    path('users/delete/<int:pk>/', views.delete_user, name='delete_user'),

    # Income URLs
    path('income/add/', views.add_income, name='add_income'),
    path('income/', views.get_income, name='get_income'),
    path('income/update/<int:pk>/', views.update_income, name='update_income'),
    path('income/delete/<int:pk>/', views.delete_income, name='delete_income'),

    # Expense URLs
    path('expenses/add/', views.add_expense, name='add_expense'),
    path('expenses/', views.get_expenses, name='get_expenses'),
    path('expenses/update/<int:pk>/', views.update_expense, name='update_expense'),
    path('expenses/delete/<int:pk>/', views.delete_expense, name='delete_expense'),

    # Category URLs
    path('categories/add/', views.add_category, name='add_category'),
    path('categories/', views.get_categories, name='get_categories'),
    path('categories/update/<int:pk>/', views.update_category, name='update_category'),
    path('categories/delete/<int:pk>/', views.delete_category, name='delete_category'),

    # Budget URLs
    path('budgets/add/', views.add_budget, name='add_budget'),
    path('budgets/', views.get_budgets, name='get_budgets'),
    path('budgets/update/<int:pk>/', views.update_budget, name='update_budget'),
    path('budgets/delete/<int:pk>/', views.delete_budget, name='delete_budget'),
]
