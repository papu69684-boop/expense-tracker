from datetime import date, timedelta
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session
from database import engine, get_db, Base
from models import User, Expense, Budget
from auth import hash_password, verify_password, create_access_token, get_current_user

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Smart Expense & UPI Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/")
def health_check():
    return {"status": "ok", "message": "Expense Tracker API is live"}

CATEGORIES = ["Clothes", "Food", "Travel", "Medical", "Others"]

# --- Pydantic Schemas ---
class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class ExpenseCreate(BaseModel):
    amount: float
    category: str
    payment_mode: str = "UPI"
    note: str = ""
    expense_date: Optional[date] = None

class BudgetSet(BaseModel):
    category: str
    monthly_limit: float

# --- Auth Routes ---
@app.post("/api/auth/register")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(status_code=400, detail="Email already registered.")
    user = User(name=req.name, email=req.email, password_hash=hash_password(req.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "user": {"id": user.id, "name": user.name, "email": user.email}}

@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "user": {"id": user.id, "name": user.name, "email": user.email}}

@app.post("/api/auth/demo")
def demo_login(db: Session = Depends(get_db)):
    demo_email = "demo@expensetracker.app"
    user = db.query(User).filter(User.email == demo_email).first()
    if not user:
        user = User(name="Demo User", email=demo_email, password_hash=hash_password("demo1234"))
        db.add(user)
        db.commit()
        db.refresh(user)

        today = date.today()
        sample_expenses = [
            Expense(user_id=user.id, amount=240, category="Food", payment_mode="UPI", note="Lunch & coffee", expense_date=today),
            Expense(user_id=user.id, amount=180, category="Travel", payment_mode="UPI", note="Auto & bus fare", expense_date=today - timedelta(days=1)),
            Expense(user_id=user.id, amount=1450, category="Clothes", payment_mode="Card", note="Casual t-shirt", expense_date=today - timedelta(days=3)),
            Expense(user_id=user.id, amount=620, category="Medical", payment_mode="UPI", note="Pharmacy & vitamins", expense_date=today - timedelta(days=5)),
            Expense(user_id=user.id, amount=499, category="Others", payment_mode="UPI", note="Mobile recharge", expense_date=today - timedelta(days=8)),
        ]
        sample_budgets = [
            Budget(user_id=user.id, category="Food", monthly_limit=4000),
            Budget(user_id=user.id, category="Travel", monthly_limit=2000),
            Budget(user_id=user.id, category="Clothes", monthly_limit=2500),
            Budget(user_id=user.id, category="Medical", monthly_limit=1500),
            Budget(user_id=user.id, category="Others", monthly_limit=2000),
        ]
        db.add_all(sample_expenses + sample_budgets)
        db.commit()

    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "user": {"id": user.id, "name": user.name, "email": user.email}}

# --- Expense Routes ---
@app.get("/api/expenses")
def list_expenses(period: str = "all", category: str = "All", current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Expense).filter(Expense.user_id == current_user.id)
    today = date.today()

    if period == "daily":
        query = query.filter(Expense.expense_date == today)
    elif period == "weekly":
        query = query.filter(Expense.expense_date >= today - timedelta(days=7))
    elif period == "monthly":
        query = query.filter(Expense.expense_date >= today.replace(day=1))
    elif period == "yearly":
        query = query.filter(Expense.expense_date >= today.replace(month=1, day=1))

    if category != "All":
        query = query.filter(Expense.category == category)

    return query.order_by(Expense.expense_date.desc(), Expense.id.desc()).all()

@app.post("/api/expenses")
def add_expense(req: ExpenseCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if req.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail=f"Category must be one of {CATEGORIES}")
    exp = Expense(
        user_id=current_user.id,
        amount=req.amount,
        category=req.category,
        payment_mode=req.payment_mode,
        note=req.note,
        expense_date=req.expense_date or date.today(),
    )
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return exp

@app.delete("/api/expenses/{expense_id}")
def delete_expense(expense_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exp = db.query(Expense).filter(Expense.id == expense_id, Expense.user_id == current_user.id).first()
    if not exp:
        raise HTTPException(status_code=404, detail="Expense not found.")
    db.delete(exp)
    db.commit()
    return {"message": "Deleted"}

# --- Soft Budget & Summary Routes ---
@app.post("/api/budgets")
def set_budget(req: BudgetSet, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if req.category not in CATEGORIES:
        raise HTTPException(status_code=400, detail="Invalid category")
    existing = db.query(Budget).filter(Budget.user_id == current_user.id, Budget.category == req.category).first()
    if existing:
        existing.monthly_limit = req.monthly_limit
    else:
        db.add(Budget(user_id=current_user.id, category=req.category, monthly_limit=req.monthly_limit))
    db.commit()
    return {"message": "Budget updated"}

@app.get("/api/summary")
def get_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today = date.today()
    all_expenses = db.query(Expense).filter(Expense.user_id == current_user.id).all()
    budgets = {b.category: b.monthly_limit for b in db.query(Budget).filter(Budget.user_id == current_user.id).all()}

    daily_total = sum(e.amount for e in all_expenses if e.expense_date == today)
    weekly_total = sum(e.amount for e in all_expenses if e.expense_date >= today - timedelta(days=7))
    monthly_expenses = [e for e in all_expenses if e.expense_date >= today.replace(day=1)]
    monthly_total = sum(e.amount for e in monthly_expenses)
    yearly_total = sum(e.amount for e in all_expenses if e.expense_date >= today.replace(month=1, day=1))

    category_status = []
    for cat in CATEGORIES:
        spent = sum(e.amount for e in monthly_expenses if e.category == cat)
        limit = budgets.get(cat, 0)
        percent = round((spent / limit) * 100, 1) if limit > 0 else 0
        alert = "exceeded" if limit > 0 and spent > limit else ("warning" if limit > 0 and percent >= 80 else "ok")
        category_status.append({
            "category": cat,
            "spent": spent,
            "limit": limit,
            "percent": percent,
            "alert": alert
        })

    return {
        "totals": {
            "daily": daily_total,
            "weekly": weekly_total,
            "monthly": monthly_total,
            "yearly": yearly_total
        },
        "budgets": category_status
    }