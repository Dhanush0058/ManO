import json
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.database import Candidate, Employee, FinanceMetric, HRNotification, Job, MarketingPlan, OnboardingRecord, get_session, utcnow

router = APIRouter()


class MarketingPlanCreate(BaseModel):
    title: str
    category: str = "GROWTH CAMPAIGN"
    timeline: str = "Next 2 Weeks"
    status: str = "active"
    summary: str
    steps: List[str] = []
    created_by: str = "FounderOS GTM Agent"


class MarketingPlanUpdate(BaseModel):
    status: Optional[str] = None
    timeline: Optional[str] = None
    summary: Optional[str] = None
    steps: Optional[List[str]] = None


class FinanceMetricCreate(BaseModel):
    category: str = "FINANCIAL METRICS"
    title: str
    value: str
    tag: str = "Synced Now"
    details: str = ""


class FinanceMetricUpdate(BaseModel):
    value: Optional[str] = None
    tag: Optional[str] = None
    details: Optional[str] = None


def _serialize_plan(p: MarketingPlan) -> dict:
    try:
        steps_list = json.loads(p.steps or "[]")
        if not isinstance(steps_list, list):
            steps_list = [str(steps_list)]
    except Exception:
        steps_list = []
    return {
        "plan_id": p.plan_id,
        "title": p.title,
        "category": p.category,
        "timeline": p.timeline,
        "status": p.status,
        "summary": p.summary,
        "steps": steps_list,
        "created_by": p.created_by,
        "created_at": p.created_at.isoformat() if p.created_at else None,
    }


def _serialize_metric(m: FinanceMetric) -> dict:
    return {
        "metric_id": m.metric_id,
        "category": m.category,
        "title": m.title,
        "value": m.value,
        "tag": m.tag,
        "details": m.details or "",
        "updated_at": m.updated_at.isoformat() if m.updated_at else None,
    }


@router.get("/growthx/plans")
def list_marketing_plans(session: Session = Depends(get_session)):
    plans = session.query(MarketingPlan).order_by(MarketingPlan.plan_id.desc()).all()
    return {"plans": [_serialize_plan(p) for p in plans]}


@router.post("/growthx/plans")
def create_marketing_plan(payload: MarketingPlanCreate, session: Session = Depends(get_session)):
    plan = MarketingPlan(
        title=payload.title.strip(),
        category=payload.category.strip().upper(),
        timeline=payload.timeline.strip(),
        status=payload.status.strip().lower(),
        summary=payload.summary.strip(),
        steps=json.dumps(payload.steps or []),
        created_by=payload.created_by.strip(),
        created_at=utcnow(),
    )
    session.add(plan)
    session.commit()
    session.refresh(plan)
    return _serialize_plan(plan)


@router.patch("/growthx/plans/{plan_id}")
def update_marketing_plan(plan_id: int, payload: MarketingPlanUpdate, session: Session = Depends(get_session)):
    plan = session.query(MarketingPlan).filter(MarketingPlan.plan_id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail="Marketing plan not found")
    if payload.status is not None:
        plan.status = payload.status.strip().lower()
    if payload.timeline is not None:
        plan.timeline = payload.timeline.strip()
    if payload.summary is not None:
        plan.summary = payload.summary.strip()
    if payload.steps is not None:
        plan.steps = json.dumps(payload.steps)
    session.commit()
    session.refresh(plan)
    return _serialize_plan(plan)


@router.get("/finedge/metrics")
def list_finance_metrics(session: Session = Depends(get_session)):
    metrics = session.query(FinanceMetric).order_by(FinanceMetric.metric_id.asc()).all()
    return {"metrics": [_serialize_metric(m) for m in metrics]}


@router.post("/finedge/metrics")
def upsert_finance_metric(payload: FinanceMetricCreate, session: Session = Depends(get_session)):
    existing = (
        session.query(FinanceMetric)
        .filter(FinanceMetric.title.ilike(payload.title.strip()))
        .first()
    )
    if existing:
        existing.category = payload.category.strip().upper()
        existing.value = payload.value.strip()
        existing.tag = payload.tag.strip()
        existing.details = payload.details.strip()
        existing.updated_at = utcnow()
        session.commit()
        session.refresh(existing)
        return _serialize_metric(existing)

    metric = FinanceMetric(
        category=payload.category.strip().upper(),
        title=payload.title.strip(),
        value=payload.value.strip(),
        tag=payload.tag.strip(),
        details=payload.details.strip(),
        updated_at=utcnow(),
    )
    session.add(metric)
    session.commit()
    session.refresh(metric)
    return _serialize_metric(metric)


@router.patch("/finedge/metrics/{metric_id}")
def update_finance_metric(metric_id: int, payload: FinanceMetricUpdate, session: Session = Depends(get_session)):
    metric = session.query(FinanceMetric).filter(FinanceMetric.metric_id == metric_id).first()
    if not metric:
        raise HTTPException(status_code=404, detail="Finance metric not found")
    if payload.value is not None:
        metric.value = payload.value.strip()
    if payload.tag is not None:
        metric.tag = payload.tag.strip()
    if payload.details is not None:
        metric.details = payload.details.strip()
    metric.updated_at = utcnow()
    session.commit()
    session.refresh(metric)
    return _serialize_metric(metric)


# --- HR Portal Endpoints ---

class JobRequirementCreate(BaseModel):
    title: str
    skills: str
    experience: str = "1-3 years"
    salary_budget: float = 60000.0
    location: str = "Hyderabad"
    status: str = "open"


class JobRequirementUpdate(BaseModel):
    status: str


class OnboardingCreate(BaseModel):
    employee_name: str
    email: str
    role: str
    department: str = "Engineering"
    joining_date: str = "2026-01-15"
    created_by: str = "HR Portal"


class OnboardingUpdate(BaseModel):
    status: Optional[str] = None
    checklist: Optional[List[dict]] = None


def _serialize_onboarding(o: OnboardingRecord) -> dict:
    try:
        items = json.loads(o.checklist or "[]")
        if not isinstance(items, list):
            items = []
    except Exception:
        items = []
    return {
        "onboarding_id": o.onboarding_id,
        "employee_name": o.employee_name,
        "email": o.email,
        "role": o.role,
        "department": o.department,
        "joining_date": o.joining_date,
        "status": o.status,
        "checklist": items,
        "created_by": o.created_by,
        "created_at": o.created_at.isoformat() if o.created_at else None,
    }


@router.get("/hr/overview")
def get_hr_overview(session: Session = Depends(get_session)):
    jobs = session.query(Job).order_by(Job.job_id.desc()).all()
    candidates = session.query(Candidate).order_by(Candidate.match_score.desc()).limit(20).all()
    employees = session.query(Employee).order_by(Employee.employee_id.asc()).all()
    onboarding = session.query(OnboardingRecord).order_by(OnboardingRecord.onboarding_id.desc()).all()
    notifications_raw = session.query(HRNotification).order_by(HRNotification.notification_id.desc()).limit(10).all()

    notifications_out = []
    for n in notifications_raw:
        q = session.query(Candidate)
        if n.skill_filter:
            q = q.filter(Candidate.skills.ilike(f"%{n.skill_filter}%"))
        matched = q.order_by(Candidate.match_score.desc()).limit(5).all()
        notifications_out.append({
            "notification_id": n.notification_id,
            "title": n.title,
            "message": n.message,
            "skill_filter": n.skill_filter,
            "is_read": bool(n.is_read),
            "created_at": n.created_at.isoformat() if n.created_at else None,
            "matching_candidates": [
                {
                    "candidate_id": c.candidate_id,
                    "name": c.name,
                    "email": c.email,
                    "skills": c.skills,
                    "experience": c.experience,
                    "match_score": c.match_score,
                    "status": c.status,
                }
                for c in matched
            ],
        })

    return {
        "jobs": [
            {
                "job_id": j.job_id,
                "title": j.title,
                "skills": j.skills,
                "experience": j.experience,
                "salary_budget": j.salary_budget,
                "location": j.location,
                "status": j.status,
            }
            for j in jobs
        ],
        "candidates": [
            {
                "candidate_id": c.candidate_id,
                "name": c.name,
                "email": c.email,
                "skills": c.skills,
                "experience": c.experience,
                "expected_salary": c.expected_salary,
                "match_score": c.match_score,
                "status": c.status,
            }
            for c in candidates
        ],
        "employees": [
            {
                "employee_id": e.employee_id,
                "name": e.name,
                "email": e.email,
                "role": e.role,
                "department": e.department,
                "salary": e.salary,
                "status": e.status,
            }
            for e in employees
        ],
        "onboarding": [_serialize_onboarding(o) for o in onboarding],
        "notifications": notifications_out,
    }


@router.post("/hr/requirements")
def create_hr_requirement(payload: JobRequirementCreate, session: Session = Depends(get_session)):
    job = Job(
        title=payload.title.strip(),
        skills=payload.skills.strip(),
        experience=payload.experience.strip(),
        salary_budget=float(payload.salary_budget),
        location=payload.location.strip(),
        status=payload.status.strip().lower(),
    )
    session.add(job)
    session.commit()
    session.refresh(job)
    return {
        "job_id": job.job_id,
        "title": job.title,
        "skills": job.skills,
        "experience": job.experience,
        "salary_budget": job.salary_budget,
        "location": job.location,
        "status": job.status,
    }


@router.patch("/hr/requirements/{job_id}")
def update_hr_requirement(job_id: int, payload: JobRequirementUpdate, session: Session = Depends(get_session)):
    job = session.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job requirement not found")
    job.status = payload.status.strip().lower()
    session.commit()
    return {"job_id": job.job_id, "status": job.status}


@router.post("/hr/onboarding")
def create_onboarding_record(payload: OnboardingCreate, session: Session = Depends(get_session)):
    default_steps = [
        {"step": "Offer Letter Signed", "done": False},
        {"step": "ID & PAN Verification", "done": False},
        {"step": "Payroll & Bank Setup", "done": False},
        {"step": "Laptop & Workspace Access", "done": False},
    ]
    rec = OnboardingRecord(
        employee_name=payload.employee_name.strip(),
        email=payload.email.strip(),
        role=payload.role.strip(),
        department=payload.department.strip(),
        joining_date=payload.joining_date.strip(),
        status="in_progress",
        checklist=json.dumps(default_steps),
        created_by=payload.created_by.strip(),
        created_at=utcnow(),
    )
    session.add(rec)
    session.commit()
    session.refresh(rec)
    return _serialize_onboarding(rec)


@router.post("/hr/notifications/{notification_id}/read")
def mark_hr_notification_read(notification_id: int, session: Session = Depends(get_session)):
    notif = session.query(HRNotification).filter(HRNotification.notification_id == notification_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = 1
    session.commit()
    return {"notification_id": notif.notification_id, "is_read": True}


@router.post("/hr/candidates/{candidate_id}/schedule-interview")
def schedule_candidate_interview(candidate_id: int, session: Session = Depends(get_session)):
    cand = session.query(Candidate).filter(Candidate.candidate_id == candidate_id).first()
    if not cand:
        raise HTTPException(status_code=404, detail="Candidate not found")
    cand.status = "interviewed"
    session.commit()
    return {"candidate_id": cand.candidate_id, "name": cand.name, "status": cand.status}


class CandidateApplyCreate(BaseModel):
    name: str
    email: str
    phone: str = ""
    skills: str
    experience: float = 2.0
    expected_salary: float = 60000.0
    location: str = "Hyderabad"
    resume: str = ""
    role_title: str = ""
    required_skills: str = ""


@router.post("/hr/candidates")
def apply_hr_candidate(payload: CandidateApplyCreate, session: Session = Depends(get_session)):
    req_tokens = [s.strip().lower() for s in (payload.required_skills or "").split(",") if s.strip()]
    cand_text = f"{payload.skills} {payload.resume}".lower()
    if req_tokens:
        hits = sum(1 for t in req_tokens if t in cand_text)
        score = min(98, 65 + int((hits / len(req_tokens)) * 33))
    else:
        score = 82

    cand = Candidate(
        name=payload.name.strip(),
        email=payload.email.strip(),
        phone=payload.phone.strip(),
        skills=payload.skills.strip(),
        experience=float(payload.experience),
        expected_salary=float(payload.expected_salary),
        location=payload.location.strip(),
        resume=payload.resume.strip() or f"Applied for {payload.role_title or 'Open Role'}",
        status="applied",
        match_score=score,
    )
    session.add(cand)
    session.commit()
    session.refresh(cand)
    return {
        "candidate_id": cand.candidate_id,
        "name": cand.name,
        "email": cand.email,
        "skills": cand.skills,
        "experience": cand.experience,
        "expected_salary": cand.expected_salary,
        "match_score": cand.match_score,
        "status": cand.status,
    }


@router.patch("/hr/onboarding/{onboarding_id}")
def update_onboarding_record(onboarding_id: int, payload: OnboardingUpdate, session: Session = Depends(get_session)):
    rec = session.query(OnboardingRecord).filter(OnboardingRecord.onboarding_id == onboarding_id).first()
    if not rec:
        raise HTTPException(status_code=404, detail="Onboarding record not found")
    if payload.checklist is not None:
        rec.checklist = json.dumps(payload.checklist)
        all_done = len(payload.checklist) > 0 and all(bool(item.get("done")) for item in payload.checklist)
        rec.status = "completed" if all_done else "in_progress"
    if payload.status is not None:
        rec.status = payload.status.strip().lower()
    session.commit()
    session.refresh(rec)
    return _serialize_onboarding(rec)


@router.post("/hr/notifications/{notification_id}/read")
def mark_hr_notification_read(notification_id: int, session: Session = Depends(get_session)):
    notif = session.query(HRNotification).filter(HRNotification.notification_id == notification_id).first()
    if not notif:
        raise HTTPException(status_code=404, detail="Notification not found")
    notif.is_read = 1
    session.commit()
    return {"notification_id": notif.notification_id, "is_read": True}


@router.post("/hr/candidates/{candidate_id}/schedule-interview")
def schedule_candidate_interview(candidate_id: int, session: Session = Depends(get_session)):
    cand = session.query(Candidate).filter(Candidate.candidate_id == candidate_id).first()
    if not cand:
        raise HTTPException(status_code=404, detail="Candidate not found")
    cand.status = "interviewed"
    session.commit()
    return {"candidate_id": cand.candidate_id, "name": cand.name, "status": cand.status}


class CandidateApplyCreate(BaseModel):
    name: str
    email: str
    phone: str = ""
    skills: str
    experience: float = 2.0
    expected_salary: float = 60000.0
    location: str = "Hyderabad"
    resume: str = ""
    role_title: str = ""
    required_skills: str = ""


@router.post("/hr/candidates")
def apply_hr_candidate(payload: CandidateApplyCreate, session: Session = Depends(get_session)):
    req_tokens = [s.strip().lower() for s in (payload.required_skills or "").split(",") if s.strip()]
    cand_text = f"{payload.skills} {payload.resume}".lower()
    if req_tokens:
        hits = sum(1 for t in req_tokens if t in cand_text)
        score = min(98, 65 + int((hits / len(req_tokens)) * 33))
    else:
        score = 82

    cand = Candidate(
        name=payload.name.strip(),
        email=payload.email.strip(),
        phone=payload.phone.strip(),
        skills=payload.skills.strip(),
        experience=float(payload.experience),
        expected_salary=float(payload.expected_salary),
        location=payload.location.strip(),
        resume=payload.resume.strip() or f"Applied for {payload.role_title or 'Open Role'}",
        status="applied",
        match_score=score,
    )
    session.add(cand)
    session.commit()
    session.refresh(cand)
    return {
        "candidate_id": cand.candidate_id,
        "name": cand.name,
        "email": cand.email,
        "skills": cand.skills,
        "experience": cand.experience,
        "expected_salary": cand.expected_salary,
        "match_score": cand.match_score,
        "status": cand.status,
    }
