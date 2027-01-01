import json
import random
from datetime import datetime, timedelta, date, timezone
from sqlalchemy.orm import Session
from app.models.database import (
    Company, Employee, Candidate, Job, Lead,
    Customer, FinancialTransaction, Document, Task,
    Approval, AuditLogEntry, MarketingPlan, FinanceMetric, OnboardingRecord
)

def seed_demo_company(session: Session):
    print("Checking if database seeding is required...")
    
    # 1. Clean existing records for a fresh state (ManO demo workspace reset)
    session.query(AuditLogEntry).delete()
    session.query(Approval).delete()
    session.query(Task).delete()
    session.query(Document).delete()
    session.query(FinancialTransaction).delete()
    session.query(Customer).delete()
    session.query(Lead).delete()
    session.query(Job).delete()
    session.query(Candidate).delete()
    session.query(Employee).delete()
    session.query(Company).delete()
    session.commit()
    
    print("Database cleared. Starting seeding...")

    # 2. Seed Company
    mano_company = Company(
        name="ManO",
        industry="AI-powered gym-management SaaS",
        location="Hyderabad, India",
        description="ManO is an AI agent-staff platform for startup founders providing concurrent specialist agents and human-in-the-loop approvals.",
        cash_balance=500000.0,  # ₹5,00,000
        monthly_burn=75000.0,   # ₹75,000
        created_at=datetime.now(timezone.utc) - timedelta(days=120)
    )
    session.add(mano_company)
    session.commit()
    session.refresh(mano_company)

    # 3. Seed Key Managers & Employees
    employees_data = [
        ("Dhanush R", "dhanushr672@gmail.com", "Hiring Manager & Head of Talent", "Hiring", 85000.0, date(2025, 1, 15)),
        ("Ajay Kumar", "bogguajaykumar0@gmail.com", "Finance Manager & Head of Treasury", "Finance", 95000.0, date(2025, 1, 10)),
        ("Prashanth Kumar", "guntiprashanthkumar646@gmail.com", "Legal Manager & General Counsel", "Legal", 90000.0, date(2025, 1, 20)),
        ("Sneha Reddy", "sneha.reddy@mano.ai", "CTO", "Engineering", 100000.0, date(2025, 1, 20)),
        ("Amit Verma", "amit.verma@mano.ai", "Head of Sales", "GTM", 75000.0, date(2025, 2, 10))
    ]
    for name, email, role, dept, sal, join_date in employees_data:
        emp = Employee(
            company_id=mano_company.company_id,
            name=name,
            email=email,
            role=role,
            department=dept,
            salary=sal,
            joining_date=join_date,
            status="active"
        )
        session.add(emp)
    
    # 4. Seed Open Jobs (2 positions)
    jobs_data = [
        ("React Developer", "React, TypeScript, Tailwind CSS, State Management", "1-3 years", 60000.0, "Hyderabad"),
        ("Python/FastAPI Developer", "Python, FastAPI, SQLAlchemy, PostgreSQL, LangGraph", "2-4 years", 75000.0, "Hyderabad")
    ]
    for title, skills, exp, budget, loc in jobs_data:
        job = Job(
            title=title,
            skills=skills,
            experience=exp,
            salary_budget=budget,
            location=loc,
            status="open"
        )
        session.add(job)
    session.commit()

    # 5. Seed Candidates (50 candidates)
    first_names = ["Rohan", "Vikram", "Anjali", "Neha", "Arjun", "Aditya", "Pooja", "Siddharth", "Meera", "Karan", 
                   "Divya", "Suresh", "Ramesh", "Deepak", "Swati", "Nikhil", "Preeti", "Sunil", "Rajesh", "Sandhya"]
    last_names = ["Verma", "Reddy", "Sharma", "Nair", "Rao", "Joshi", "Kumar", "Patel", "Singh", "Choudhury",
                  "Mishra", "Gupta", "Sen", "Bose", "Das", "Deshmukh", "Pillai", "Kulkarni", "Mehta", "Grover"]
    
    skills_pool = [
        ["React", "JavaScript", "CSS", "Tailwind CSS"],
        ["React", "TypeScript", "Redux", "HTML"],
        ["Python", "FastAPI", "SQLAlchemy", "PostgreSQL"],
        ["Python", "Django", "Flask", "MongoDB"],
        ["JavaScript", "Node.js", "Express", "React"],
        ["React Native", "iOS", "Android", "JavaScript"],
        ["AWS", "Docker", "Kubernetes", "CI/CD"],
        ["SQL", "Data Analysis", "Python", "Tableau"],
        ["Product Management", "Agile", "User Research", "Wireframing"],
        ["Sales", "CRM", "Lead Generation", "Negotiation"]
    ]
    
    locations = ["Hyderabad", "Bengaluru", "Pune", "Remote", "Chennai", "Mumbai", "Delhi"]
    
    for i in range(1, 51):
        fn = random.choice(first_names)
        ln = random.choice(last_names)
        name = f"{fn} {ln}"
        email = f"{fn.lower()}.{ln.lower()}{i}@example.com"
        phone = f"+91 98765 {random.randint(10000, 99999)}"
        skills = ", ".join(random.choice(skills_pool))
        exp = round(random.uniform(0.5, 6.0), 1)
        expected_sal = round(random.uniform(30000, 90000), -3)
        loc = random.choice(locations)
        score = random.randint(35, 95)
        
        # Determine status based on score to make it look realistic
        if score > 85:
            status = random.choice(["screened", "interviewed", "offered"])
        elif score > 60:
            status = random.choice(["applied", "screened", "interviewed"])
        else:
            status = random.choice(["applied", "rejected"])
            
        candidate = Candidate(
            name=name,
            email=email,
            phone=phone,
            skills=skills,
            experience=exp,
            expected_salary=expected_sal,
            location=loc,
            resume=f"Resume summary for {name}. Strong background with {exp} years of industry experience. Core competencies in {skills}.",
            status=status,
            match_score=score
        )
        session.add(candidate)
    
    # 6. Seed Leads (150 leads)
    gym_prefixes = ["Alpha", "Fit", "Iron", "Gold's", "Pulse", "Evolution", "ProFit", "Elite", "Titan", "Core", "Vibe", "Zest", "Cross", "Body", "Peak"]
    gym_suffixes = ["Gym", "Fitness Studio", "Wellness Center", "Crossfit Box", "Club", "Arena", "Zone", "House"]
    
    industries = ["Gym", "Yoga Studio", "Pilates Studio", "Crossfit Center", "Personal Training Studio"]
    pain_points = [
        "Currently using manual excel sheets to track member subscriptions and attendance.",
        "Experiencing high churn rate because they lack automated payment reminders.",
        "Frustrated with their current heavy/clunky software which takes too long to load.",
        "Wants to expand but lacks member engagement stats and metrics to verify profitability.",
        "Struggling to schedule personal training sessions and manage trainer timetables."
    ]
    
    for i in range(1, 151):
        comp_name = f"{random.choice(gym_prefixes)} {random.choice(gym_suffixes)}"
        email_prefix = comp_name.lower().replace(" ", "").replace("'", "")
        contact_name = f"{random.choice(first_names)} {random.choice(last_names)}"
        
        # Ensure a cluster of leads in Hyderabad for the demo scenario
        loc = "Hyderabad" if i <= 40 else random.choice(locations)
        score = random.randint(10, 95)
        status = "new"
        
        if score > 80:
            status = random.choice(["new", "contacted", "qualified"])
        elif score > 50:
            status = random.choice(["new", "contacted"])
        else:
            status = random.choice(["new", "lost"])
            
        lead = Lead(
            company_name=comp_name,
            industry=random.choice(industries),
            location=loc,
            phone=f"+91 91234 {random.randint(10000, 99999)}",
            email=f"owner@{email_prefix}.com",
            lead_score=score,
            status=status,
            pain_point=random.choice(pain_points),
            last_contacted=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 30)) if status != "new" else None
        )
        session.add(lead)

    # 7. Seed Customers (20 customers)
    plans = [("Starter", 2500.0), ("Growth", 6000.0), ("Enterprise", 12000.0)]
    for i in range(1, 21):
        comp_name = f"Active {random.choice(gym_prefixes)} {random.choice(gym_suffixes)}"
        plan_name, revenue = random.choice(plans)
        customer = Customer(
            company_name=comp_name,
            plan=plan_name,
            revenue=revenue,
            status="active"
        )
        session.add(customer)

    # 8. Seed Financial Transactions (50 transactions)
    categories = {
        "payroll": "Monthly salary payout",
        "marketing": "Facebook & Google Ad Campaigns",
        "software": "Supabase & AWS Cloud Hosting infrastructure",
        "office": "WeWork workspace rent",
        "misc": "Hardware and office supplies"
    }
    
    # Add revenue transaction (subscriptions)
    for i in range(1, 26):
        date_tx = datetime.now(timezone.utc) - timedelta(days=random.randint(1, 60))
        tx = FinancialTransaction(
            type="revenue",
            category="subscription",
            amount=random.choice([2500.0, 6000.0, 12000.0]),
            description=f"SaaS Monthly Subscription Fee payment received",
            date=date_tx
        )
        session.add(tx)
        
    # Add expense transaction
    for i in range(1, 26):
        cat = random.choice(list(categories.keys()))
        date_tx = datetime.now(timezone.utc) - timedelta(days=random.randint(1, 60))
        amt = random.randint(2000, 35000) if cat != "payroll" else 75000
        tx = FinancialTransaction(
            type="expense",
            category=cat,
            amount=float(amt),
            description=categories[cat],
            date=date_tx
        )
        session.add(tx)

    # 9. Seed Documents (10 documents)
    doc_types = [
        ("NDA", "Standard Mutual NDA", "This Mutual Non-Disclosure Agreement is made and entered into..."),
        ("Employment Agreement", "Software Engineer Employment Offer", "This Employment Contract sets forth terms for developers joining ManO..."),
        ("IP Assignment", "Proprietary Information and Inventions Agreement", "Employee agrees to assign all intellectual property developed under ManO...")
    ]
    for i in range(1, 11):
        dtype, title, content = random.choice(doc_types)
        doc = Document(
            type=dtype,
            title=f"{title} - Draft v{i}",
            content=content + f"\n\nDocument serial hash verification ref: #{random.randint(1000, 9999)}.",
            status=random.choice(["draft", "pending_review", "approved"]),
            created_by="Legal Agent",
            approval_status=random.choice(["pending", "signed"])
        )
        session.add(doc)

    # 10. Seed Tasks (20 tasks)
    tasks_pool = [
        ("GTM", "Qualify leads in Hyderabad", "Analyze lead pool of gyms in Hyderabad and identify top 20 prospects.", "high", "completed"),
        ("Hiring", "Screen React resumes", "Filter React developer candidates based on experience and budget limits.", "medium", "completed"),
        ("Finance", "Runway and Burn projection", "Compute runaway projection adjusting for potential new engineer hires.", "high", "completed"),
        ("Legal", "Draft NDA templates", "Generate NDA files for business development vendor evaluations.", "low", "completed"),
        ("GTM", "Cold email campaign", "Draft marketing email templates tailored to gym pain points.", "medium", "pending"),
        ("Hiring", "Schedule developer interviews", "Arrange screening interviews for top 3 ranked React applicants.", "high", "pending"),
        ("Legal", "Hiring Document Review", "Inspect Draft employment agreement clauses for state labor law compliance.", "high", "awaiting_approval")
    ]
    for i in range(1, 21):
        agent, title, desc, prio, status = random.choice(tasks_pool)
        task = Task(
            agent=agent,
            title=f"{title} #{i}",
            description=desc,
            priority=prio,
            status=status,
            created_at=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 15))
        )
        session.add(task)

    # 11. Seed Approvals (3 approvals - from initial company state specification)
    approvals_pool = [
        ("Sign Employment Agreement", "Hiring", "High", "Approve contract offer for shortlisted Frontend React Developer (Rahul Sharma)."),
        ("Sign NDA for Gym Corp", "Legal", "Medium", "Mutual Non-Disclosure Agreement for vendor partner evaluations."),
        ("Disburse Marketing Ad Spend", "Finance", "High", "Approve ₹50,000 budget allocation for local Meta advertisement campaigns.")
    ]
    for action, agent, risk, desc in approvals_pool:
        app = Approval(
            action=action,
            agent=agent,
            risk_level=risk,
            description=desc,
            status="pending",
            timestamp=datetime.now(timezone.utc) - timedelta(hours=random.randint(4, 48))
        )
        session.add(app)

    # 12. Seed Audit Logs (20 logs)
    log_actions = [
        ("GTM", "Retrieved 150 leads", "Ran lead qualifier script on local workspace directories.", "success"),
        ("Hiring", "Parsed candidate resumes", "Ranked and scored 50 candidate profiles.", "success"),
        ("Finance", "Calculated company runway", "Runway calculated as 6.7 months based on current ₹500,000 cash balance.", "success"),
        ("Legal", "Drafted Employment Contract", "Created standard employment agreement template.", "success"),
        ("System", "Initial DB Setup", "Successfully migrated database models to PostgreSQL.", "success")
    ]
    for i in range(1, 21):
        agent, action, output, status = random.choice(log_actions)
        log = AuditLogEntry(
            agent=agent,
            action=action,
            input=f"Goal: Run workspace tasks session #{i}",
            output=output,
            status=status,
            timestamp=datetime.now(timezone.utc) - timedelta(days=random.randint(1, 10))
        )
        session.add(log)

    session.commit()
    print("Database seeding completed successfully!")


def seed_portal_defaults(session: Session):
    """Ensure GrowthX marketing plans and FinEdge finance metrics have initial rows."""
    if session.query(MarketingPlan).count() == 0:
        default_plans = [
            MarketingPlan(
                title="Short-Form Reels & Creator Blitz",
                category="SOCIAL MEDIA & CREATORS",
                timeline="Week 1 - Week 4",
                status="active",
                summary="Drive 2.5x organic reach and 1,200+ qualified landing page visits",
                steps=json.dumps([
                    "Finalize 8 high-hook reel scripts targeting top buyer pain points",
                    "Onboard 5 micro-creators for product walkthrough collaborations",
                    "Track UTM conversions daily and boost top 2 performing reels",
                ]),
                created_by="GrowthX Strategist",
            ),
            MarketingPlan(
                title="Full-Funnel Meta & Google Retargeting",
                category="PAID ADVERTISING",
                timeline="Week 2 - Week 6",
                status="in_progress",
                summary="Lower cost per acquisition by 25% while scaling daily ad spend",
                steps=json.dumps([
                    "Audit pixel events and set up server-side conversion tracking",
                    "Launch 3 creative variants for warm website visitors",
                    "Shift 40% of budget toward highest-ROAS lookalike audiences",
                ]),
                created_by="GrowthX Strategist",
            ),
            MarketingPlan(
                title="FounderOS Live Check",
                category="SOCIAL MEDIA",
                timeline="Next 7 Days",
                status="active",
                summary="Verify live cross-portal sync between FounderOS Command Center and GrowthX",
                steps=json.dumps([
                    "Confirm marketing plan persistence in Supabase",
                    "Review campaign metrics on GrowthX Live Sync v2",
                ]),
                created_by="FounderOS GTM Agent",
            ),
        ]
        session.add_all(default_plans)
        session.commit()

    if session.query(FinanceMetric).count() == 0:
        default_metrics = [
            FinanceMetric(category="FINANCIAL METRICS", title="Cash Balance", value="₹24,28,884", tag="Live FounderOS", details="Primary operating treasury + reserve balance synced from ManO."),
            FinanceMetric(category="FINANCIAL METRICS", title="Tax Optimized", value="₹2,84,500", tag="FY 2026-27", details="Estimated R&D and SaaS expense tax deductions applied."),
            FinanceMetric(category="FINANCIAL METRICS", title="Net Monthly Surplus", value="-₹1,13,116", tag="Synced Now", details="Monthly net burn after recurring SaaS revenue inflows."),
            FinanceMetric(category="BUSINESS METRICS", title="Assets Under Advisory", value="₹2,400 Cr+", tag="Verified", details="Total managed advisory portfolio across active accounts."),
            FinanceMetric(category="BUSINESS METRICS", title="Active Clients", value="14,500+", tag="Verified", details="Active founder & SME accounts using FinEdge telemetry."),
            FinanceMetric(category="BUSINESS METRICS", title="Client Retention", value="97.4%", tag="Verified", details="12-month rolling retention across advisory tiers."),
            FinanceMetric(category="BUSINESS METRICS", title="Bank-Grade Security", value="256-Bit", tag="Verified", details="AES-256 encrypted ledger & audit trail."),
            FinanceMetric(category="PLAN RATES", title="Starter Plan", value="₹499", tag="per month", details="Core cashflow tracking, burn rate alerts, and monthly exports."),
            FinanceMetric(category="PLAN RATES", title="Professional Plan", value="₹999", tag="per month", details="Full FounderOS live sync, tax optimization, and multi-entity ledger."),
        ]
        session.add_all(default_metrics)
        session.commit()

    if session.query(OnboardingRecord).count() == 0:
        default_onboarding = [
            OnboardingRecord(
                employee_name="Rahul Sharma",
                email="rahul.sharma@example.com",
                role="Frontend React Developer",
                department="Engineering",
                joining_date="2026-01-05",
                status="in_progress",
                checklist=json.dumps([
                    {"step": "Offer Letter Signed", "done": True},
                    {"step": "ID & PAN Verification", "done": True},
                    {"step": "Payroll & Bank Setup", "done": False},
                    {"step": "Laptop & GitHub Access", "done": False},
                ]),
                created_by="HR Portal",
            ),
            OnboardingRecord(
                employee_name="Ananya Nair",
                email="ananya.nair@example.com",
                role="Product Designer",
                department="Design",
                joining_date="2026-01-12",
                status="pending",
                checklist=json.dumps([
                    {"step": "Offer Letter Signed", "done": True},
                    {"step": "ID & PAN Verification", "done": False},
                    {"step": "Payroll & Bank Setup", "done": False},
                    {"step": "Figma & Workspace Access", "done": False},
                ]),
                created_by="FounderOS Hiring Agent",
            ),
            OnboardingRecord(
                employee_name="Sneha Reddy",
                email="sneha.reddy@mano.ai",
                role="CTO",
                department="Engineering",
                joining_date="2025-01-20",
                status="completed",
                checklist=json.dumps([
                    {"step": "Offer Letter Signed", "done": True},
                    {"step": "ID & PAN Verification", "done": True},
                    {"step": "Payroll & Bank Setup", "done": True},
                    {"step": "Cloud & Admin Provisioning", "done": True},
                ]),
                created_by="HR Portal",
            ),
        ]
        session.add_all(default_onboarding)
        session.commit()
