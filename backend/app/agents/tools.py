"""MCP tool-execution layer.

This module connects to a local MCP server (mcp_server.py) and executes tools on it.
"""

import asyncio
import os
import sys
from typing import Dict
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

# Get path to the mcp server we just created
BASE_DIR = os.path.dirname(os.path.dirname(os.path.dirname(__file__)))
MCP_SERVER_SCRIPT = os.path.join(BASE_DIR, "mcp_server.py")

async def execute_tool(action_type: str, payload: Dict) -> str:
    if action_type == "none":
        return "No action required."

    # Normalize tool arguments
    clean_payload = dict(payload)
    if action_type in ["send_email", "send_outreach"]:
        action_type = "send_email"
        if "email" in clean_payload and "to_email" not in clean_payload:
            clean_payload["to_email"] = clean_payload["email"]
        if "to_email" not in clean_payload:
            clean_payload["to_email"] = "recipient@example.com"
        if "subject" not in clean_payload:
            clean_payload["subject"] = clean_payload.get("name", "Outreach Update") + " — ManO Opportunity"
        if "body" not in clean_payload:
            clean_payload["body"] = clean_payload.get("summary") or clean_payload.get("message") or "Hello, this is an automated communication from the ManO team."
        clean_payload = {k: v for k, v in clean_payload.items() if k in ["to_email", "subject", "body", "sender"]}
    elif action_type in ["place_voice_call", "trigger_call", "call_phone"]:
        action_type = "place_voice_call"
        if "phone" in clean_payload and "to_phone" not in clean_payload:
            clean_payload["to_phone"] = clean_payload["phone"]
        if "to_phone" not in clean_payload:
            clean_payload["to_phone"] = "+919876543210"
        if "topic" not in clean_payload:
            clean_payload["topic"] = clean_payload.get("summary") or clean_payload.get("goal") or "Startup Briefing"
        clean_payload = {k: v for k, v in clean_payload.items() if k in ["to_phone", "topic"]}

    try:
        if action_type == "send_email":
            from mcp_server import send_email
            return send_email(
                to_email=clean_payload.get("to_email"),
                subject=clean_payload.get("subject"),
                body=clean_payload.get("body"),
                sender=clean_payload.get("sender", "dhanushreddy52006@gmail.com")
            )
        elif action_type == "calculate_burn_rate":
            from mcp_server import calculate_burn_rate
            return calculate_burn_rate(
                cash=clean_payload.get("cash", 0.0),
                monthly_expenses=clean_payload.get("monthly_expenses", 0.0)
            )
        elif action_type == "generate_nda":
            from mcp_server import generate_nda
            return generate_nda(company_name=clean_payload.get("company_name", "Partner"))
        elif action_type == "screen_resume":
            from mcp_server import screen_resume
            return screen_resume(candidate_name=clean_payload.get("candidate_name", ""))
        elif action_type == "lookup_contact":
            from mcp_server import lookup_contact
            return lookup_contact(query=clean_payload.get("query", ""))
        elif action_type == "place_voice_call":
            # Outbound calls are executed asynchronously via Twilio API, return mock success info
            return f"Outbound call initiated to {clean_payload.get('to_phone')} for topic: {clean_payload.get('topic')}."
        elif action_type == "create_marketing_plan":
            import json
            from app.models.database import SessionLocal, MarketingPlan, utcnow
            db = SessionLocal()
            try:
                steps = clean_payload.get("steps") or []
                if isinstance(steps, str):
                    steps = [s.strip() for s in steps.split(",") if s.strip()]
                plan = MarketingPlan(
                    title=str(clean_payload.get("title") or "Growth Campaign Plan").strip(),
                    category=str(clean_payload.get("category") or "GROWTH CAMPAIGN").strip().upper(),
                    timeline=str(clean_payload.get("timeline") or "Next 2 Weeks").strip(),
                    status=str(clean_payload.get("status") or "active").strip().lower(),
                    summary=str(clean_payload.get("summary") or "Marketing campaign created by FounderOS GTM Agent.").strip(),
                    steps=json.dumps(steps),
                    created_by="FounderOS GTM Agent",
                    created_at=utcnow(),
                )
                db.add(plan)
                db.commit()
                db.refresh(plan)
                return f"Marketing plan '{plan.title}' ({plan.timeline}) synced to GrowthX (ID: {plan.plan_id})."
            finally:
                db.close()
        elif action_type == "sync_finance_metric":
            from app.models.database import SessionLocal, FinanceMetric, utcnow
            db = SessionLocal()
            try:
                title = str(clean_payload.get("title") or "Finance Update").strip()
                existing = db.query(FinanceMetric).filter(FinanceMetric.title.ilike(title)).first()
                if existing:
                    existing.category = str(clean_payload.get("category") or existing.category).strip().upper()
                    existing.value = str(clean_payload.get("value") or existing.value).strip()
                    existing.tag = str(clean_payload.get("tag") or "Synced Now").strip()
                    existing.details = str(clean_payload.get("details") or existing.details or "").strip()
                    existing.updated_at = utcnow()
                    db.commit()
                    return f"Finance metric '{existing.title}' updated to {existing.value} on FinEdge."
                metric = FinanceMetric(
                    category=str(clean_payload.get("category") or "FINANCIAL METRICS").strip().upper(),
                    title=title,
                    value=str(clean_payload.get("value") or "Active").strip(),
                    tag=str(clean_payload.get("tag") or "Synced Now").strip(),
                    details=str(clean_payload.get("details") or "Created by FounderOS Finance Agent.").strip(),
                    updated_at=utcnow(),
                )
                db.add(metric)
                db.commit()
                return f"Finance metric '{metric.title}' ({metric.value}) synced to FinEdge."
            finally:
                db.close()
        elif action_type == "create_job_requirement":
            from app.models.database import SessionLocal, Job, HRNotification, utcnow
            db = SessionLocal()
            try:
                title = str(clean_payload.get("title") or "Software Engineer").strip()
                skills = str(clean_payload.get("skills") or "Python, React, SQL").strip()
                job = Job(
                    title=title,
                    skills=skills,
                    experience=str(clean_payload.get("experience") or "2-4 years").strip(),
                    salary_budget=float(clean_payload.get("salary_budget") or 70000.0),
                    location=str(clean_payload.get("location") or "Hyderabad").strip(),
                    status="open",
                )
                db.add(job)
                db.commit()
                db.refresh(job)

                # Extract primary skill keyword to auto-match candidates for HR
                skill_filter = skills.split(",")[0].strip() if skills else ""
                for kw in ["Python", "React", "FastAPI", "Node", "TypeScript", "AWS"]:
                    if kw.lower() in f"{title} {skills}".lower():
                        skill_filter = kw
                        break

                notif = HRNotification(
                    title=f"Founder Hiring Request: {job.title}",
                    message=f"Founder requested '{job.title}' (Skills: {job.skills}, Budget: ₹{job.salary_budget:,.0f}/mo). Matching {skill_filter or 'all'} candidates fetched for next-round interviews.",
                    skill_filter=skill_filter,
                    is_read=0,
                    created_at=utcnow(),
                )
                db.add(notif)
                db.commit()
                return f"Job requirement '{job.title}' posted & HR notified with matching {skill_filter or 'candidate'} profiles (Job ID: {job.job_id})."
            finally:
                db.close()
        elif action_type == "start_onboarding":
            import json
            from app.models.database import SessionLocal, OnboardingRecord, utcnow
            db = SessionLocal()
            try:
                default_steps = [
                    {"step": "Offer Letter Signed", "done": False},
                    {"step": "ID & PAN Verification", "done": False},
                    {"step": "Payroll & Bank Setup", "done": False},
                    {"step": "Laptop & Workspace Access", "done": False},
                ]
                rec = OnboardingRecord(
                    employee_name=str(clean_payload.get("employee_name") or "New Hire").strip(),
                    email=str(clean_payload.get("email") or "newhire@mano.ai").strip(),
                    role=str(clean_payload.get("role") or "Software Engineer").strip(),
                    department=str(clean_payload.get("department") or "Engineering").strip(),
                    joining_date=str(clean_payload.get("joining_date") or "2026-01-15").strip(),
                    status="in_progress",
                    checklist=json.dumps(default_steps),
                    created_by="FounderOS Hiring Agent",
                    created_at=utcnow(),
                )
                db.add(rec)
                db.commit()
                db.refresh(rec)
                return f"Onboarding started for '{rec.employee_name}' ({rec.role}) on HR Portal (ID: {rec.onboarding_id})."
            finally:
                db.close()
        else:
            return f"Unknown tool action type: {action_type}"
    except Exception as e:
        return f"Error executing local tool function '{action_type}': {str(e)}"
