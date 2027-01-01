from collections import defaultdict
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone

from app.models.database import Company, Employee, FinancialTransaction, get_session
from app.models.schemas import FinanceSnapshotOut

router = APIRouter()


@router.get("/finance/snapshot", response_model=FinanceSnapshotOut)
def finance_snapshot(session: Session = Depends(get_session)):
    company = session.query(Company).first()
    if not company:
        raise HTTPException(status_code=404, detail="No company finance snapshot found")
        
    runway = 0
    if company.monthly_burn > 0:
        runway = int(company.cash_balance / company.monthly_burn)
        
    return FinanceSnapshotOut(
        runway_months=runway,
        burn_rate_usd=int(company.monthly_burn),
        updated_at=company.created_at or datetime.now(timezone.utc)
    )


@router.get("/analytics/bi")
def get_bi_analytics(session: Session = Depends(get_session)):
    """Aggregate live Supabase financial_transactions and employees for BI charts."""
    txs = session.query(FinancialTransaction).all()
    emps = session.query(Employee).filter(Employee.status == "active").all()

    expense_by_cat: dict[str, float] = defaultdict(float)
    monthly_flow: dict[str, dict[str, float]] = defaultdict(lambda: {"revenue": 0.0, "expense": 0.0})

    for tx in txs:
        amt = float(tx.amount or 0.0)
        tx_type = (tx.type or "").lower()
        month_key = (tx.date or datetime.now(timezone.utc)).strftime("%Y-%m")
        if tx_type in {"revenue", "income", "inflow", "credit"}:
            monthly_flow[month_key]["revenue"] += amt
        else:
            monthly_flow[month_key]["expense"] += amt
            cat = (tx.category or "other").strip().title()
            expense_by_cat[cat] += amt

    dept_payroll: dict[str, dict[str, float]] = defaultdict(lambda: {"payroll": 0.0, "headcount": 0})
    for emp in emps:
        dept = (emp.department or "General").strip()
        dept_payroll[dept]["payroll"] += float(emp.salary or 0.0)
        dept_payroll[dept]["headcount"] += 1

    return {
        "expense_by_category": [
            {"name": k, "value": round(v, 2)}
            for k, v in sorted(expense_by_cat.items(), key=lambda item: -item[1])
        ],
        "monthly_cashflow": [
            {"month": m, "Revenue": round(vals["revenue"], 2), "Expense": round(vals["expense"], 2)}
            for m, vals in sorted(monthly_flow.items())
        ],
        "department_payroll": [
            {"department": d, "Payroll": round(vals["payroll"], 2), "Headcount": int(vals["headcount"])}
            for d, vals in sorted(dept_payroll.items(), key=lambda item: -item[1]["payroll"])
        ],
    }
